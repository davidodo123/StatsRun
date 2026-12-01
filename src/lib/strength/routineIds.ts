import type { Db } from "../types";

/**
 * Las rutinas de la IA llevaban el id «r_ia_<tipo>_<bloque>»: dos del mismo tipo y bloque salían repetidas y al
 * elegir una se escogía la otra. Las repetidas pasan a «<id>_2», «<id>_3»… (siempre igual, al leer y al guardar).
 */
export function uniqueRoutineIds(db: Pick<Db, "routines">): void {
  const seen = new Set<string>();
  for (const r of db.routines ?? []) {
    let id = r.id || "r";
    for (let n = 2; seen.has(id); n++) id = `${r.id || "r"}_${n}`;
    r.id = id;
    seen.add(id);
  }
}
