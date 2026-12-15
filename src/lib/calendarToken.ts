import "server-only";
// Enlace privado del calendario suscrito: como la clave de Salud, se enseña una sola vez y solo se guarda su hash.
import { createHash, randomBytes } from "node:crypto";
import { calendarTokenKey, kvDel, kvGet, kvSet, readDbNow, updateDb } from "./db";
import type { Db } from "./types";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Crea una clave nueva para el usuario (el enlace anterior deja de funcionar) y la devuelve en claro. */
export async function createCalendarToken(uid: string): Promise<string> {
  const token = `cal_${randomBytes(24).toString("base64url")}`;
  const h = hash(token);
  let old: string | undefined;
  await updateDb((db) => {
    old = db.calendarTokenHash;
    db.calendarTokenHash = h;
  }, uid);
  await kvSet(calendarTokenKey(h), JSON.stringify(uid));
  if (old) await kvDel(calendarTokenKey(old));
  return token;
}

export async function revokeCalendarToken(uid: string): Promise<void> {
  let old: string | undefined;
  await updateDb((db) => {
    old = db.calendarTokenHash;
    delete db.calendarTokenHash;
  }, uid);
  if (old) await kvDel(calendarTokenKey(old));
}

/** Datos del dueño del enlace, o undefined si no existe, se ha cambiado o se ha anulado. */
export async function dbForCalendarToken(token: string): Promise<Db | undefined> {
  if (!/^cal_[\w-]{32}$/.test(token)) return undefined;
  const h = hash(token);
  const raw = await kvGet(calendarTokenKey(h));
  if (!raw) return undefined;
  const db = await readDbNow(JSON.parse(raw) as string);
  return db.calendarTokenHash === h ? db : undefined;
}
