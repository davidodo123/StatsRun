"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExerciseThumb } from "./ExerciseMedia";
import { CATEGORIES, EQUIPMENT, MUSCLES, canDo, type Equipment, type ExerciseSummary } from "@/lib/strength/labels";
import { translator, type Key, type Locale } from "@/lib/i18n";
import { withCustom } from "@/lib/strength/exerciseList";
import type { GymPlace } from "@/lib/types";

export interface BrowserFilters {
  q: string;
  muscle: string;
  cat: string; // "" | categoría | "propios"
  place: string; // "" = cualquier material | id de lugar
  eq: string; // "" | material concreto
}

const PAGE = 40;
// sin tildes ni mayúsculas: «sentadilla bulgara» encuentra «Sentadilla búlgara»
const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Lista de ejercicios con búsqueda y filtros (los filtros se guardan en la URL para volver atrás sin perderlos). */
export function ExerciseBrowser({ custom, places, initial, locale }: { custom: ExerciseSummary[]; places: GymPlace[]; initial: BrowserFilters; locale: Locale }) {
  const t = translator(locale);
  const [f, setF] = useState(initial);
  const [shown, setShown] = useState(PAGE);
  const exercises = useMemo(() => withCustom(custom), [custom]);
  // también por el nombre en inglés (el id del catálogo: «Dumbbell_Flyes», «Push-Ups_-_Close_Triceps_Position»)
  const index = useMemo(() => exercises.map((x) => ({ x, key: `${norm(x.name)} ${norm(x.id.replace(/[_-]+/g, " "))}` })), [exercises]);

  const set = (patch: Partial<BrowserFilters>) => {
    const next = { ...f, ...patch };
    setF(next);
    setShown(PAGE);
    const params = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
    if (!next.place) params.set("place", "todo");
    window.history.replaceState(null, "", `?${params}`);
  };

  const available = places.find((p) => p.id === f.place)?.equipment;
  const words = norm(f.q).split(/\s+/).filter(Boolean);
  const list = index
    .filter(
      ({ x, key }) =>
        words.every((w) => key.includes(w)) &&
        (!f.muscle || x.muscles.includes(f.muscle as ExerciseSummary["muscles"][number])) &&
        (!f.cat || (f.cat === "propios" ? x.custom : x.cat === f.cat)) &&
        (!available || canDo(x.eq, available)) &&
        (!f.eq || x.eq.includes(f.eq as Equipment)),
    )
    .map(({ x }) => x);

  return (
    <div className="space-y-3">
      <input className="input" type="search" placeholder={t("eb.buscar")} value={f.q} onChange={(e) => set({ q: e.target.value })} aria-label={t("eb.buscar")} />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <select className="input text-sm" value={f.muscle} onChange={(e) => set({ muscle: e.target.value })} aria-label={t("eb.musculo")}>
          <option value="">{t("eb.musculoTodos")}</option>
          {MUSCLES.map((m) => (
            <option key={m.id} value={m.id}>
              {t(`musculo.${m.id}` as Key)}
            </option>
          ))}
        </select>
        <select className="input text-sm" value={f.cat} onChange={(e) => set({ cat: e.target.value })} aria-label={t("eb.tipo")}>
          <option value="">{t("eb.tipoTodos")}</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {t(`categoria.${c.id}` as Key)}
            </option>
          ))}
          <option value="propios">{t("eb.mios")}</option>
        </select>
        <select className="input text-sm" value={f.place} onChange={(e) => set({ place: e.target.value })} aria-label={t("eb.lugar")}>
          <option value="">{t("eb.lugarCualquiera")}</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {t("eb.en", { lugar: p.name })}
            </option>
          ))}
        </select>
        <select className="input text-sm" value={f.eq} onChange={(e) => set({ eq: e.target.value })} aria-label={t("eb.material")}>
          <option value="">{t("eb.materialTodo")}</option>
          {EQUIPMENT.map((e) => (
            <option key={e.id} value={e.id}>
              {t(`equipo.${e.id}` as Key)}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-muted">
        {list.length === 1 ? t("eb.n1") : t("eb.n", { n: list.length })}
        {available && t("eb.puedesEn", { lugar: places.find((p) => p.id === f.place)?.name ?? "" })}
      </p>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {list.slice(0, shown).map((x) => (
          <li key={x.id}>
            <Link href={`/fuerza/ejercicios/${x.id}`} className="flex items-center gap-3 p-2.5 hover:bg-surface-2">
              <ExerciseThumb x={x} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {x.name}
                  {x.custom && <span className="ml-1.5 rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-ink">{t("eb.propio")}</span>}
                </span>
                <span className="block truncate text-xs text-muted">
                  {x.muscles.map((m) => t(`musculo.${m}` as Key)).join(", ")} · {x.eq.map((e) => t(`equipo.${e}` as Key)).join(", ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {!list.length && <li className="p-4 text-sm text-ink-2">{t("eb.ninguno")}</li>}
      </ul>
      {list.length > shown && (
        <button type="button" className="btn btn-ghost w-full" onClick={() => setShown((n) => n + PAGE)}>
          {t("eb.mostrarMas", { n: list.length - shown })}
        </button>
      )}
    </div>
  );
}
