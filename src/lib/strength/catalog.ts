// Catálogo de ejercicios: free-exercise-db traducida (scripts/build-exercises.mjs) + los creados por el usuario.
import catalog from "./catalog.json";
import type { CustomExercise, Db, GymPlace } from "../types";
import type { Equipment, Exercise, ExerciseSummary } from "./labels";

export const CATALOG = catalog as Exercise[];
const BY_ID = new Map(CATALOG.map((x) => [x.id, x]));

// la foto, la de un ejercicio parecido del catálogo si se eligió (con la etiqueta «Foto de un ejercicio parecido»)
const fromCustom = (c: CustomExercise): Exercise => {
  const like = c.imgId ? BY_ID.get(c.imgId) : undefined;
  return { ...c, level: "principiante", img: like?.img ?? 0, imgId: like?.img ? like.id : undefined, custom: true };
};

/** ¿Se puede usar la foto de este ejercicio del catálogo? */
export const photoSource = (id: string) => Boolean(BY_ID.get(id)?.img);

/** Catálogo + ejercicios propios, ordenados por nombre. */
export function allExercises(db: Pick<Db, "customExercises">): Exercise[] {
  const custom = (db.customExercises ?? []).map(fromCustom);
  return custom.length ? [...custom, ...CATALOG].sort((a, b) => a.name.localeCompare(b.name, "es")) : CATALOG;
}

/** Nombre del ejercicio en el idioma: en inglés, el original del catálogo (nameEn); en el resto, el español (fase 3: traducir los demás). */
export const exerciseName = (x: Pick<Exercise, "name" | "nameEn">, locale: string) => (locale === "en" && x.nameEn ? x.nameEn : x.name);

export function findExercise(db: Pick<Db, "customExercises">, id: string): Exercise | undefined {
  const custom = db.customExercises?.find((c) => c.id === id);
  return custom ? fromCustom(custom) : BY_ID.get(id);
}

/** Ejercicios propios en el formato de la lista del navegador (el catálogo ya va en el JS). */
export const customSummaries = (db: Pick<Db, "customExercises">) => (db.customExercises ?? []).map((c) => summarize(fromCustom(c)));

const summarize = ({ id, name, cat, eq, muscles, img, imgId, custom }: Exercise): ExerciseSummary => ({ id, name, cat, eq, muscles, img, ...(imgId ? { imgId } : {}), ...(custom ? { custom } : {}) });

/** Lugar activo (o el primero); sin lugares, undefined = sin filtrar por material. */
export function activePlace(db: Pick<Db, "places" | "activePlaceId">): GymPlace | undefined {
  return db.places?.find((p) => p.id === db.activePlaceId) ?? db.places?.[0];
}

/** Material disponible en algún lugar (para saber qué ejercicios puede hacer alguna vez). */
export function allEquipment(db: Pick<Db, "places">): Equipment[] {
  return [...new Set((db.places ?? []).flatMap((p) => p.equipment))];
}
