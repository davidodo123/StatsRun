import "server-only";
// Almacenamiento: un documento JSON por usuario (su Db) más la lista de usuarios.
// - Con Redis (Upstash, p. ej. desde el Marketplace de Vercel) si hay credenciales REST: necesario en Vercel,
//   cuyo disco es de solo lectura y no persiste.
// - Si no, en archivos locales dentro de data/.
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Db } from "./types";
import { updateTag } from "next/cache";
import { VIEW_TAG, requireUserId, requireViewerId, viewCache } from "./session";
import { uniqueRoutineIds } from "./strength/routineIds";

const DATA_DIR = path.join(process.cwd(), "data");

const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const PREFIX = process.env.DB_KEY ?? "statsrun:db";

async function redis(command: string[]): Promise<unknown> {
  const res = await fetch(REDIS_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const json = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || json.error) throw new Error(`Redis: ${json.error ?? res.status}`);
  return json.result;
}

const redisEnabled = () => Boolean(REDIS_URL && REDIS_TOKEN);
// nombre de archivo local seguro a partir de la clave
const fileFor = (key: string) => path.join(DATA_DIR, `${key.replace(/^statsrun:/, "").replace(/[^\w-]/g, "_")}.json`);

// Tras cualquier escritura, fuera las páginas guardadas en el navegador (getDb y compañía, ver viewCache): si no,
// seguiría enseñando los datos de antes. Solo se puede desde una acción; lo que se guarda en segundo plano o desde la API
// se ve al caducar esa caché (5 min) o al tirar para actualizar.
function invalidateViews() {
  try {
    updateTag(VIEW_TAG);
  } catch {}
}

/** Lee un documento JSON crudo por clave. */
export async function kvGet(key: string): Promise<string | undefined> {
  if (redisEnabled()) return ((await redis(["GET", key])) as string | null) ?? undefined;
  try {
    return await fs.readFile(fileFor(key), "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw e;
  }
}

/** Escribe un documento JSON crudo por clave. */
export async function kvSet(key: string, json: string): Promise<void> {
  invalidateViews();
  if (redisEnabled()) {
    await redis(["EVAL", "redis.call('SET', KEYS[1], ARGV[1]) redis.call('INCR', KEYS[2]) return 1", "2", key, `${key}:v`, json]);
    return;
  }
  if (process.env.VERCEL) throw new Error("En Vercel hace falta una base de datos Redis (Upstash): conéctala en Storage y vuelve a desplegar.");
  await fs.mkdir(DATA_DIR, { recursive: true });
  const file = fileFor(key);
  // temporal propio de cada escritura: dos a la vez sobre el mismo archivo chocaban (EPERM en Windows)
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(tmp, json, "utf8");
  for (let i = 0; ; i++) {
    try {
      await fs.rename(tmp, file);
      return;
    } catch (e) {
      // Windows bloquea un momento el archivo si otro lo está leyendo: se reintenta (con 5 intentos, 1 de 245.000 escrituras fallaba)
      if (i >= 12 || (e as NodeJS.ErrnoException).code !== "EPERM") {
        await fs.rm(tmp, { force: true });
        throw e;
      }
      await new Promise((r) => setTimeout(r, 20 * (i + 1)));
    }
  }
}

/** Borra un documento (y su contador de versión). */
export async function kvDel(key: string): Promise<void> {
  invalidateViews();
  if (redisEnabled()) {
    await redis(["DEL", key, `${key}:v`]);
    return;
  }
  await fs.rm(fileFor(key), { force: true });
}

/** Clave del Db de un usuario. La clave sin usuario es la del modo de un solo atleta (anterior a las cuentas). */
export const userDbKey = (uid: string) => `${PREFIX}:${uid}`;
export const LEGACY_DB_KEY = PREFIX;
/** Clave que apunta del hash de la clave de Salud (atajo del iPhone) al usuario. */
export const healthTokenKey = (hash: string) => `${PREFIX}:salud:${hash}`;
/** Clave que apunta del hash del enlace del calendario suscrito al usuario. */
export const calendarTokenKey = (hash: string) => `${PREFIX}:calendario:${hash}`;
/** Carreras de Cruzando la Meta leídas de su web (compartidas por todos los usuarios). */
export const CM_RACES_KEY = `${PREFIX}:carreras-cm`;
/** Cómo fue la última copia de seguridad (para el panel de administración). */
export const BACKUP_STATUS_KEY = `${PREFIX}:meta:copia`;

// colas de escritura por clave: serializan las modificaciones dentro de una misma instancia
const queues = new Map<string, Promise<unknown>>();

function serialize<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const run = (queues.get(key) ?? Promise.resolve()).then(fn);
  queues.set(key, run.catch(() => undefined));
  return run;
}

// Entre instancias (Vercel) las colas no bastan: cada documento lleva un contador de versión en "<clave>:v"
// y la escritura solo se aplica si nadie lo ha cambiado desde la lectura; si no, se relee y se reintenta.
const CAS_SCRIPT = `local v = redis.call('GET', KEYS[2])
if (v or '') ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
redis.call('INCR', KEYS[2])
return 1`;

/** Modificación serializada (y atómica entre instancias con Redis) de un documento JSON. */
export function kvUpdate<T>(key: string, empty: () => T, fn: (doc: T) => void | Promise<void>): Promise<T> {
  invalidateViews();
  return serialize(key, async () => {
    if (!redisEnabled()) {
      const raw = await kvGet(key);
      const doc = raw ? (JSON.parse(raw) as T) : empty();
      await fn(doc);
      await kvSet(key, JSON.stringify(doc));
      return doc;
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const [raw, version] = (await redis(["MGET", key, `${key}:v`])) as [string | null, string | null];
      const doc = raw ? (JSON.parse(raw) as T) : empty();
      await fn(doc);
      if (await redis(["EVAL", CAS_SCRIPT, "2", key, `${key}:v`, version ?? "", JSON.stringify(doc)])) return doc;
      await new Promise((r) => setTimeout(r, 20 + Math.random() * 80 * (attempt + 1)));
    }
    throw new Error("Demasiadas escrituras a la vez: vuelve a intentarlo.");
  });
}

const EMOJI = /[\p{Extended_Pictographic}\uFE0F]\s*/gu;

function parseDb(raw: string | undefined): Db {
  if (!raw) return { activities: [] };
  const db = JSON.parse(raw) as Db;
  db.activities ??= [];
  uniqueRoutineIds(db);
  // los planes antiguos llevaban emojis en los títulos (🏁, 🏃)
  for (const s of db.plan?.weeks.flatMap((w) => w.sessions) ?? []) s.title = s.title.replace(EMOJI, "").trim();
  return db;
}

/** Lee el Db de un usuario (por defecto, el de la sesión actual). */
export async function readDbNow(uid?: string): Promise<Db> {
  return parseDb(await kvGet(userDbKey(uid ?? (await requireUserId()))));
}

// en la caché privada: el servidor lee siempre en directo (una vez por petición) y el navegador guarda la página
// ya pintada, de modo que la precarga de los enlaces la trae con los datos (ver VIEW_CACHE)
async function readDbForRender(uid: string): Promise<Db> {
  "use cache: private";
  viewCache();
  return readDbNow(uid);
}

/** Lectura para pintar páginas (por defecto, el Db de la sesión). Las acciones usan readDbNow. */
export async function getDb(uid?: string): Promise<Db> {
  return readDbForRender(uid ?? (await requireViewerId()));
}

/** Modificación atómica y serializada del Db de un usuario (por defecto, el de la sesión actual). */
export async function updateDb(fn: (db: Db) => void | Promise<void>, uid?: string): Promise<Db> {
  const id = uid ?? (await requireUserId());
  return kvUpdate<Db>(userDbKey(id), () => ({ activities: [] }), async (db) => {
    db.activities ??= [];
    uniqueRoutineIds(db);
    await fn(db);
  });
}
