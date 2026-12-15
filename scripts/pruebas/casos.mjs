// Casos de uso de principio a fin contra `npx next start -p 3005` (sin la clave de la IA): personas que usan la app como
// lo haría alguien de verdad (crear el perfil, elegir carrera, registrar, fuerza, objetivos, amigos, otro idioma…).
// En cada paso se guarda con las acciones de la app, se mira que los datos queden bien y se abren sus pantallas buscando
// errores, textos rotos y, en inglés, frases que se quedaron en español. Los usuarios son «prueba-caso-…»: se borran con
// `npx jiti scripts/pruebas/usuarios.ts --borrar`.
//
//   node scripts/pruebas/casos.mjs <informe.json>                 una ronda (unos 15 s)
//   CASOS_MIN=60 node scripts/pruebas/casos.mjs <informe.json>    rondas seguidas durante 60 minutos, con datos al azar
//   CASOS_SOLO=veterana node scripts/pruebas/casos.mjs <informe>   solo esa persona (tiempos sin las demás a la vez)
//                                                                  (cada ronda, todas las personas a la vez; limpia cada 25)
import { createHash, createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const [OUT = "informe-casos.json"] = process.argv.slice(2);
const BASE = process.env.BASE ?? "http://localhost:3005";

const env = {};
for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const base = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN ?? env.GOOGLE_CLIENT_SECRET ?? env.OPENROUTER_API_KEY;
const secret = env.AUTH_SECRET || createHash("sha256").update(`statsrun-session:${base ?? "statsrun-dev"}`).digest("hex");
const cookieFor = (uid, lang = "es") => {
  const payload = `${uid}.${Math.floor(Date.now() / 1000) + 86400}`;
  return `sr_session=${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}; rio_lang=${lang}`;
};

const manifest = JSON.parse(readFileSync(".next/server/server-reference-manifest.json", "utf8")).node;
const ACTIONS = {};
for (const [id, v] of Object.entries(manifest)) {
  // una página cualquiera que la lleve (no /admin: manda fuera a quien no lo es); mejor Inicio si está
  const pages = Object.keys(v.workers).filter((w) => w.endsWith("/page") && !w.includes("[") && !w.includes("/admin/"));
  const page = pages.find((w) => w === "app/(app)/page") ?? pages[0];
  if (!page || !v.exportedName) continue;
  const path = "/" + page.replace(/^app\//, "").replace(/(^|\/)page$/, "").replace(/\([^)]+\)\/?/g, "").replace(/\/$/, "");
  ACTIONS[`${v.filename}#${v.exportedName}`] = { id, path };
}

// ---------- utilidades ----------
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const now = new Date();
const today = ymd(now);
const day = (n) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
const readDb = (id) => JSON.parse(readFileSync(`data/db_${id}.json`, "utf8"));
const writeDb = (id, db) => writeFileSync(`data/db_${id}.json`, JSON.stringify(db));
const form = (entries) => Object.assign(Array.isArray(entries) ? entries : Object.entries(entries), { __form: true });

// ---------- rondas y azar ----------
let R = 0; // ronda: va en los ids («prueba-caso-novata-12»)
let seed = Number(process.env.SEMILLA ?? 2026);
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296), seed / 4294967296);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pickOne = (list) => list[Math.floor(rnd() * list.length)];
const jitter = (n, d = 20) => n + int(-d, d);

const problems = [];
const log = [];
const celebrated = {};
const said = {}; // último mensaje de confirmación de cada uno (para mirar el idioma) // ¿la última acción de cada uno lanzó la animación de entreno registrado?
let steps = 0;
const counts = {};
const bad = (who, step, kind, detail = "") => {
  const k = `${who.replace(/^prueba-caso-/, "").replace(/-\d+$/, "")} · ${step.replace(/\/actividad\/.*/, "/actividad/…").replace(/\/amigos\/.*/, "/amigos/…")} · ${kind}`;
  counts[k] = (counts[k] ?? 0) + 1;
  if (counts[k] <= 5) problems.push({ who, step, kind, detail: String(detail).slice(0, 300) });
};
const check = (who, step, ok, detail) => {
  steps++;
  if (!ok) bad(who, step, "no-cumple", detail);
};

async function act(who, lang, step, name, args, { error = false } = {}) {
  const a = ACTIONS[name];
  if (!a) return bad(who, step, "accion-no-existe", name);
  const headers = { "Next-Action": a.id, Accept: "text/x-component", Origin: BASE, cookie: cookieFor(who, lang) };
  let body;
  const fi = args.findIndex((x) => Array.isArray(x) && x.__form);
  if (fi >= 0) {
    body = new FormData();
    for (const [k, v] of args[fi]) body.append(`_1_${k}`, String(v));
    body.append("0", JSON.stringify(args.map((x, i) => (i === fi ? "$K1" : x))));
  } else {
    body = JSON.stringify(args);
    headers["Content-Type"] = "text/plain;charset=UTF-8";
  }
  steps++;
  const res = await fetch(BASE + a.path, { method: "POST", headers, body, redirect: "manual" });
  const text = await res.text();
  if (res.status >= 500 || /"digest":"/.test(text)) bad(who, step, "error-servidor", `${res.status} ${text.slice(0, 200)}`);
  const err = text.match(/"error":"(?!\$)([^"]{0,200})/)?.[1];
  if (err && !error) bad(who, step, "rechazado", err);
  if (error && !err) bad(who, step, "esperaba-error", "");
  said[who] = text.match(/"message":"(?!$)([^"]{0,200})/)?.[1];
  if (log.length < 2000) log.push({ who, step, status: res.status, error: err });
  celebrated[who] = res.headers.getSetCookie().find((c) => /^rio_fiesta=[a-z]/.test(c) && !/httponly/i.test(c))?.match(/^rio_fiesta=([a-z]+)/)[1];
  return err;
}

// texto visible (sin scripts ni el JSON de React)
const visible = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
const BROKEN = /\bNaN\b|\bundefined\b|Invalid Date|\[object Object\]|\bInfinity\b/;
// palabras de la interfaz que solo existen en español (para buscar lo que no se tradujo)
const ES_WORDS = /\b(Semana|semanas|Hoy|Mañana|Guardar|Añadir|Quitar|Empezar|Volver|sesiones|sesión|días|Rodaje|Tirada|Descanso|Objetivo|Ritmo|Distancia|Desnivel|Carrera|carreras|Entreno|entrenos|Fuerza|Rutina|rutinas|Ajustar|Registrar|Ver más|Ver en|Estadísticas|Amigos|Perfil|Récord|Últimas|Esta semana|Este mes|minutos|Añade|Cuánto|Qué|Estiramiento|ejercicio|Rodillas|pecho|mancuernas)\b/;
// en catalán y portugués muchas palabras son iguales que en español («Perfil», «Semana», «Ritmo»…): solo las que no
const ES_WORDS_BY = {
  ca: /\b(Semana|semanas|Hoy|Mañana|Guardar|Añadir|Quitar|Empezar|Volver|sesiones|sesión|días|Rodaje|Entreno|entrenos|Fuerza|Ritmo|Carrera|carreras|Estadísticas|Amigos|Últimas|Esta semana|Este mes|minutos|Cuánto|Estiramiento|ejercicio|Rodillas|mancuernas|Descanso|Objetivo|Distancia|Desnivel)\b/,
  pt: /\b(Hoy|Mañana|Añadir|Quitar|Empezar|Volver|sesiones|sesión|días|Rodaje|Tirada|Distancia|Desnivel|Carrera|carreras|Entreno|entrenos|Fuerza|Rutina|rutinas|Estadísticas|Récord|Este mes|Cuánto|Estiramiento|ejercicio|Rodillas|pecho|mancuernas)\b/,
};

// lo que tarda cada pantalla (la media y la peor vez), para ver qué conviene optimizar
const timings = {};
const LENTA_MS = Number(process.env.CASOS_LENTA_MS ?? 6000); // con todas las personas a la vez en un servidor local: muy por encima de lo normal

// el título de la pestaña («Perfil · Zancavolt») sigue en español en todos los idiomas: pendiente de decidir con David
const KNOWN_SPANISH = ["· Zancavolt"];

async function page(who, lang, path, { expect = [], spanishOk: okExtra = [] } = {}) {
  const spanishOk = [...KNOWN_SPANISH, ...okExtra];
  steps++;
  let res;
  let html = "";
  const t0p = Date.now();
  try {
    res = await fetch(BASE + path, { headers: { cookie: cookieFor(who, lang) }, redirect: "manual" });
    html = await res.text();
  } catch (e) {
    return bad(who, path, "sin-respuesta", e.message);
  }
  const ms = Date.now() - t0p;
  const tk = path.replace(/\/plan\/anterior\/.*/, "/plan/anterior/…").replace(/\/actividad\/.*/, "/actividad/…").replace(/\/amigos\/.*/, "/amigos/…");
  const tm = (timings[tk] ??= { n: 0, total: 0, max: 0 });
  tm.n++;
  tm.total += ms;
  tm.max = Math.max(tm.max, ms);
  if (ms > LENTA_MS) bad(who, path, "lenta", `${ms} ms`);
  if (res.status >= 400) return bad(who, path, "estado", res.status);
  if (res.status >= 300) return bad(who, path, "redirige", res.headers.get("location"));
  if (/Algo ha fallado|Something went wrong/.test(html)) bad(who, path, "pantalla-error");
  const lines = visible(html);
  for (const l of lines) if (BROKEN.test(l)) bad(who, path, "texto-roto", l);
  for (const e of expect) if (!lines.some((l) => l.includes(e))) bad(who, path, "falta-texto", e);
  if (lang !== "es") {
    const words = ES_WORDS_BY[lang] ?? ES_WORDS;
    const es = lines.filter((l) => words.test(l) && !spanishOk.some((ok) => l.includes(ok)));
    for (const l of [...new Set(es)].slice(0, 15)) bad(who, path, "sin-traducir", l);
  }
  return lines;
}

// ---------- usuarios ----------
const USERS = "data/users.json";
function addUser(id, name) {
  const doc = JSON.parse(readFileSync(USERS, "utf8"));
  doc.users = doc.users.filter((u) => u.id !== id);
  doc.users.push({ id, username: id, name, createdAt: new Date().toISOString(), friendCode: randomBytes(3).toString("hex").toUpperCase(), friends: [] });
  writeFileSync(USERS, JSON.stringify(doc));
  writeDb(id, { activities: [] });
}

const profileForm = (p) =>
  form([
    ["name", p.name], ["sex", p.sex ?? pickOne(["female", "male"])], ["age", p.age ?? int(18, 66)], ["weightKg", p.weightKg ?? int(48, 98)], ["heightCm", p.heightCm ?? int(152, 196)],
    ["focus", p.focus ?? "ambos"], ["level", p.level ?? "principiante"], ["yearsRunning", p.yearsRunning ?? 0], ["weeklyKm", p.weeklyKm ?? 10],
    ["longestRunKm", p.longestRunKm ?? 6], ...(p.days ?? [0, 2, 4, 6]).map((d) => ["availableDays", d]), ["longRunDay", p.longRunDay ?? 6],
    ["strengthPerWeek", p.strengthPerWeek ?? int(0, 3)], ["strengthStyle", p.strengthStyle ?? "general"], ["injuries", p.injuries ?? ""],
  ]);

const PAGES = ["/", "/plan", "/plan/actual", "/plan/al-momento", "/fuerza", "/perfil", "/perfil?tab=running", "/perfil?tab=fuerza", "/perfil?tab=actividades", "/perfil?tab=salud", "/estadisticas", "/registrar", "/entrenador", "/amigos", "/carreras"];

// ---------- 1. Novata que prepara su primer 10K ----------
async function novata() {
  const who = `prueba-caso-novata-${R}`, L = "es";
  addUser(who, "Lucía Novata");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Lucía Novata", level: "nuevo", weeklyKm: 0, longestRunKm: 0 })]);
  let db = readDb(who);
  check(who, "perfil", db.profile?.name === "Lucía Novata" && db.profile.availableDays.length === 4, JSON.stringify(db.profile)?.slice(0, 120));
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "10K de mi barrio", date: day(70), distanceKm: "10", targetTime: "" })]);
  db = readDb(who);
  check(who, "plan", db.plan?.weeks.length >= 9 && db.plan.goal.name === "10K de mi barrio", `semanas ${db.plan?.weeks.length}`);
  const first = db.plan?.weeks.flatMap((w) => w.sessions).filter((s) => s.type !== "strength" && s.date >= today).slice(0, 6) ?? [];
  check(who, "plan-novata", first.every((s) => s.distanceKm <= 6 && ["run_walk", "easy", "recovery", "long", "strides"].includes(s.type)), first.map((s) => `${s.type}:${s.distanceKm}`).join(" "));
  for (const p of PAGES) await page(who, L, p);
  // primera semana: registra lo que hace
  await act(who, L, "registrar", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-1), time: "19:00", sport: "run", name: "Primer trote", distanceKm: "3", duration: "24:00", feel: "duro" })]);
  check(who, "animacion-registrar", celebrated[who] === "run", "registrar una carrera no lanza su animación");
  await act(who, L, "medida", "src/app/strength-actions.ts#saveMeasurement", [{}, form({ date: today, weightKg: "60.5" })]);
  check(who, "sin-animacion-medida", !celebrated[who], "guardar una medida lanza la animación");
  await act(who, L, "objetivo", "src/app/progress-actions.ts#addSuggestedTarget", []);
  await act(who, L, "al-momento", "src/app/progress-actions.ts#addInstantSession", [{}, form({ mode: "facil", i: "0" })]);
  const t0 = Date.parse(`${today}T07:00:00`);
  const pts = Array.from({ length: 181 }, (_, k) => ({ t: t0 + k * 3000, lat: 37.2 + k * 5.1e-5, lon: -3.6, alt: 640 + 5 * Math.sin(k / 30), acc: 6 }));
  await act(who, L, "gps", "src/app/actions.ts#saveRecordedRun", [{ sport: "run", name: "Vuelta al parque", startLocal: `${today}T07:00:00`, points: pts, rpe: 5 }]);
  check(who, "animacion-gps", celebrated[who] === "run", "grabar con GPS no lanza su animación");
  db = readDb(who);
  const gps = db.activities.find((a) => a.name === "Vuelta al parque");
  check(who, "gps", gps && gps.distanceM > 900 && gps.efforts?.[400], JSON.stringify(gps)?.slice(0, 160));
  check(who, "objetivo", db.targets?.length === 1, JSON.stringify(db.targets));
  check(who, "actividades", db.activities.length === 2, db.activities.map((a) => a.name).join(","));
  for (const p of ["/", "/estadisticas", "/plan/actual", `/actividad/${gps?.id}`]) await page(who, L, p);
}

// ---------- 2. Lesionado que no puede entrenar unos días ----------
async function lesionado() {
  const who = `prueba-caso-lesion-${R}`, L = "es";
  addUser(who, "Pablo Lesión");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Pablo Lesión", sex: "male", age: 42, weightKg: 78, heightCm: 178, level: "intermedio", yearsRunning: 5, weeklyKm: 35, longestRunKm: 16, days: [0, 1, 3, 5, 6], longRunDay: 6, injuries: "tendinitis rotuliana" })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "Media de primavera", date: day(jitter(120)), distanceKm: "21.0975", targetTime: "1:45:00" })]);
  let db = readDb(who);
  const next = db.plan.weeks.flatMap((w) => w.sessions).find((s) => s.date > today && s.date <= day(14) && s.type !== "strength");
  // una semana sin poder
  const nb = int(1, 7);
  await act(who, L, "bloquear", "src/app/actions.ts#markUnavailable", [{}, form({ from: day(1), to: day(nb) })]);
  db = readDb(who);
  const inBlocked = db.plan.weeks.flatMap((w) => w.sessions).filter((s) => s.date >= day(1) && s.date <= day(nb) && s.type !== "race");
  check(who, "bloquear", inBlocked.length === 0 && (db.unavailableDates ?? []).length === nb, inBlocked.map((s) => `${s.date}:${s.type}`).join(" "));
  await act(who, L, "deshacer", "src/app/actions.ts#undoSkip", []);
  db = readDb(who);
  check(who, "deshacer", !(db.unavailableDates ?? []).length && db.plan.weeks.flatMap((w) => w.sessions).some((s) => s.id === next?.id), JSON.stringify(db.unavailableDates));
  // solo un día y luego vuelve a estar disponible
  await act(who, L, "saltar", "src/app/actions.ts#skipSession", [form({ date: next.date })]);
  await act(who, L, "liberar", "src/app/actions.ts#clearUnavailable", [form({ date: next.date })]);
  db = readDb(who);
  check(who, "liberar", !(db.unavailableDates ?? []).includes(next.date), "");
  // cambiar de día una sesión
  const mv = db.plan.weeks.flatMap((w) => w.sessions).find((s) => s.date > today && s.date <= day(6) && s.type !== "strength" && s.type !== "long");
  const busy = new Set(db.plan.weeks.flatMap((w) => w.sessions).filter((s) => s.type !== "strength").map((s) => s.date));
  const free = [1, 2, 3, 4, 5, 6].map(day).find((d) => !busy.has(d));
  if (mv && free) {
    await act(who, L, "cambiar-dia", "src/app/actions.ts#moveSessionDay", [{}, form({ session: mv.id, to: free })]);
    const moved = readDb(who).plan.weeks.flatMap((w) => w.sessions).find((s) => s.type === mv.type && s.date === free);
    check(who, "cambiar-dia", Boolean(moved), `${mv.date} → ${free}`);
  }
  // rehacer con sus datos
  await act(who, L, "rehacer", "src/app/actions.ts#regeneratePlan", []);
  for (const p of ["/", "/plan/actual", "/estadisticas"]) await page(who, L, p);
}

// ---------- 3. Solo fuerza (sin carrera) ----------
async function fuerza() {
  const who = `prueba-caso-fuerza-${R}`, L = "es";
  addUser(who, "Marta Fuerza");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Marta Fuerza", focus: "fuerza", strengthPerWeek: 3 })]);
  await act(who, L, "lugar", "src/app/strength-actions.ts#addPresetPlace", [form({ preset: "Gimnasio" })]);
  await act(who, L, "rutina", "src/app/strength-actions.ts#saveRoutine", [{ name: "Torso", exercises: [{ exerciseId: "Barbell_Bench_Press_-_Medium_Grip", sets: [{ reps: 8, kg: 40 }, { reps: 8, kg: 40 }, { reps: 8, kg: 40 }], restSec: 120 }, { exerciseId: "Bent_Over_Barbell_Row", sets: [{ reps: 10, kg: 35 }, { reps: 10, kg: 35 }], restSec: 90 }] }]);
  let db = readDb(who);
  const r = db.routines?.find((x) => x.name === "Torso");
  check(who, "rutina", r?.exercises.length === 2, JSON.stringify(db.routines)?.slice(0, 160));
  await act(who, L, "entreno", "src/app/strength-actions.ts#finishWorkout", [{ name: "Torso", startLocal: `${day(-1)}T18:00:00`, durationSec: 3000, rpe: 8, workout: { routineId: r?.id, exercises: [{ exerciseId: "Barbell_Bench_Press_-_Medium_Grip", sets: [{ kg: 42.5, reps: 8, done: true }, { kg: 42.5, reps: 7, done: true }] }] } }]);
  check(who, "animacion-fuerza", celebrated[who] === "strength", `animación ${celebrated[who]}`);
  await act(who, L, "cambiar-rutina", "src/app/strength-actions.ts#saveRoutine", [{ id: r?.id, name: "Torso A", exercises: r?.exercises }]);
  await act(who, L, "duplicar", "src/app/strength-actions.ts#duplicateRoutine", [form({ id: r?.id })]);
  db = readDb(who);
  check(who, "rutinas", db.routines?.length === 2 && db.routines.some((x) => x.name === "Torso A"), db.routines?.map((x) => x.name).join(","));
  check(who, "sin-plan", !db.plan, "");
  check(who, "entreno", db.activities.some((a) => a.workout?.exercises[0]?.sets.length === 2), "");
  for (const p of PAGES) await page(who, L, p);
  const w = db.activities.find((a) => a.workout);
  if (w) await page(who, L, `/actividad/${w.id}`);
}

// ---------- 4. Temporada con varias carreras ----------
async function temporada() {
  const who = `prueba-caso-temporada-${R}`, L = "es";
  addUser(who, "Iker Temporada");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Iker Temporada", sex: "male", age: 29, weightKg: 70, heightCm: 180, level: "avanzado", yearsRunning: 8, weeklyKm: 60, longestRunKm: 28, days: [0, 1, 2, 3, 4, 6], longRunDay: 6, strengthPerWeek: 1 })]);
  await act(who, L, "maraton", "src/app/actions.ts#saveGoal", [{}, form({ name: "Maratón de Sevilla", date: day(150), distanceKm: "42.195", targetTime: "2:59:00" })]);
  await act(who, L, "media-A", "src/app/actions.ts#addTuneUpRace", [{}, form({ name: "Media A", date: day(60), distanceKm: "21.0975", priority: "A", targetTime: "" })]);
  await act(who, L, "10k-B", "src/app/actions.ts#addTuneUpRace", [{}, form({ name: "10K B", date: day(100), distanceKm: "10", priority: "B", targetTime: "" })]);
  await act(who, L, "5k-C", "src/app/actions.ts#addTuneUpRace", [{}, form({ name: "5K C", date: day(30), distanceKm: "5", priority: "C", targetTime: "" })]);
  await act(who, L, "mismo-dia", "src/app/actions.ts#addTuneUpRace", [{}, form({ name: "Otra", date: day(30), distanceKm: "5", priority: "C", targetTime: "" })], { error: true });
  await act(who, L, "dia-principal", "src/app/actions.ts#addTuneUpRace", [{}, form({ name: "Otra", date: day(150), distanceKm: "5", priority: "C", targetTime: "" })], { error: true });
  let db = readDb(who);
  const races = db.plan.weeks.flatMap((w) => w.sessions).filter((s) => s.type === "race").map((s) => s.date).sort();
  check(who, "carreras-en-plan", JSON.stringify(races) === JSON.stringify([day(30), day(60), day(100), day(150)].sort()), races.join(","));
  const perDay = new Map();
  for (const s of db.plan.weeks.flatMap((w) => w.sessions).filter((x) => x.type !== "strength")) perDay.set(s.date, (perDay.get(s.date) ?? 0) + 1);
  check(who, "una-por-dia", [...perDay.values()].every((n) => n === 1), [...perDay].filter(([, n]) => n > 1).map(([d]) => d).join(","));
  const c = db.races.find((r) => r.name === "5K C");
  await act(who, L, "quitar-C", "src/app/actions.ts#removeTuneUpRace", [form({ id: c.id })]);
  db = readDb(who);
  check(who, "quitar-C", !db.plan.weeks.flatMap((w) => w.sessions).some((s) => s.type === "race" && s.date === day(30)), "");
  for (const p of ["/", "/plan/actual", "/carreras", "/estadisticas"]) await page(who, L, p);
}

// ---------- 5. En otro idioma: buscar lo que se quedó en español ----------
async function otroIdioma(L) {
  const who = `prueba-caso-${L}-${R}`;
  addUser(who, "Emma English");
  await act(who, L, "idioma", "src/app/lang-actions.ts#setLanguage", [form({ lang: L })]);
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Emma English", level: "intermedio", yearsRunning: 3, weeklyKm: 30, longestRunKm: 14, days: [1, 3, 5, 6], longRunDay: 6, injuries: "knee pain" })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "London Half", date: day(jitter(84)), distanceKm: "21.0975", targetTime: "1:25:00" })]);
  await act(who, L, "registrar", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-2), time: "08:00", sport: "run", name: "Morning run", distanceKm: "8", duration: "46:00", feel: "bien" })]);
  await act(who, L, "fuerza", "src/app/strength-actions.ts#finishWorkout", [{ name: "Legs", startLocal: `${day(-1)}T18:00:00`, durationSec: 2400, rpe: 7, workout: { exercises: [{ exerciseId: "Goblet_Squat", sets: [{ kg: 16, reps: 10, done: true }] }] } }]);
  await act(who, L, "objetivo", "src/app/progress-actions.ts#addTarget", [{}, form({ period: "month", metric: "km", sport: "run", value: "100" })]);
  const db = readDb(who);
  check(who, "idioma", db.lang === L, db.lang);
  check(who, "avisos", db.plan?.warnings.length >= 2, JSON.stringify(db.plan?.warnings));
  // nombres propios o del usuario; la guía del atajo de Salud del iPhone sigue en español (apuntado en el Roadmap);
  // los tipos de carrera de Cruzando la Meta son de su web
  const ok = ["Emma", "London", "Morning", "Legs", "Zancavolt", "Carrera urbana", "knee pain"];
  const guide = L !== "es";
  for (const p of PAGES.filter((x) => !(guide && x === "/perfil?tab=salud"))) await page(who, L, p, { spanishOk: ok });
  await page(who, L, "/perfil?tab=salud", { spanishOk: [""] }); // abre bien, aunque la guía siga en español
  for (const a of db.activities) await page(who, L, `/actividad/${a.id}`, { spanishOk: ok });
}

// ---------- 6. Dos amigos ----------
async function amigos() {
  const a = `prueba-caso-amiga-${R}`, b = `prueba-caso-amigo-${R}`, L = "es";
  const c = `prueba-caso-extrano-${R}`;
  addUser(a, "Sara Amiga");
  addUser(b, "Dani Amigo");
  addUser(c, "Extraño");
  for (const [who, name] of [[a, "Sara Amiga"], [b, "Dani Amigo"]]) await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name })]);
  await act(a, L, "pedir", "src/app/auth-actions.ts#requestFriend", [form({ id: b })]);
  await act(b, L, "aceptar", "src/app/auth-actions.ts#answerRequest", [form({ id: a, accept: "1" })]);
  const users = JSON.parse(readFileSync(USERS, "utf8")).users;
  check(a, "amistad", users.find((u) => u.id === a)?.friends.includes(b) && users.find((u) => u.id === b)?.friends.includes(a), "");
  await act(a, L, "entreno-juntos", "src/app/actions.ts#saveActivity", [{}, form([["date", day(-1)], ["time", "09:00"], ["sport", "run"], ["name", "Rodaje con Dani"], ["distanceKm", "7"], ["duration", "40:00"], ["with", b]])]);
  const act1 = readDb(a).activities.find((x) => x.name === "Rodaje con Dani");
  check(a, "con-amigo", act1?.with?.includes(b), JSON.stringify(act1?.with));
  await page(b, L, `/amigos/${a}`, { expect: ["Sara Amiga"] });
  if (act1) await page(b, L, `/actividad/${encodeURIComponent(act1.id)}?de=${a}`, { expect: ["Rodaje con Dani"] });
  if (act1) {
    await act(b, L, "copiar-sesion", "src/app/actions.ts#copySharedActivity", [form({ owner: a, id: act1.id })]);
    check(b, "animacion-copiar", celebrated[b] === "run", `animación ${celebrated[b]}`);
    await act(b, L, "copiar-otra-vez", "src/app/actions.ts#copySharedActivity", [form({ owner: a, id: act1.id })]);
    check(b, "sin-animacion-recopiar", !celebrated[b], "volver a copiar lanza la animación");
    check(b, "copiada-una-vez", readDb(b).activities.filter((x) => x.sharedFrom === `${a}:${act1.id}`).length === 1, "");
  }
  await page(b, L, "/amigos");
  // un desconocido no puede ver su ficha
  steps++;
  const res = await fetch(`${BASE}/amigos/${a}`, { headers: { cookie: cookieFor(c) }, redirect: "manual" });
  const html = await res.text();
  if (res.status === 200 && html.includes("Rodaje con Dani")) bad(c, "privacidad", "ve-entrenos-ajenos", "");
  await act(a, L, "dejar", "src/app/auth-actions.ts#unfriend", [form({ id: b })]);
  check(a, "dejar", !JSON.parse(readFileSync(USERS, "utf8")).users.find((u) => u.id === a)?.friends.includes(b), "");
}

// ---------- 7. Importa un GPX, lo edita y le pone foto ----------
async function importadora() {
  const who = `prueba-caso-gpx-${R}`, L = "es";
  addUser(who, "Nuria Importa");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Nuria Importa", level: "intermedio", weeklyKm: 25, longestRunKm: 12 })]);
  // 3 km con una cuesta, un punto cada 5 s
  const start = Date.parse(`${day(-3)}T08:00:00Z`);
  const trkpts = Array.from({ length: 200 }, (_, k) => `<trkpt lat="${(40.4 + k * 1.35e-4).toFixed(6)}" lon="-3.7"><ele>${(650 + 15 * Math.sin(k / 30)).toFixed(1)}</ele><time>${new Date(start + k * 5000).toISOString()}</time></trkpt>`).join("");
  const gpx = `<?xml version="1.0"?><gpx version="1.1" creator="prueba"><trk><name>Retiro con cuestas</name><type>running</type><trkseg>${trkpts}</trkseg></trk></gpx>`;
  const fd = new FormData();
  fd.append("files", new Blob([gpx], { type: "application/gpx+xml" }), "retiro.gpx");
  steps++;
  const res = await fetch(`${BASE}/api/import`, { method: "POST", headers: { cookie: cookieFor(who), Origin: BASE }, body: fd });
  const j = await res.json().catch(() => ({}));
  check(who, "importar", res.status === 200 && j.added === 1, `${res.status} ${JSON.stringify(j)}`);
  let db = readDb(who);
  const a = db.activities[0];
  check(who, "importar-datos", a && Math.abs(a.distanceM - 3000) < 150 && a.efforts?.[1000] && a.elevationGainM > 10, JSON.stringify(a)?.slice(0, 200));
  if (!a) return;
  // la serie para los gráficos
  steps++;
  const s = await (await fetch(`${BASE}/api/serie/${who}/${encodeURIComponent(a.id)}`, { headers: { cookie: cookieFor(who) } })).json();
  check(who, "serie", s.stream?.alt?.length > 10 && s.efforts?.[1000], JSON.stringify(s).slice(0, 120));
  // el mismo archivo otra vez: no se duplica
  const fd2 = new FormData();
  fd2.append("files", new Blob([gpx], { type: "application/gpx+xml" }), "retiro.gpx");
  steps++;
  const j2 = await (await fetch(`${BASE}/api/import`, { method: "POST", headers: { cookie: cookieFor(who), Origin: BASE }, body: fd2 })).json();
  check(who, "sin-duplicar", j2.added === 0 && readDb(who).activities.length === 1, JSON.stringify(j2));
  // editarlo: nombre, sensaciones y RPE
  await act(who, L, "editar", "src/app/actions.ts#saveActivity", [{}, form({ id: a.id, date: a.date, time: a.startLocal.slice(11, 16), sport: "run", name: "Retiro con cuestas (editada)", distanceKm: String(a.distanceM / 1000), duration: `${Math.floor(a.movingSec / 60)}:${String(a.movingSec % 60).padStart(2, "0")}`, feel: "duro", feelings: "Las cuestas me costaron", rpe: "8" })]);
  check(who, "animacion-editar", celebrated[who] === "run", "editar una carrera no lanza su animación");
  db = readDb(who);
  const e = db.activities.find((x) => x.id === a.id);
  check(who, "editar", e?.name === "Retiro con cuestas (editada)" && e.feelings === "Las cuestas me costaron" && db.activities.length === 1 && e.efforts?.[1000], JSON.stringify(e)?.slice(0, 160));
  // una foto (JPEG mínimo hecho con sharp)
  const sharp = (await import("sharp")).default;
  const jpg = await sharp({ create: { width: 16, height: 16, channels: 3, background: "#d4ff3a" } }).jpeg().toBuffer();
  await act(who, L, "foto", "src/app/actions.ts#setActivityPhoto", [a.id, `data:image/jpeg;base64,${jpg.toString("base64")}`]);
  db = readDb(who);
  check(who, "foto", Boolean(db.activities.find((x) => x.id === a.id)?.photoAt), "");
  for (const p of [`/actividad/${encodeURIComponent(a.id)}`, "/perfil?tab=actividades", "/estadisticas"]) await page(who, L, p);
  await act(who, L, "quitar-foto", "src/app/actions.ts#setActivityPhoto", [a.id, null]);
  check(who, "quitar-foto", !readDb(who).activities.find((x) => x.id === a.id)?.photoAt, "");
}

// ---------- 8. iPhone: atajo de Salud ----------
async function salud() {
  const who = `prueba-caso-salud-${R}`, L = "es";
  addUser(who, "Hugo Salud");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Hugo Salud", sex: "male" })]);
  // la clave sale en la respuesta de la acción (formato de React): se busca «rio_…»
  const a = ACTIONS["src/app/actions.ts#newHealthKey"];
  steps++;
  const r = await fetch(BASE + a.path, { method: "POST", headers: { "Next-Action": a.id, Accept: "text/x-component", Origin: BASE, cookie: cookieFor(who), "Content-Type": "text/plain;charset=UTF-8" }, body: "[]" });
  const token = (await r.text()).match(/rio_[A-Za-z0-9_-]{20,}/)?.[0]; // no «rio_lang» (la cookie del idioma sale en la página)
  check(who, "clave", Boolean(token), "");
  if (!token) return;
  const send = async (body, key = token) => {
    steps++;
    const res = await fetch(`${BASE}/api/salud`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return [res.status, await res.json().catch(() => ({}))];
  };
  let [st, j] = await send({ date: today, steps: 8234, activeKcal: 512, sueno: "7,5", pulsoReposo: 52, vfc: 58 });
  check(who, "salud-hoy", st === 200 && j.ok && /pasos/.test(j.message), `${st} ${JSON.stringify(j)}`);
  // la respuesta (sale en la notificación del iPhone), en su idioma
  await act(who, "en", "idioma-en", "src/app/lang-actions.ts#setLanguage", [form({ lang: "en" })]);
  [st, j] = await send({ date: today, steps: 9000 });
  check(who, "salud-en-ingles", st === 200 && /9,000 steps/.test(j.message), `${st} ${JSON.stringify(j)}`);
  await act(who, "es", "idioma-es", "src/app/lang-actions.ts#setLanguage", [form({ lang: "es" })]);
  // varios días a la vez (lista)
  [st, j] = await send({ dias: [{ date: day(-2), steps: 6000 }, { date: day(-1), steps: 11000, sleep: 420 }] });
  check(who, "salud-lista", st === 200, `${st} ${JSON.stringify(j)}`);
  [st, j] = await send({ steps: 100 }, "rio_falsa");
  check(who, "clave-falsa", st === 401, String(st));
  [st, j] = await send("nada");
  check(who, "cuerpo-raro", st === 400, `${st} ${JSON.stringify(j)}`);
  const db = readDb(who);
  const h = db.health ?? [];
  check(who, "guardado", h.find((x) => x.date === today)?.steps === 9000 && h.find((x) => x.date === today)?.sleepHours === 7.5 && h.length >= 3, JSON.stringify(h).slice(0, 200));
  for (const p of ["/", "/perfil?tab=salud", "/sueno", "/plan"]) await page(who, L, p);
  await act(who, L, "revocar", "src/app/actions.ts#revokeHealthKey", []);
  [st] = await send({ steps: 1 });
  check(who, "revocada", st === 401, String(st));
}

// ---------- 8 bis. El plan en la app Calendario (enlace suscrito) ----------
async function calendario() {
  const who = `prueba-caso-calendario-${R}`, L = "es";
  addUser(who, "Vera Calendario");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Vera Calendario", strengthPerWeek: 2 })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "10K, con coma", date: day(70), distanceKm: "10", targetTime: "" })]);
  const crear = async () => {
    const a = ACTIONS["src/app/actions.ts#newCalendarLink"];
    steps++;
    const r = await fetch(BASE + a.path, { method: "POST", headers: { "Next-Action": a.id, Accept: "text/x-component", Origin: BASE, cookie: cookieFor(who), "Content-Type": "text/plain;charset=UTF-8" }, body: "[]" });
    return (await r.text()).match(/cal_[A-Za-z0-9_-]{32}/)?.[0];
  };
  // sin cookie de sesión, como lo pide el calendario del móvil
  const leer = async (clave) => {
    steps++;
    const r = await fetch(`${BASE}/api/calendario/${clave}.ics`, { redirect: "manual" });
    return { status: r.status, type: r.headers.get("content-type") ?? "", ics: (await r.text()).replace(/\r\n /g, "") };
  };
  const clave = await crear();
  check(who, "enlace", Boolean(clave), "");
  if (!clave) return;
  let c = await leer(clave);
  const sesiones = readDb(who).plan.weeks.flatMap((w) => w.sessions);
  check(who, "se-lee", c.status === 200 && c.type.startsWith("text/calendar"), `${c.status} ${c.type}`);
  check(who, "todas-las-sesiones", c.ics.split("BEGIN:VEVENT").length - 1 === sesiones.length, `${c.ics.split("BEGIN:VEVENT").length - 1} de ${sesiones.length}`);
  check(who, "clave-guardada-en-claro", !JSON.stringify(readDb(who)).includes(clave), "");
  // «No puedo ese día»: el calendario ya no la tiene ese día
  const libre = sesiones.find((s) => s.date > today && s.type !== "race")?.date;
  await act(who, L, "bloquear", "src/app/actions.ts#markUnavailable", [{}, form({ from: libre, to: libre })]);
  c = await leer(clave);
  check(who, "sigue-al-plan", !c.ics.includes(`DTSTART;VALUE=DATE:${libre.replaceAll("-", "")}`), libre);
  await page(who, L, "/perfil", { expect: ["En el calendario del móvil"] });
  // un enlace nuevo anula el anterior
  const otra = await crear();
  check(who, "enlace-viejo", (await leer(clave)).status === 404 && (await leer(otra)).status === 200, "");
  await act(who, L, "anular", "src/app/actions.ts#revokeCalendarLink", []);
  check(who, "anulado", (await leer(otra)).status === 404, "");
  check(who, "clave-falsa", (await leer("cal_falsa")).status === 404, "");
}

// ---------- 9. Fuerza por grupos, lugares, ejercicio propio y EMOM ----------
async function grupos() {
  const who = `prueba-caso-grupos-${R}`, L = "es";
  addUser(who, "Alba Grupos");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Alba Grupos", level: "intermedio", weeklyKm: 30, longestRunKm: 14, days: [0, 1, 2, 3, 4, 5, 6], longRunDay: 6, strengthPerWeek: 4, strengthStyle: "grupos" })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "15K", date: day(jitter(90)), distanceKm: "15", targetTime: "" })]);
  await act(who, L, "lugar", "src/app/strength-actions.ts#savePlace", [{}, form([["name", "Casa"], ["notes", "Mancuernas de 12 kg"], ["eq", "mancuernas"], ["eq", "bandas"]])]);
  await act(who, L, "lugar-2", "src/app/strength-actions.ts#addPresetPlace", [form({ preset: "Gimnasio" })]);
  let db = readDb(who);
  const casa = db.places?.find((p) => p.name === "Casa");
  check(who, "lugares", db.places?.length === 2 && casa?.equipment.includes("corporal"), JSON.stringify(db.places)?.slice(0, 160));
  await act(who, L, "lugar-activo", "src/app/strength-actions.ts#setActivePlace", [form({ id: casa?.id })]);
  await act(who, L, "ejercicio-propio", "src/app/strength-actions.ts#saveCustomExercise", [{}, form([["name", "Remo con toalla"], ["cat", "fuerza"], ["muscles", "espalda"], ["secondary", "biceps"], ["eq", "corporal"], ["steps", "Tira de la toalla\nAguanta 2 segundos"]])]);
  db = readDb(who);
  const own = db.customExercises?.[0];
  check(who, "ejercicio-propio", own?.name === "Remo con toalla", JSON.stringify(db.customExercises)?.slice(0, 120));
  await act(who, L, "rutina", "src/app/strength-actions.ts#saveRoutine", [{ name: "Espalda casa", exercises: [{ exerciseId: own?.id, sets: [{ reps: 12 }, { reps: 12 }], restSec: 60 }, { exerciseId: "Bent_Over_Two-Dumbbell_Row", sets: [{ reps: 10, kg: 12 }], restSec: 90 }] }]);
  db = readDb(who);
  const r = db.routines?.find((x) => x.name === "Espalda casa");
  await act(who, L, "rutina-al-plan", "src/app/strength-actions.ts#setRoutinePlanSlot", [form({ id: r?.id, slot: "espalda" })]);
  db = readDb(who);
  const used = db.plan?.weeks.flatMap((w) => w.sessions).filter((s) => s.routineId === r?.id) ?? [];
  check(who, "rutina-en-plan", used.length > 0, `sesiones con la rutina: ${used.length}`);
  // EMOM de 10 minutos con 8 rondas hechas
  await act(who, L, "emom", "src/app/strength-actions.ts#finishWorkout", [{ name: "EMOM burpees", startLocal: `${today}T07:00:00`, durationSec: 600, rpe: 9, workout: { emom: { intervalSec: 60, rounds: 10, done: 8 }, exercises: [{ exerciseId: "Mountain_Climbers", sets: Array.from({ length: 10 }, (_, i) => ({ reps: 10, done: i < 8 })) }] } }]);
  check(who, "animacion-emom", celebrated[who] === "strength", `animación ${celebrated[who]}`);
  db = readDb(who);
  const emom = db.activities.find((a) => a.name === "EMOM burpees");
  check(who, "emom", emom?.workout?.emom?.done === 8 && emom.workout.exercises[0]?.sets.length === 8, JSON.stringify(emom?.workout)?.slice(0, 160));
  for (const p of ["/fuerza", "/plan/actual", "/", `/actividad/${encodeURIComponent(emom?.id ?? "x")}`, `/fuerza/ejercicios/${encodeURIComponent(own?.id ?? "x")}`]) await page(who, L, p);
  // borrar lo propio: el ejercicio no puede romper la rutina
  await act(who, L, "borrar-ejercicio", "src/app/strength-actions.ts#deleteCustomExercise", [form({ id: own?.id })]);
  await act(who, L, "borrar-lugar", "src/app/strength-actions.ts#deletePlace", [form({ id: casa?.id })]);
  for (const p of ["/fuerza", "/plan/actual"]) await page(who, L, p);
}

// ---------- 10. Se equivoca: los errores tienen que salir (y nada se guarda) ----------
async function errores() {
  const who = `prueba-caso-errores-${R}`, L = "es";
  addUser(who, "Rita Errores");
  await act(who, L, "edad-rara", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Rita", age: 3 })], { error: true });
  await act(who, L, "sin-dias", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Rita", days: [3] })], { error: true });
  await act(who, L, "tirada-fuera", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Rita", days: [0, 2], longRunDay: 6 })], { error: true });
  check(who, "nada-guardado", !readDb(who).profile, "");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Rita Errores" })]);
  await act(who, L, "carrera-pasada", "src/app/actions.ts#saveGoal", [{}, form({ name: "Pasada", date: day(-5), distanceKm: "10", targetTime: "" })], { error: true });
  await act(who, L, "carrera-tiempo-raro", "src/app/actions.ts#saveGoal", [{}, form({ name: "Rara", date: day(60), distanceKm: "10", targetTime: "abc" })], { error: true });
  await act(who, L, "entreno-futuro", "src/app/actions.ts#saveActivity", [{}, form({ date: day(2), sport: "run", distanceKm: "5", duration: "30:00" })], { error: true });
  await act(who, L, "ritmo-imposible", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-1), sport: "run", distanceKm: "10", duration: "10:00" })], { error: true });
  await act(who, L, "sin-tiempo", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-1), sport: "run", distanceKm: "5" })], { error: true });
  await act(who, L, "fc-rara", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-1), sport: "run", distanceKm: "5", duration: "30:00", avgHr: "300" })], { error: true });
  await act(who, L, "medida-rara", "src/app/strength-actions.ts#saveMeasurement", [{}, form({ date: today, weightKg: "900" })], { error: true });
  await act(who, L, "objetivo-raro", "src/app/progress-actions.ts#addTarget", [{}, form({ period: "week", metric: "km", sport: "run", value: "-3" })], { error: true });
  await act(who, L, "rutina-vacia", "src/app/strength-actions.ts#saveRoutine", [{ name: "Vacía", exercises: [] }], { error: true });
  await act(who, L, "rutina-sin-nombre", "src/app/strength-actions.ts#saveRoutine", [{ name: "", exercises: [{ exerciseId: "Pushups", sets: [{ reps: 10 }] }] }], { error: true });
  await act(who, L, "bloquear-pasado", "src/app/actions.ts#markUnavailable", [{}, form({ from: day(-3), to: day(-1) })], { error: true });
  await act(who, L, "bloquear-largo", "src/app/actions.ts#markUnavailable", [{}, form({ from: day(1), to: day(80) })], { error: true });
  await act(who, L, "foto-mala", "src/app/actions.ts#setActivityPhoto", ["no-existe", "data:image/jpeg;base64,xxxx"], { error: true });
  await act(who, L, "borrar-sin-confirmar", "src/app/auth-actions.ts#deleteAccount", [{}, form({ confirm: "no" })], { error: true });
  const db = readDb(who);
  check(who, "nada-de-mas", db.activities.length === 0 && !(db.measurements ?? []).length && !(db.targets ?? []).length && !(db.routines ?? []).length && !(db.unavailableDates ?? []).length, JSON.stringify({ a: db.activities.length, m: db.measurements, t: db.targets, r: db.routines?.length, u: db.unavailableDates }));
  // los mensajes, en su idioma: el mismo error en inglés no sale en español
  const en = await act(who, "en", "error-en-ingles", "src/app/actions.ts#saveActivity", [{}, form({ date: day(2), sport: "run", distanceKm: "5", duration: "30:00" })], { error: true });
  check(who, "error-traducido", en && !/futura|fecha/i.test(en), en);
}

// ---------- 11. Cambia de idea: termina el plan, otro objetivo, otro idioma ----------
async function cambia() {
  const who = `prueba-caso-cambia-${R}`, L = "es";
  addUser(who, "Leo Cambia");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Leo Cambia", level: "intermedio", weeklyKm: 30, longestRunKm: 15 })]);
  await act(who, L, "media", "src/app/actions.ts#saveGoal", [{}, form({ name: "Media", date: day(jitter(80)), distanceKm: "21.0975", targetTime: "" })]);
  await act(who, L, "terminar", "src/app/actions.ts#clearPlan", []);
  let db = readDb(who);
  check(who, "terminar", !db.plan && (db.pastPlans?.length ?? 0) === 1, `plan ${Boolean(db.plan)} anteriores ${db.pastPlans?.length}`);
  await act(who, L, "10k", "src/app/actions.ts#saveGoal", [{}, form({ name: "10K nuevo", date: day(45), distanceKm: "10", targetTime: "45:00" })]);
  db = readDb(who);
  check(who, "nuevo-plan", db.plan?.goal.name === "10K nuevo", db.plan?.goal.name);
  const past = db.pastPlans?.[0];
  if (past) {
    await page(who, L, `/plan/anterior/${encodeURIComponent(past.id)}`);
    await act(who, L, "borrar-anterior", "src/app/actions.ts#deletePastPlan", [form({ id: past.id })]);
    check(who, "borrar-anterior", !(readDb(who).pastPlans ?? []).length, JSON.stringify(readDb(who).pastPlans?.map((p) => p.id)));
  }
  // cambia la fecha de su carrera (otra vez el mismo formulario)
  await act(who, L, "otra-fecha", "src/app/actions.ts#saveGoal", [{}, form({ name: "10K nuevo", date: day(60), distanceKm: "10", targetTime: "45:00" })]);
  check(who, "otra-fecha", readDb(who).plan?.goal.date === day(60), readDb(who).plan?.goal.date);
  for (const lang of ["ca", "pt"]) {
    await act(who, lang, `idioma-${lang}`, "src/app/lang-actions.ts#setLanguage", [form({ lang })]);
    check(who, `idioma-${lang}`, readDb(who).lang === lang, readDb(who).lang);
    for (const p of PAGES.filter((x) => x !== "/perfil?tab=salud")) await page(who, lang, p, { spanishOk: ["Leo", "10K nuevo", "Zancavolt", "Carrera urbana"] });
  }
}

// ---------- 12. Memoria de la IA: preferencias y valoraciones (sin llamar a la IA) ----------
async function memoria() {
  const who = `prueba-caso-memoria-${R}`, L = "es";
  addUser(who, "Ana Memoria");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Ana Memoria" })]);
  await act(who, L, "preferencia", "src/app/ai-actions.ts#addAiPreference", [{}, form({ text: "No quiero zancadas", area: "fuerza" })]);
  await act(who, L, "repetida", "src/app/ai-actions.ts#addAiPreference", [{}, form({ text: "No quiero zancadas", area: "fuerza" })], { error: true });
  await act(who, L, "corta", "src/app/ai-actions.ts#addAiPreference", [{}, form({ text: "x", area: "todas" })], { error: true });
  let db = readDb(who);
  const pref = db.aiPreferences?.[0];
  check(who, "preferencia", db.aiPreferences?.length === 1 && pref?.text === "No quiero zancadas", JSON.stringify(db.aiPreferences));
  // valorar una respuesta del plan (hace falta un resumen guardado)
  db.coach = { updatedAt: new Date().toISOString(), model: "x", summary: "Mantienes la carga.", changed: 0 };
  writeDb(who, db);
  await act(who, L, "valorar-mal", "src/app/ai-actions.ts#rateAi", [{}, form({ area: "plan", ref: db.coach.updatedAt, rating: "-1", reason: "Me pone las series el día antes de la tirada" })]);
  db = readDb(who);
  check(who, "valoracion", db.aiFeedback?.length === 1 && db.aiPreferences?.length === 2, `valoraciones ${db.aiFeedback?.length} preferencias ${db.aiPreferences?.length}`);
  await act(who, L, "quitar-preferencia", "src/app/ai-actions.ts#deleteAiPreference", [form({ id: pref?.id })]);
  check(who, "quitar-preferencia", readDb(who).aiPreferences?.length === 1, "");
  for (const p of ["/entrenador", "/plan/actual"]) await page(who, L, p);
  for (const sport of ["ride", "swim", "walk", "strength", "other"]) {
    await act(who, L, `registrar-${sport}`, "src/app/actions.ts#saveActivity", [{}, form({ date: day(-3), time: "10:00", sport, name: `Prueba ${sport}`, distanceKm: sport === "strength" ? "0" : "2", duration: "40:00" })]);
    check(who, `animacion-${sport}`, celebrated[who] === sport, `animación ${celebrated[who]}`);
  }
  db = readDb(who);
  const at = new Date().toISOString();
  db.strengthChat = [...(db.strengthChat ?? []), { role: "assistant", at, text: "Lo apunto", activity: { sport: "ride", date: day(-2), name: "Bici del chat", durationSec: 3600, distanceKm: 20 } }];
  writeDb(who, db);
  await act(who, L, "guardar-chat", "src/app/strength-actions.ts#saveChatActivity", [form({ at })]);
  check(who, "animacion-chat", celebrated[who] === "ride", `animación ${celebrated[who]}`);
  await act(who, L, "guardar-chat-otra-vez", "src/app/strength-actions.ts#saveChatActivity", [form({ at })]);
  check(who, "sin-animacion-chat-repetido", !celebrated[who], "guardar otra vez lanza la animación");
  check(who, "chat-una-vez", readDb(who).activities.filter((x) => x.name === "Bici del chat").length === 1, "");
}

// ---------- 13. Se va: borra su cuenta y no queda nada ----------
async function seVa() {
  const who = `prueba-caso-adios-${R}`, L = "es";
  addUser(who, "Iván Adiós");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Iván Adiós" })]);
  const t0r = Date.parse(`${today}T07:00:00`);
  const pts = Array.from({ length: 121 }, (_, k) => ({ t: t0r + k * 3000, lat: 37.2 + k * 5e-5, lon: -3.6, alt: 640, acc: 6 }));
  await act(who, L, "gps", "src/app/actions.ts#saveRecordedRun", [{ sport: "run", name: "Última", startLocal: `${today}T07:00:00`, points: pts, rpe: 5 }]);
  const a = readDb(who).activities[0];
  await act(who, L, "borrar-cuenta", "src/app/auth-actions.ts#deleteAccount", [{}, form({ confirm: "BORRAR" })]);
  const { existsSync } = await import("node:fs");
  check(who, "sin-datos", !existsSync(`data/db_${who}.json`), "queda su Db");
  check(who, "sin-usuario", !JSON.parse(readFileSync(USERS, "utf8")).users.some((u) => u.id === who), "queda en users.json");
  check(who, "sin-serie", !a || !existsSync(`data/serie_${who}_${a.id}.json`), "queda la serie de su carrera con GPS");
}

// ---------- 14. Rutinas desde el chat: crear, cambiar la suya en su sitio, borrar ----------
async function rutinasChat() {
  const who = `prueba-caso-rutinas-${R}`, L = "es";
  addUser(who, "Rosa Rutinas");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Rosa Rutinas", focus: "fuerza", strengthPerWeek: 3 })]);
  const ej = (id, kg) => ({ exerciseId: id, sets: [{ reps: 10, kg }, { reps: 10, kg }, { reps: 10, kg }], restSec: 90 });
  let db = readDb(who);
  const at1 = new Date(Date.now() - 60000).toISOString();
  db.strengthChat = [{ role: "user", at: new Date(Date.now() - 70000).toISOString(), text: "Hazme una de empuje" }, { role: "assistant", at: at1, text: "Aquí la tienes", routines: [{ name: "Empuje", exercises: [ej("Pushups", 0), ej("Dumbbell_Bench_Press", 14)] }] }];
  writeDb(who, db);
  await act(who, L, "guardar-rutina-chat", "src/app/strength-actions.ts#saveChatRoutines", [form({ at: at1 })]);
  db = readDb(who);
  const r = db.routines?.find((x) => x.name === "Empuje");
  check(who, "rutina-del-chat", r?.exercises.length === 2 && r.id, JSON.stringify(db.routines)?.slice(0, 160));
  await act(who, L, "guardar-otra-vez", "src/app/strength-actions.ts#saveChatRoutines", [form({ at: at1 })]);
  check(who, "sin-duplicar", readDb(who).routines?.length === 1, `rutinas ${readDb(who).routines?.length}`);
  // le pide cambiarla: la IA la devuelve con su id y se cambia la suya, no una copia
  db = readDb(who);
  const at2 = new Date().toISOString();
  db.strengthChat.push({ role: "assistant", at: at2, text: "Cambiada", routines: [{ id: r?.id, name: "Empuje B", exercises: [ej("Pushups", 0), ej("Dumbbell_Bench_Press", 16), ej("Dips_-_Triceps_Version", 0)] }] });
  writeDb(who, db);
  await act(who, L, "cambiar-rutina-chat", "src/app/strength-actions.ts#saveChatRoutines", [form({ at: at2 })]);
  db = readDb(who);
  const r2 = db.routines?.find((x) => x.id === r?.id);
  check(who, "cambiada-en-su-sitio", db.routines?.length === 1 && r2?.name === "Empuje B" && r2.exercises.length === 3 && r2.createdAt === r?.createdAt, JSON.stringify(db.routines?.map((x) => [x.id === r?.id, x.name, x.exercises.length])));
  for (const p of ["/fuerza", "/entrenador"]) await page(who, L, p, { expect: ["Empuje B"] });
  await act(who, L, "medida", "src/app/strength-actions.ts#saveMeasurement", [{}, form({ date: day(-2), weightKg: "61.2" })]);
  await act(who, L, "borrar-medida", "src/app/strength-actions.ts#deleteMeasurement", [form({ date: day(-2) })]);
  check(who, "medida-borrada", !(readDb(who).measurements ?? []).some((x) => x.date === day(-2)), "");
  await act(who, L, "borrar-rutina", "src/app/strength-actions.ts#deleteRoutine", [form({ id: r?.id })]);
  check(who, "rutina-borrada", !(readDb(who).routines ?? []).length, "");
  await act(who, L, "vaciar-chat", "src/app/strength-actions.ts#clearStrengthChat", []);
  check(who, "chat-vacio", !readDb(who).strengthChat?.length, "");
  for (const p of ["/fuerza", "/entrenador"]) await page(who, L, p);
}

// ---------- 15. Amigos por código, solicitud cancelada, sesión descartada y foto de perfil ----------
async function codigo() {
  const a = `prueba-caso-codigoa-${R}`, b = `prueba-caso-codigob-${R}`, c = `prueba-caso-codigoc-${R}`, L = "es";
  addUser(a, "Alba Código");
  addUser(b, "Bruno Código");
  addUser(c, "Carla Código");
  for (const [who, name] of [[a, "Alba Código"], [b, "Bruno Código"], [c, "Carla Código"]]) await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name })]);
  const users = () => JSON.parse(readFileSync(USERS, "utf8")).users;
  const old = users().find((u) => u.id === a)?.friendCode;
  await act(a, L, "codigo-nuevo", "src/app/auth-actions.ts#newFriendCode", []);
  const code = users().find((u) => u.id === a)?.friendCode;
  check(a, "codigo-nuevo", code && code !== old, `${old} → ${code}`);
  await act(b, L, "codigo-viejo", "src/app/auth-actions.ts#addFriend", [{}, form({ code: old })], { error: true });
  await act(b, "en", "por-codigo", "src/app/auth-actions.ts#addFriend", [{}, form({ code: code.toLowerCase() })]);
  check(b, "mensaje-en-ingles", said[b] && /Alba/.test(said[b]) && !/podéis|estadísticas/.test(said[b]), said[b]);
  check(b, "amigos-por-codigo", users().find((u) => u.id === b)?.friends.includes(a) && users().find((u) => u.id === a)?.friends.includes(b), "");
  await act(b, L, "ya-amigos", "src/app/auth-actions.ts#addFriend", [{}, form({ code })], { error: true });
  await act(a, L, "propio-codigo", "src/app/auth-actions.ts#addFriend", [{}, form({ code })], { error: true });
  // en inglés, el error tiene que salir en inglés
  const en = await act(c, "en", "codigo-malo-en", "src/app/auth-actions.ts#addFriend", [{}, form({ code: "ZZZZZZ" })], { error: true });
  check(c, "error-en-ingles", en && !/[áéíóúñ]|No hay nadie|código/i.test(en), en);
  // solicitud enviada y cancelada
  await act(a, L, "pedir", "src/app/auth-actions.ts#requestFriend", [form({ id: c })]);
  await act(a, L, "cancelar", "src/app/auth-actions.ts#cancelRequest", [form({ id: c })]);
  const uc = users().find((u) => u.id === c);
  check(a, "solicitud-cancelada", !(uc?.requests ?? []).includes(a) && !uc?.friends.includes(a), JSON.stringify(uc?.requests));
  // entreno juntos: el amigo lo descarta y no se le añade
  await act(a, L, "entreno-juntos", "src/app/actions.ts#saveActivity", [{}, form([["date", day(-1)], ["time", "08:00"], ["sport", "run"], ["name", "Series con Bruno"], ["distanceKm", "6"], ["duration", "33:00"], ["with", b]])]);
  const s1 = readDb(a).activities.find((x) => x.name === "Series con Bruno");
  if (s1) {
    await act(b, L, "descartar", "src/app/actions.ts#dismissSharedActivity", [form({ owner: a, id: s1.id })]);
    const db = readDb(b);
    check(b, "descartada", db.dismissedShared?.includes(`${a}:${s1.id}`) && !db.activities.some((x) => x.sharedFrom), JSON.stringify(db.dismissedShared));
  }
  await page(b, L, "/amigos");
  // foto de perfil
  const sharp = (await import("sharp")).default;
  const jpg = await sharp({ create: { width: 32, height: 32, channels: 3, background: "#3ec6ff" } }).jpeg().toBuffer();
  await act(a, L, "avatar", "src/app/auth-actions.ts#saveAvatar", [`data:image/jpeg;base64,${jpg.toString("base64")}`]);
  check(a, "avatar", Boolean(users().find((u) => u.id === a)?.photoAt), "");
  await act(a, L, "avatar-malo", "src/app/auth-actions.ts#saveAvatar", ["data:image/jpeg;base64,xxxx"], { error: true });
  await act(a, L, "quitar-avatar", "src/app/auth-actions.ts#removeAvatar", []);
  check(a, "sin-avatar", !users().find((u) => u.id === a)?.photoAt, "");
  for (const p of ["/amigos", `/amigos/${b}`, "/perfil"]) await page(a, L, p);
}

// ---------- 16. Prueba la app con datos de ejemplo, ajusta su perfil y el recorrido de su carrera ----------
async function curioso() {
  const who = `prueba-caso-curioso-${R}`, L = pickOne(["es", "en", "fr"]);
  addUser(who, "Curro Curioso");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Curro Curioso", weeklyKm: 25, longestRunKm: 12 })]);
  await act(who, L, "demo", "src/app/actions.ts#loadDemo", []);
  let db = readDb(who);
  const demo = db.activities.filter((x) => x.source === "demo").length;
  check(who, "demo", demo > 20 && db.profile?.name === "Curro Curioso", `demo ${demo}`);
  // el título de la pestaña sigue en español (pendiente: «Estadísticas · Zancavolt»)
  for (const p of ["/", "/estadisticas", "/perfil?tab=actividades", "/perfil?tab=running"]) await page(who, L, p, { spanishOk: ["Zancavolt"] });
  if (L !== "es") check(who, "demo-en-su-idioma", !readDb(who).activities.some((x) => ["Tirada larga", "Rodaje suave"].includes(x.name)), "nombres de la demo en español");
  await act(who, L, "medias", "src/app/actions.ts#syncProfileAverages", []);
  db = readDb(who);
  check(who, "medias", Number.isFinite(db.profile?.weeklyKm) && Number.isFinite(db.profile?.longestRunKm), JSON.stringify([db.profile?.weeklyKm, db.profile?.longestRunKm]));
  await act(who, L, "sesiones-perdidas", "src/app/actions.ts#checkMissedSessions", []);
  await act(who, L, "esfuerzos", "src/app/progress-actions.ts#loadOldEfforts", []);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "Media de montaña", date: day(84), distanceKm: "21.1", targetTime: "" })]);
  // un recorrido con su desnivel: al aplicarlo, la carrera lo toma y el plan se rehace
  db = readDb(who);
  if (db.goal) {
    db.goal.course = { route: "", distanceKm: 21.1, elevationGainM: 640, elevationLossM: 640, markers: [], fileName: "media.gpx", name: "Recorrido" };
    writeDb(who, db);
    await act(who, L, "aplicar-recorrido", "src/app/actions.ts#applyCourseToPlan", []);
    db = readDb(who);
    check(who, "recorrido", db.goal?.elevationGainM === 640 && db.plan?.weeks.length > 0, JSON.stringify(db.goal)?.slice(0, 160));
    await page(who, L, "/plan/actual");
    await act(who, L, "quitar-recorrido", "src/app/actions.ts#removeCourse", []);
    check(who, "sin-recorrido", !readDb(who).goal?.course && readDb(who).goal?.elevationGainM === 640, "");
  }
  await act(who, L, "quitar-demo", "src/app/actions.ts#clearDemo", []);
  db = readDb(who);
  check(who, "sin-demo", !db.activities.some((x) => x.source === "demo") && db.profile?.name === "Curro Curioso" && db.plan, `quedan ${db.activities.length}`);
  for (const p of ["/", "/estadisticas", "/plan/actual"]) await page(who, L, p, { spanishOk: ["Zancavolt"] });
}

// ---------- 17. Veterana: cuatro años de historial (más de 1.000 entrenos); que todo siga abriendo rápido ----------
async function veterana() {
  const who = `prueba-caso-veterana-${R}`, L = "es";
  addUser(who, "Vera Veterana");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Vera Veterana", level: "avanzado", yearsRunning: 10, weeklyKm: 55, longestRunKm: 26, days: [0, 1, 2, 3, 4, 6], longRunDay: 6, strengthPerWeek: 2 })]);
  await act(who, L, "demo", "src/app/actions.ts#loadDemo", []);
  // la demo son unas semanas: se copia hacia atrás hasta cubrir tres años, con otros ids y otras fechas
  let db = readDb(who);
  const demo = db.activities.filter((x) => x.source === "demo");
  const dates = demo.map((x) => Date.parse(`${x.date}T12:00:00`)).sort((a, b) => a - b);
  const spanDays = Math.max(7, Math.round((dates.at(-1) - dates[0]) / 864e5) + 7);
  const shift = (iso, d) => {
    const t = new Date(Date.parse(iso.length === 10 ? `${iso}T12:00:00` : iso) - d * 864e5);
    return iso.length === 10 ? ymd(t) : `${ymd(t)}${iso.slice(10)}`;
  };
  const copies = [];
  for (let k = 1; k * spanDays <= 4 * 365; k++)
    for (const a of demo) copies.push({ ...structuredClone(a), id: `${a.id}-v${k}`, date: shift(a.date, k * spanDays), startLocal: shift(a.startLocal, k * spanDays) });
  db.activities = [...copies, ...db.activities].sort((a, b) => a.startLocal.localeCompare(b.startLocal));
  writeDb(who, db);
  check(who, "historial-largo", db.activities.length > 1000, `entrenos ${db.activities.length}`);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "Maratón de Valencia", date: day(jitter(110)), distanceKm: "42.195", targetTime: "3:10:00" })]);
  check(who, "plan", readDb(who).plan?.weeks.length > 0, "sin plan");
  for (const p of PAGES) await page(who, L, p);
  // un objetivo puesto y quitado; un entreno borrado
  await act(who, L, "objetivo", "src/app/progress-actions.ts#addTarget", [{}, form({ period: "week", metric: "km", sport: "run", value: "50" })]);
  const tg = readDb(who).targets?.at(-1);
  if (tg) {
    await act(who, L, "quitar-objetivo", "src/app/progress-actions.ts#deleteTarget", [form({ id: tg.id })]);
    check(who, "objetivo-quitado", !(readDb(who).targets ?? []).some((x) => x.id === tg.id), "");
  } else bad(who, "objetivo", "no-cumple", "no se guardó el objetivo");
  const victim = readDb(who).activities.at(-1);
  await act(who, L, "borrar-entreno", "src/app/actions.ts#deleteActivity", [form({ id: victim.id })]);
  check(who, "entreno-borrado", !readDb(who).activities.some((x) => x.id === victim.id), "");
  for (const p of ["/", "/estadisticas", "/perfil?tab=actividades"]) await page(who, L, p);
}

// ---------- 18. Se va de vacaciones: marca días sin poder entrenar, lo deshace y se lo pide al chat ----------
async function vacaciones() {
  const who = `prueba-caso-vacaciones-${R}`, L = pickOne(["es", "en", "pt"]);
  addUser(who, "Valeria Vacaciones");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Valeria Vacaciones", level: "intermedio", weeklyKm: 30, longestRunKm: 14, days: [0, 2, 4, 6], longRunDay: 6, strengthPerWeek: 1 })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "Media de otoño", date: day(jitter(90)), distanceKm: "21.0975", targetTime: "" })]);
  const sessions = (db) => db.plan?.weeks.flatMap((w) => w.sessions) ?? [];
  const off = [day(2), day(3), day(4), day(5), day(6)];
  await act(who, L, "vacaciones", "src/app/actions.ts#markUnavailableDates", [off]);
  let db = readDb(who);
  check(who, "fechas-guardadas", off.every((d) => db.unavailableDates?.includes(d)), JSON.stringify(db.unavailableDates));
  const busy = sessions(db).filter((x) => off.includes(x.date) && x.type !== "rest" && !x.skipped);
  check(who, "nada-en-vacaciones", !busy.length, busy.map((x) => `${x.date} ${x.type}`).join(", "));
  await page(who, L, "/plan/actual");
  await page(who, L, "/");
  await act(who, L, "deshacer", "src/app/actions.ts#undoSkip", []);
  db = readDb(who);
  check(who, "deshecho", !off.some((d) => db.unavailableDates?.includes(d)), JSON.stringify(db.unavailableDates));
  await act(who, L, "fechas-raras", "src/app/actions.ts#markUnavailableDates", [["ayer", day(400)]], { error: true });
  // se lo cuenta al chat: la IA deja los días listos y el botón «Aplicar» los marca
  db = readDb(who);
  const at = new Date().toISOString();
  db.strengthChat = [{ role: "user", at: new Date(Date.now() - 5000).toISOString(), text: "El jueves y el viernes no puedo" }, { role: "assistant", at, text: "Lo muevo", planDays: [day(8), day(9)] }];
  writeDb(who, db);
  await act(who, L, "aplicar-chat", "src/app/strength-actions.ts#applyChatPlan", [{}, form({ at })]);
  db = readDb(who);
  check(who, "dias-del-chat", [day(8), day(9)].every((d) => db.unavailableDates?.includes(d)), JSON.stringify(db.unavailableDates));
  await act(who, L, "aplicar-otra-vez", "src/app/strength-actions.ts#applyChatPlan", [{}, form({ at })]);
  check(who, "sin-repetir", readDb(who).unavailableDates?.filter((d) => d === day(8)).length === 1, "");
  await act(who, L, "aplicar-nada", "src/app/strength-actions.ts#applyChatPlan", [{}, form({ at: "1999-01-01T00:00:00.000Z" })], { error: true });
  await act(who, L, "liberar", "src/app/actions.ts#clearUnavailable", [form({ date: day(8) })]);
  check(who, "liberado", !readDb(who).unavailableDates?.includes(day(8)) && readDb(who).unavailableDates?.includes(day(9)), JSON.stringify(readDb(who).unavailableDates));
  for (const p of ["/plan/actual", "/entrenador", "/"]) await page(who, L, p);
}

// ---------- 19. Recién llegado: entra sin perfil y abre todas las pantallas antes de rellenar nada ----------
async function recien() {
  const who = `prueba-caso-recien-${R}`, L = pickOne(["es", "en", "ca", "pt", "fr"]);
  addUser(who, "Nico Nuevo");
  for (const p of [...PAGES, "/fuerza/entreno", "/fuerza/ejercicios", "/fuerza/emom", "/fuerza/material", "/fuerza/medidas", "/herramientas", "/premium", "/ajustes", "/sueno"]) await page(who, L, p, { spanishOk: ["Zancavolt"] });
  check(who, "sigue-sin-perfil", !readDb(who).profile, "abrir pantallas no debería crear el perfil");
  // registra algo sin tener perfil ni plan
  await act(who, L, "registrar-sin-perfil", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-1), time: "19:00", sport: "walk", name: "Paseo", distanceKm: "4", duration: "50:00", feel: "bien" })]);
  check(who, "guardado", readDb(who).activities.some((x) => x.name === "Paseo"), "");
  for (const p of ["/", "/estadisticas"]) await page(who, L, p, { spanishOk: ["Zancavolt"] });
}

// ---------- 20. Móvil compartido: dos cuentas, cada una ve solo lo suyo (también el entreno en curso) ----------
async function compartido() {
  const a = `prueba-caso-compartea-${R}`, b = `prueba-caso-comparteb-${R}`, L = "es";
  addUser(a, "Sara Comparte");
  addUser(b, "Teo Comparte");
  await act(a, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Sara Comparte", focus: "fuerza", strengthPerWeek: 3 })]);
  await act(b, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Teo Comparte", weeklyKm: 20 })]);
  await act(a, L, "rutina", "src/app/strength-actions.ts#saveRoutine", [{ name: "Rutina de Sara", exercises: [{ exerciseId: "Pushups", sets: [{ reps: 12 }, { reps: 12 }], restSec: 60 }] }]);
  const r = readDb(a).routines?.[0];
  await act(a, L, "entreno", "src/app/strength-actions.ts#finishWorkout", [{ name: "Rutina de Sara", startLocal: `${day(-1)}T18:00:00`, durationSec: 1800, rpe: 7, workout: { routineId: r?.id, exercises: [{ exerciseId: "Pushups", sets: [{ reps: 12, done: true }] }] } }]);
  // el entreno en curso se guarda en el móvil con la cuenta: la página del entreno lleva el id de quien la abre
  const ha = await fetch(`${BASE}/fuerza/entreno?rutina=${r?.id}`, { headers: { cookie: cookieFor(a, L) } }).then((x) => x.text());
  const hb = await fetch(`${BASE}/fuerza/entreno?rutina=${r?.id}`, { headers: { cookie: cookieFor(b, L) } }).then((x) => x.text());
  steps += 2;
  check(a, "entreno-con-dueno", ha.includes(a) && !ha.includes(b), "la página del entreno no lleva el id de la cuenta");
  check(b, "rutina-ajena-no", !visible(hb).some((l) => l.includes("Rutina de Sara")), "abre la rutina de otra cuenta");
  const linesB = await page(b, L, "/fuerza");
  check(b, "no-ve-lo-de-otra", !(linesB ?? []).some((l) => l.includes("Rutina de Sara")), "ve la rutina de otra cuenta");
  const linesB2 = await page(b, L, "/perfil?tab=actividades");
  check(b, "no-ve-entrenos-ajenos", !(linesB2 ?? []).some((l) => l.includes("Rutina de Sara")), "ve los entrenos de otra cuenta");
  const linesA = await page(a, L, "/perfil?tab=actividades");
  check(a, "ve-lo-suyo", (linesA ?? []).some((l) => l.includes("Rutina de Sara")), "");
}

// ---------- 21. Entra con correo y contraseña: cuenta nueva, fallos, freno, contraseña olvidada y salir ----------
// (su id lo pone la app; se borra en limpiar() por el dominio del correo)
const TEST_MAIL = "@prueba-caso.test";
async function correo() {
  const who = `prueba-caso-correo-${R}`, L = pickOne(["es", "en", "fr"]);
  const email = `correo-${R}-${int(1000, 9999)}${TEST_MAIL}`;
  const pw = "contraseña-larga-1";
  await act(who, L, "correo-malo", "src/app/auth-actions.ts#signUp", [{}, form({ name: "Coral Correo", email: "no-es-un-correo", password: pw })], { error: true });
  const corta = await act(who, L, "clave-corta", "src/app/auth-actions.ts#signUp", [{}, form({ name: "Coral Correo", email, password: "123" })], { error: true });
  if (L !== "es") check(who, "error-en-su-idioma", corta && !/contraseña|caracteres/i.test(corta), corta);
  await act(who, L, "alta", "src/app/auth-actions.ts#signUp", [{}, form({ name: "Coral Correo", email, password: pw })]);
  const raw = readFileSync(USERS, "utf8");
  const u = JSON.parse(raw).users.find((x) => x.email === email);
  check(who, "cuenta-creada", u?.id && u.passHash && u.salt, JSON.stringify(u)?.slice(0, 120));
  check(who, "sin-clave-en-claro", !raw.includes(pw), "la contraseña está guardada tal cual");
  await act(who, L, "alta-repetida", "src/app/auth-actions.ts#signUp", [{}, form({ name: "Otra", email: email.toUpperCase(), password: pw })], { error: true });
  await act(who, L, "entrar", "src/app/auth-actions.ts#loginPassword", [{}, form({ email, password: pw })]);
  // cinco fallos seguidos: a la sexta no deja entrar ni con la buena
  for (let i = 0; i < 5; i++) await act(who, L, "clave-mala", "src/app/auth-actions.ts#loginPassword", [{}, form({ email, password: `mala-${i}` })], { error: true });
  const frenado = await act(who, L, "frenado", "src/app/auth-actions.ts#loginPassword", [{}, form({ email, password: pw })], { error: true });
  check(who, "freno", Boolean(frenado), "");
  rmSync(`data/intentos_entrar_${createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 32)}.json`, { force: true });
  await act(who, L, "entrar-otra-vez", "src/app/auth-actions.ts#loginPassword", [{}, form({ email: ` ${email.toUpperCase()} `, password: pw })]);
  // olvidada: la misma respuesta haya cuenta o no (no se desvela qué correos tienen cuenta)
  await act(who, L, "olvidada", "src/app/auth-actions.ts#forgotPassword", [{}, form({ email })]);
  const a1 = said[who];
  await act(who, L, "olvidada-sin-cuenta", "src/app/auth-actions.ts#forgotPassword", [{}, form({ email: `nadie-${R}${TEST_MAIL}` })]);
  check(who, "misma-respuesta", a1 === said[who], `${a1} / ${said[who]}`);
  rmSync(`data/intentos_enlace_${createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 32)}.json`, { force: true });
  if (u?.id) {
    await act(u.id, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Coral Correo" })]);
    for (const p of ["/", "/perfil", "/amigos"]) await page(u.id, L, p);
    await act(u.id, L, "salir", "src/app/auth-actions.ts#logout", []);
  }
  for (const p of ["/login", "/login/crear", "/login/olvide"]) {
    const res = await fetch(BASE + p, { headers: { cookie: `rio_lang=${L}` } });
    steps++;
    if (res.status !== 200) bad(who, p, "estado", res.status);
  }
}

// ---------- 22. Android: Health Connect manda varios días y la app guarda los avisos de cada móvil ----------
async function android() {
  const who = `prueba-caso-android-${R}`, L = pickOne(["es", "pt", "ca"]);
  addUser(who, "Andrés Android");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Andrés Android", sex: "male", weeklyKm: 25, longestRunKm: 12 })]);
  const dias = Array.from({ length: 7 }, (_, i) => ({ fecha: day(-i), pasos: jitter(9000, 3000), kcalActivas: jitter(500, 200), pulsoReposo: jitter(55, 5), vfc: jitter(60, 15), sueno: 6 + rnd() * 2 }));
  await act(who, L, "health-connect", "src/app/actions.ts#saveHealthFromApp", [{ dias }]);
  let db = readDb(who);
  check(who, "7-dias", db.health?.length === 7 && db.healthConnectAt, `días ${db.health?.length}`);
  // otra vez hoy con más pasos: se cambia ese día, no se duplica
  await act(who, L, "otra-vez", "src/app/actions.ts#saveHealthFromApp", [{ dias: [{ fecha: today, pasos: 15000 }] }]);
  db = readDb(who);
  check(who, "sin-duplicar", db.health?.length === 7 && db.health.find((d) => d.date === today)?.steps === 15000 && db.health.find((d) => d.date === today)?.restingHr, JSON.stringify(db.health?.find((d) => d.date === today)));
  await act(who, L, "pasos-negativos", "src/app/actions.ts#saveHealthFromApp", [{ dias: [{ fecha: today, pasos: -5 }] }], { error: true });
  await act(who, L, "fecha-futura", "src/app/actions.ts#saveHealthFromApp", [{ dias: [{ fecha: day(5), pasos: 100 }] }], { error: true });
  await act(who, L, "sin-datos", "src/app/actions.ts#saveHealthFromApp", [{ dias: [{ fecha: today }] }], { error: true });
  await act(who, L, "demasiado", "src/app/actions.ts#saveHealthFromApp", ["x".repeat(210_000)], { error: true });
  // la guía avanzada del atajo del iPhone (en Salud) sigue en español: ya apuntado; esa pestaña se mira en español
  await page(who, "es", "/perfil?tab=salud", { expect: ["Andrés"] });
  for (const p of ["/sueno", "/"]) await page(who, L, p);
  // avisos: cada móvil una vez y como mucho 5
  const sub = (n) => ({ endpoint: `https://push.example.test/${who}/${n}`, keys: { p256dh: "BCl" + n, auth: "a" + n } });
  await act(who, L, "push", "src/app/push-actions.ts#savePushSubscription", [sub(1), "Pixel 8"]);
  await act(who, L, "push-repetido", "src/app/push-actions.ts#savePushSubscription", [sub(1), "Pixel 8"]);
  check(who, "un-movil", readDb(who).push?.subs?.length === 1, `subs ${readDb(who).push?.subs?.length}`);
  for (let n = 2; n <= 7; n++) await act(who, L, "push-varios", "src/app/push-actions.ts#savePushSubscription", [sub(n)]);
  const subs = readDb(who).push?.subs ?? [];
  check(who, "cinco-moviles", subs.length === 5 && subs.at(-1).endpoint.endsWith("/7"), `subs ${subs.length}`);
  await act(who, L, "push-malo", "src/app/push-actions.ts#savePushSubscription", [{ endpoint: "http://inseguro.test/x", keys: { p256dh: "a", auth: "b" } }], { error: true });
}

// ---------- 23. Valores imposibles al registrar y un GPS que da saltos ----------
async function limites() {
  const who = `prueba-caso-limites-${R}`, L = pickOne(["es", "en"]);
  addUser(who, "Lina Límites");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Lina Límites", weeklyKm: 20 })]);
  const reg = (step, f, opts) => act(who, L, step, "src/app/actions.ts#saveActivity", [{}, form({ date: day(-1), time: "08:00", sport: "run", name: "Prueba", distanceKm: "5", duration: "28:00", feel: "bien", ...f })], opts);
  await reg("futura", { date: day(2) }, { error: true });
  await reg("sin-fecha", { date: "" }, { error: true });
  await reg("deporte-raro", { sport: "ajedrez" }, { error: true });
  await reg("demasiado-lejos", { distanceKm: "401" }, { error: true });
  await reg("ritmo-imposible", { distanceKm: "10", duration: "20:00" }, { error: true });
  await reg("sin-tiempo", { duration: "" , distanceKm: "5" }, { error: true });
  await reg("fc-rara", { avgHr: "300" }, { error: true });
  check(who, "nada-guardado", !readDb(who).activities.length, `${readDb(who).activities.length} entrenos`);
  // lo raro pero válido sí se guarda
  await reg("a-medianoche", { date: today, time: "23:59", distanceKm: "3", duration: "18:00", name: "Medianoche" });
  await reg("bici-larga", { sport: "ride", distanceKm: "250", duration: "9:30:00", name: "Ultra en bici" });
  await reg("coma-decimal", { distanceKm: "7,5", duration: "45:00", name: "Con coma" });
  let db = readDb(who);
  check(who, "validos", ["Medianoche", "Ultra en bici", "Con coma"].every((n) => db.activities.some((a) => a.name === n)), db.activities.map((a) => a.name).join(", "));
  check(who, "coma", db.activities.find((a) => a.name === "Con coma")?.distanceM === 7500, String(db.activities.find((a) => a.name === "Con coma")?.distanceM));
  // GPS: un salto de 50 km en un segundo no cuenta; uno solo o fechas futuras, no se guardan
  const t0g = Date.parse(`${today}T06:00:00`);
  const pts = Array.from({ length: 200 }, (_, k) => ({ t: t0g + k * 3000, lat: 40.4 + k * 4e-5, lon: -3.7, alt: 650, acc: 5 }));
  pts.splice(100, 0, { t: pts[99].t + 1000, lat: 40.85, lon: -3.7, alt: 650, acc: 5 });
  await act(who, L, "gps-salto", "src/app/actions.ts#saveRecordedRun", [{ sport: "run", name: "Con salto", startLocal: `${today}T06:00:00`, points: pts, rpe: 5 }]);
  const g = readDb(who).activities.find((a) => a.name === "Con salto");
  check(who, "salto-ignorado", g && g.distanceM > 700 && g.distanceM < 1200, `distancia ${g?.distanceM}`);
  await act(who, L, "gps-un-punto", "src/app/actions.ts#saveRecordedRun", [{ sport: "run", name: "Uno", startLocal: `${today}T06:00:00`, points: [pts[0]], rpe: 5 }], { error: true });
  await act(who, L, "gps-futuro", "src/app/actions.ts#saveRecordedRun", [{ sport: "run", name: "Futuro", startLocal: `${day(3)}T06:00:00`, points: pts, rpe: 5 }], { error: true });
  await act(who, L, "gps-basura", "src/app/actions.ts#saveRecordedRun", [{ sport: "run", name: "Basura", startLocal: `${today}T06:00:00`, points: "no", rpe: 5 }], { error: true });
  db = readDb(who);
  if (g) await page(who, L, `/actividad/${encodeURIComponent(g.id)}`);
  for (const p of ["/", "/estadisticas", "/perfil?tab=actividades"]) await page(who, L, p);
}

// ---------- 24. Plan terminado: la carrera ya pasó y abre la app días después ----------
async function terminado() {
  const who = `prueba-caso-terminado-${R}`, L = pickOne(["es", "en", "fr"]);
  addUser(who, "Teresa Terminado");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Teresa Terminado", level: "intermedio", weeklyKm: 30, longestRunKm: 14 })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "10K de otoño", date: day(40), distanceKm: "10", targetTime: "50:00" })]);
  // se adelanta el tiempo seis semanas (lunes sigue siendo lunes): la carrera fue hace dos días
  const db = readDb(who);
  const back = (iso) => ymd(new Date(Date.parse(`${iso.slice(0, 10)}T12:00:00`) - 42 * 864e5));
  if (db.plan && db.goal) {
    db.goal.date = back(db.goal.date);
    db.plan.goal.date = back(db.plan.goal.date);
    db.plan.createdAt = new Date(Date.now() - 42 * 864e5).toISOString();
    for (const o of db.plan.objectives ?? []) o.date = back(o.date);
    for (const w of db.plan.weeks) {
      w.start = back(w.start);
      for (const s of w.sessions) s.date = back(s.date);
    }
    writeDb(who, db);
  } else bad(who, "plan", "no-cumple", "sin plan");
  await act(who, L, "corrida", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-2), time: "09:00", sport: "run", name: "10K de otoño", distanceKm: "10", duration: "49:10", feel: "bien" })]);
  for (const p of ["/", "/plan", "/plan/actual", "/carreras", "/estadisticas", "/perfil"]) await page(who, L, p);
  await act(who, L, "perdidas", "src/app/actions.ts#checkMissedSessions", []);
  // otra carrera nueva: el plan viejo pasa a «anteriores» y se puede borrar
  await act(who, L, "nueva-carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "Media de invierno", date: day(90), distanceKm: "21.0975", targetTime: "" })]);
  const after = readDb(who);
  check(who, "plan-nuevo", after.goal?.name === "Media de invierno" && after.plan?.weeks.length > 0, after.goal?.name);
  for (const p of after.pastPlans ?? []) {
    await page(who, L, `/plan/anterior/${p.id}`);
    await act(who, L, "borrar-anterior", "src/app/actions.ts#deletePastPlan", [form({ id: p.id })]);
  }
  check(who, "anteriores-borrados", !(readDb(who).pastPlans ?? []).length, "");
  for (const p of ["/plan", "/plan/actual"]) await page(who, L, p);
}

// ---------- 25. Resumen del mes y del año (wrapped): historias, imagen para compartir y periodos que no tocan ----------
async function resumen() {
  const who = `prueba-caso-resumen-${R}`, L = pickOne(["es", "en", "ca", "pt", "fr"]);
  addUser(who, "Rebeca Resumen");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Rebeca Resumen", weeklyKm: 30, longestRunKm: 14, strengthPerWeek: 2 })]);
  await act(who, L, "demo", "src/app/actions.ts#loadDemo", []);
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const mes = `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}`;
  const lista = await page(who, L, "/resumen");
  check(who, "lista-con-el-mes", (lista ?? []).length > 5, "");
  await page(who, L, `/resumen/${mes}`);
  // el año: desde diciembre; antes, no existe todavía
  // «no encontrado»: con la página en streaming el código ya ha salido (200), así que se mira la señal de Next en la página
  const missing = async (path) => {
    const r = await fetch(BASE + path, { headers: { cookie: cookieFor(who, L) }, redirect: "manual" });
    steps++;
    return r.status === 404 || (await r.text()).includes("NEXT_HTTP_ERROR_FALLBACK;404");
  };
  if (now.getMonth() === 11) check(who, "anio-en-diciembre", !(await missing(`/resumen/${now.getFullYear()}`)), "");
  else check(who, "anio-aun-no", await missing(`/resumen/${now.getFullYear()}`), "");
  check(who, "mes-si-existe", !(await missing(`/resumen/${mes}`)), "");
  for (const path of [`/resumen/${now.getFullYear() + 1}-01`, "/resumen/hola", "/resumen/1999-05"]) check(who, `no-existe ${path}`, await missing(path), "");
  const img = await fetch(`${BASE}/api/resumen/${mes}?lang=${L}`, { headers: { cookie: cookieFor(who, L) } });
  steps++;
  check(who, "imagen", img.status === 200 && img.headers.get("content-type") === "image/png" && (await img.arrayBuffer()).byteLength > 10000, `estado ${img.status}`);
  const ajena = await fetch(`${BASE}/api/resumen/${mes}`);
  steps++;
  check(who, "imagen-sin-sesion", ajena.status === 401, `estado ${ajena.status}`);
}

// ---------- 26. La IA no responde (sin clave, sin cupo o caída): aviso claro en su idioma, nada guardado ni gastado ----------
async function sinIA() {
  const who = `prueba-caso-sinia-${R}`, L = pickOne(["es", "en", "ca", "pt", "fr"]);
  addUser(who, "Iria Sin IA");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Iria Sin IA", weeklyKm: 25, longestRunKm: 12, strengthPerWeek: 2 })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "10K", date: day(70), distanceKm: "10", targetTime: "" })]);
  const before = readDb(who);
  const msgs = [
    await act(who, L, "chat", "src/app/strength-actions.ts#sendStrengthChat", [{}, form({ message: "Hazme una rutina de pierna" })], { error: true }),
    await act(who, L, "rutinas-ia", "src/app/strength-actions.ts#generateStrengthRoutines", [{}, form({ material: "mancuernas y banco", ability: "intermedio" })], { error: true }),
    await act(who, L, "adaptar", "src/app/actions.ts#adaptPlanWithAI", [], { error: true }),
  ];
  for (const m of msgs) {
    check(who, "aviso-sin-tecnicismos", m && !/OPENROUTER|API_KEY|undefined|Error:/i.test(m), m);
    if (L !== "es") check(who, "aviso-en-su-idioma", m && !/configurada|disponible ahora|Vuelve a/.test(m), m);
  }
  const after = readDb(who);
  check(who, "sin-gastar-usos", JSON.stringify(after.aiUsage ?? {}) === JSON.stringify(before.aiUsage ?? {}), JSON.stringify(after.aiUsage));
  check(who, "plan-igual", JSON.stringify(after.plan?.weeks) === JSON.stringify(before.plan?.weeks), "el plan cambió sin IA");
  check(who, "chat-sin-basura", !(after.strengthChat ?? []).some((x) => x.role === "assistant"), JSON.stringify(after.strengthChat)?.slice(0, 120));
  for (const p of ["/entrenador", "/plan/actual", "/fuerza"]) await page(who, L, p);
}

// ---------- 27. Rutinas por dentro: nueva, ficha, editar, ejercicio, día del plan y duplicar ----------
async function rutinas() {
  const who = `prueba-caso-rutinas2-${R}`, L = pickOne(["es", "en", "fr"]);
  addUser(who, "Raúl Rutinas");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Raúl Rutinas", weeklyKm: 20, longestRunKm: 10, strengthPerWeek: 2, strengthStyle: "grupos", days: [0, 1, 2, 3, 4, 5, 6] })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "Media", date: day(jitter(100)), distanceKm: "21.0975", targetTime: "" })]);
  const ej = (id, n = 3, kg) => ({ exerciseId: id, sets: Array.from({ length: n }, () => ({ reps: 10, ...(kg ? { kg } : {}) })), restSec: 90 });
  await act(who, L, "rutina-pierna", "src/app/strength-actions.ts#saveRoutine", [{ name: "Pierna fuerte", exercises: [ej("Barbell_Squat", 4, 60), ej("Romanian_Deadlift", 3, 50)] }]);
  await act(who, L, "rutina-empuje", "src/app/strength-actions.ts#saveRoutine", [{ name: "Empuje", exercises: [ej("Pushups"), ej("Dumbbell_Bench_Press", 3, 16)] }]);
  let db = readDb(who);
  const pierna = db.routines?.find((r) => r.name === "Pierna fuerte");
  check(who, "rutinas", db.routines?.length === 2 && pierna, JSON.stringify(db.routines?.map((r) => r.name)));
  if (!pierna) return;
  await act(who, L, "dia-del-plan", "src/app/strength-actions.ts#setRoutinePlanSlot", [form({ id: pierna.id, slot: "pierna" })]);
  db = readDb(who);
  check(who, "slot", db.routines?.find((r) => r.id === pierna.id)?.planSlot === "pierna", "");
  // la rutina sale en el plan los días de pierna
  const legDays = db.plan?.weeks.flatMap((w) => w.sessions).filter((s) => s.type === "strength" && s.date >= today && s.routineId === pierna.id) ?? [];
  check(who, "en-el-plan", legDays.length > 0, "la rutina de pierna no sale en el plan");
  await act(who, L, "duplicar", "src/app/strength-actions.ts#duplicateRoutine", [form({ id: pierna.id })]);
  check(who, "duplicada", (readDb(who).routines ?? []).length === 3, "");
  for (const p of [`/fuerza/rutinas/${pierna.id}`, `/fuerza/rutinas/${pierna.id}/editar`, "/fuerza/rutinas/nueva", "/fuerza/ejercicios/Barbell_Squat", "/fuerza/ejercicios/nuevo", `/fuerza/entreno?rutina=${pierna.id}`])
    await page(who, L, p, { expect: p === `/fuerza/rutinas/${pierna.id}` ? ["Pierna fuerte"] : [] }); // en «editar» el nombre va dentro del campo
  // una que no existe: «No encontrado», no un error
  const r = await fetch(`${BASE}/fuerza/rutinas/no-existe`, { headers: { cookie: cookieFor(who, L) } });
  steps++;
  if (r.status >= 500) bad(who, "/fuerza/rutinas/no-existe", "estado", r.status);
  await act(who, L, "quitar-del-plan", "src/app/strength-actions.ts#setRoutinePlanSlot", [form({ id: pierna.id, slot: "no" })]);
  for (const p of ["/fuerza", "/plan/actual"]) await page(who, L, p);
}

// ---------- 28. Comparte sus entrenos: imagen de historia y sticker, de carrera y de fuerza; las de otros, no ----------
async function comparte() {
  const who = `prueba-caso-comparte-${R}`, otro = `prueba-caso-comparteotro-${R}`, L = pickOne(["es", "en", "pt"]);
  addUser(who, "Carla Comparte");
  addUser(otro, "Óscar Otro");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Carla Comparte", sex: "female" })]);
  await act(otro, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Óscar Otro" })]);
  const t0c = Date.parse(`${today}T07:00:00`);
  const pts = Array.from({ length: 300 }, (_, k) => ({ t: t0c + k * 3000, lat: 41.38 + k * 4e-5, lon: 2.17 + Math.sin(k / 30) * 2e-4, alt: 20 + (k % 50), acc: 5 }));
  await act(who, L, "gps", "src/app/actions.ts#saveRecordedRun", [{ sport: "run", name: "Por la playa", startLocal: `${today}T07:00:00`, points: pts, rpe: 6 }]);
  await act(who, L, "fuerza", "src/app/strength-actions.ts#finishWorkout", [{ name: "Tren superior", startLocal: `${day(-1)}T18:00:00`, durationSec: 2700, rpe: 7, workout: { exercises: [{ exerciseId: "Pushups", sets: [{ reps: 15, done: true }, { reps: 12, done: true }] }, { exerciseId: "Dumbbell_Bench_Press", sets: [{ kg: 14, reps: 10, done: true }] }] } }]);
  const acts = readDb(who).activities;
  for (const a of acts) {
    for (const q of ["", "?formato=sticker"]) {
      const res = await fetch(`${BASE}/api/compartir/${encodeURIComponent(a.id)}${q}`, { headers: { cookie: cookieFor(who, L) } });
      steps++;
      const ok = res.status === 200 && res.headers.get("content-type") === "image/png" && (await res.arrayBuffer()).byteLength > 5000;
      check(who, `imagen ${a.sport}${q}`, ok, `estado ${res.status}`);
    }
    const ajena = await fetch(`${BASE}/api/compartir/${encodeURIComponent(a.id)}`, { headers: { cookie: cookieFor(otro, L) } });
    steps++;
    check(otro, "imagen-ajena", ajena.status === 404, `estado ${ajena.status}`);
    await page(who, L, `/actividad/${encodeURIComponent(a.id)}`, { spanishOk: ["Por la playa", "Tren superior"] }); // nombres que pone ella
  }
  const sin = await fetch(`${BASE}/api/compartir/${encodeURIComponent(acts[0]?.id ?? "x")}`);
  steps++;
  check(who, "imagen-sin-sesion", sin.status === 401, `estado ${sin.status}`);
}

// ---------- 29. Hace lo que tocaba hoy: la sesión del plan queda «Hecho» en Inicio y en el plan ----------
async function hecho() {
  const who = `prueba-caso-hecho-${R}`, L = "es";
  addUser(who, "Hernán Hecho");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Hernán Hecho", level: "intermedio", weeklyKm: 30, longestRunKm: 14, days: [0, 1, 2, 3, 4, 5, 6], longRunDay: 6, strengthPerWeek: 0 })]);
  await act(who, L, "carrera", "src/app/actions.ts#saveGoal", [{}, form({ name: "15K", date: day(jitter(80)), distanceKm: "15", targetTime: "" })]);
  const s = readDb(who).plan?.weeks.flatMap((w) => w.sessions).find((x) => x.date === today && x.type !== "strength" && x.type !== "rest" && x.distanceKm > 0);
  if (!s) return; // hoy no toca correr (descanso o semana de carrera): nada que comprobar
  const pace = s.pace ? Math.round((s.pace.fast + s.pace.slow) / 2) : 360;
  const sec = Math.round(s.distanceKm * pace);
  await act(who, L, "registrar-lo-de-hoy", "src/app/actions.ts#saveActivity", [{}, form({ date: today, time: "07:30", sport: "run", name: "Lo de hoy", distanceKm: String(s.distanceKm), duration: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`, feel: "bien" })]);
  const home = await page(who, L, "/");
  check(who, "hecho-hoy", (home ?? []).some((l) => /Hecho hoy/i.test(l)), "Inicio no dice «Hecho hoy»");
  await page(who, L, "/plan/actual");
  // y si lo borra, vuelve a «Hoy toca»
  const a = readDb(who).activities.find((x) => x.name === "Lo de hoy");
  if (a) {
    await act(who, L, "borrar", "src/app/actions.ts#deleteActivity", [form({ id: a.id })]);
    const home2 = await page(who, L, "/");
    check(who, "vuelve-hoy-toca", (home2 ?? []).some((l) => /Hoy toca/i.test(l)) && !(home2 ?? []).some((l) => /Hecho hoy/i.test(l)), "");
  }
}

// ---------- 30. Fichas: carreras del calendario, entreno de fuerza y la ficha de un amigo ----------
async function fichas() {
  const who = `prueba-caso-fichas-${R}`, amiga = `prueba-caso-fichasamiga-${R}`, L = pickOne(["es", "ca", "fr"]);
  addUser(who, "Fede Fichas");
  addUser(amiga, "Ana Amiga");
  addUser(`prueba-caso-fichasnadie-${R}`, "Nadie");
  await act(who, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Fede Fichas" })]);
  await act(amiga, L, "perfil", "src/app/actions.ts#saveProfile", [{}, profileForm({ name: "Ana Amiga" })]);
  await act(amiga, L, "entreno-amiga", "src/app/actions.ts#saveActivity", [{}, form({ date: day(-1), time: "08:00", sport: "run", name: "Rodaje de Ana", distanceKm: "8", duration: "44:00", feel: "bien" })]);
  // amigos por código
  const code = JSON.parse(readFileSync(USERS, "utf8")).users.find((u) => u.id === amiga)?.friendCode;
  await act(who, L, "amigos", "src/app/auth-actions.ts#addFriend", [{}, form({ code })]);
  const ficha = await page(who, L, `/amigos/${amiga}`, { spanishOk: ["Rodaje de Ana"] }); // el nombre lo pone ella
  check(who, "ve-a-su-amiga", (ficha ?? []).some((l) => l.includes("Ana")), "");
  // la ficha de alguien que no es su amigo: no se ve nada suyo
  const extrano = await fetch(`${BASE}/amigos/${who}`, { headers: { cookie: cookieFor(`prueba-caso-fichasnadie-${R}`, L) } }).then((r) => r.text()).catch(() => "");
  steps++;
  check(who, "privado", !extrano.includes("Fede Fichas") || extrano.includes("NEXT_HTTP_ERROR_FALLBACK"), "un desconocido ve la ficha");
  // carreras del calendario: la lista y la primera ficha que salga
  const list = await fetch(`${BASE}/carreras`, { headers: { cookie: cookieFor(who, L) } }).then((r) => r.text());
  steps++;
  const href = list.match(/href="(\/carreras\/(?:cm\/)?[^"?#]+)"/)?.[1];
  await page(who, L, "/carreras");
  if (href) await page(who, L, href);
  await act(who, L, "dejar", "src/app/auth-actions.ts#unfriend", [form({ id: amiga })]);
  const despues = await fetch(`${BASE}/amigos/${amiga}`, { headers: { cookie: cookieFor(who, L) } }).then((r) => r.text());
  steps++;
  check(who, "ya-no-ve", !despues.includes("Rodaje de Ana"), "tras dejar de ser amigos sigue viendo sus entrenos");
}

// ---------- limpieza entre rondas (con el servidor parado de escribir: entre una ronda y otra) ----------
function limpiar() {
  for (const f of readdirSync("data")) if (["db_", "serie_", "foto_", "avatar_"].some((p) => f.startsWith(`${p}prueba-caso-`))) rmSync(`data/${f}`, { force: true });
  const doc = JSON.parse(readFileSync(USERS, "utf8"));
  // las cuentas con correo (las crea la app, con su propio id): por el dominio del correo
  const conCorreo = doc.users.filter((u) => u.email?.endsWith(TEST_MAIL)).map((u) => u.id);
  for (const id of conCorreo) for (const f of readdirSync("data")) if (f.includes(id)) rmSync(`data/${f}`, { force: true });
  doc.users = doc.users.filter((u) => !u.id.startsWith("prueba-caso-") && !conCorreo.includes(u.id)).map((u) => ({ ...u, friends: u.friends.filter((x) => !x.startsWith("prueba-caso-")), requests: u.requests?.filter((x) => !x.startsWith("prueba-caso-")) }));
  writeFileSync(USERS, JSON.stringify(doc));
}

const PERSONAS = { novata, lesionado, fuerza, temporada, ingles: () => otroIdioma("en"), frances: () => otroIdioma("fr"), catalan: () => otroIdioma("ca"), portugues: () => otroIdioma("pt"), amigos, importadora, salud, calendario, grupos, errores, cambia, memoria, seVa, rutinasChat, codigo, curioso, veterana, vacaciones, recien, compartido, correo, android, limites, terminado, resumen, sinIA, rutinas, comparte, hecho, fichas };
const tiemposDe = () =>
  Object.fromEntries(
    Object.entries(timings)
      .map(([p, t]) => [p, { veces: t.n, media: Math.round(t.total / t.n), peor: t.max }])
      .sort((x, y) => y[1].media - x[1].media),
  );
const MINUTES = Number(process.env.CASOS_MIN ?? 0);
// CASOS_SOLO=veterana,recien: solo esas personas (p. ej. para medir tiempos sin las demás a la vez)
const SOLO = (process.env.CASOS_SOLO ?? "").split(",").filter(Boolean);
const t0 = Date.now();
let personas = 0;
do {
  // todas a la vez: cada una crea su usuario antes de su primer await (la ronda empieza con users.json quieto)
  await Promise.all(
    Object.entries(PERSONAS)
      .filter(([name]) => !SOLO.length || SOLO.includes(name))
      .map(async ([name, fn]) => {
      try {
        await fn();
      } catch (e) {
        bad(`prueba-caso-${name}-${R}`, "script", "excepcion", e.stack?.split("\n").slice(0, 3).join(" | "));
      }
      personas++;
    }),
  );
  R++;
  if (R % 25 === 0) limpiar();
  if (R % 10 === 0 || !MINUTES) {
    const min = (Date.now() - t0) / 60000;
    console.log(`ronda ${R} · ${personas} personas · ${steps} comprobaciones · ${Object.values(counts).reduce((a, b) => a + b, 0)} problemas · ${min.toFixed(1)} min`);
    writeFileSync(OUT, JSON.stringify({ rondas: R, personas, pasos: steps, porTipo: counts, problemas: problems, tiempos: tiemposDe(), acciones: log.slice(-200) }, null, 2));
  }
} while (MINUTES && Date.now() - t0 < MINUTES * 60000);
limpiar();
writeFileSync(OUT, JSON.stringify({ rondas: R, personas, pasos: steps, porTipo: counts, problemas: problems, tiempos: tiemposDe(), acciones: log.slice(-200) }, null, 2));
console.log(`Hecho: ${R} rondas, ${personas} personas, ${steps} comprobaciones en ${Math.round((Date.now() - t0) / 1000)} s · ${Object.values(counts).reduce((a, b) => a + b, 0)} problemas`);
for (const [k, n] of Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`  ${n} × ${k}`);
console.log("Pantallas más lentas (media / peor):");
for (const [p, t] of Object.entries(tiemposDe()).slice(0, 10)) console.log(`  ${String(t.media).padStart(5)} / ${String(t.peor).padStart(5)} ms  ${p}`);
