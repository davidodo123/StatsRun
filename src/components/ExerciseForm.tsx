"use client";

import { useActionState, useMemo, useState } from "react";
import { saveCustomExercise } from "@/app/strength-actions";
import type { FormState } from "@/app/actions";
import { CATEGORIES, EQUIPMENT, MUSCLES } from "@/lib/strength/labels";
import type { CustomExercise } from "@/lib/types";
import { keepForm } from "./keepForm";
import { ExerciseThumb } from "./ExerciseMedia";
import { withCustom } from "@/lib/strength/exerciseList";
import { translator, type Key, type Locale } from "@/lib/i18n";

/** Crear o editar un ejercicio propio. */
export function ExerciseForm({ exercise, locale }: { exercise?: CustomExercise; locale: Locale }) {
  const t = translator(locale);
  const [state, action, pending] = useActionState<FormState, FormData>(saveCustomExercise, {});
  const eq = new Set(exercise?.eq ?? ["corporal"]);
  return (
    <form onSubmit={keepForm(action)} className="space-y-4">
      {exercise && <input type="hidden" name="id" value={exercise.id} />}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="field">
          {t("wl.nombre")}
          <input className="input" name="name" defaultValue={exercise?.name} placeholder={t("ef.nombrePh")} maxLength={60} required />
        </label>
        <label className="field">
          {t("eb.tipo")}
          <select className="input" name="cat" defaultValue={exercise?.cat ?? "fuerza"}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {t(`categoria.${c.id}` as Key)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <MuscleChecks name="muscles" legend={t("ef.principales")} checked={exercise?.muscles} t={t} />
      <MuscleChecks name="secondary" legend={t("ef.secundarios")} checked={exercise?.secondary} t={t} />
      <fieldset>
        <legend className="mb-2 text-sm text-ink-2">{t("eb.material")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {EQUIPMENT.map((e) => (
            <label key={e.id} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs has-checked:border-accent has-checked:bg-surface-2">
              <input type="checkbox" name="eq" value={e.id} defaultChecked={eq.has(e.id)} className="sr-only" />
              {t(`equipo.${e.id}` as Key)}
            </label>
          ))}
        </div>
      </fieldset>
      <PhotoPicker initial={exercise?.imgId} t={t} />
      <label className="field">
        {t("ef.pasos")}
        <textarea className="input min-h-28" name="steps" defaultValue={exercise?.steps.join("\n")} maxLength={2000} />
      </label>
      <button className="btn" disabled={pending}>
        {pending ? t("wl.guardando") : exercise ? t("ef.guardarCambios") : t("ef.crear")}
      </button>
      {state.error && <p className="text-sm font-medium text-critical">✕ {state.error}</p>}
    </form>
  );
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Foto: la de un ejercicio parecido del catálogo (buscando en español o en inglés). */
function PhotoPicker({ initial, t }: { initial?: string; t: ReturnType<typeof translator> }) {
  const withPhoto = useMemo(() => withCustom([]).filter((x) => x.img), []);
  const [picked, setPicked] = useState(initial);
  const [q, setQ] = useState("");
  const words = norm(q).split(/\s+/).filter(Boolean);
  const found = words.length ? withPhoto.filter((x) => words.every((w) => `${norm(x.name)} ${norm(x.id.replace(/[_-]+/g, " "))}`.includes(w))).slice(0, 9) : [];
  const current = picked ? withPhoto.find((x) => x.id === picked) : undefined;
  return (
    <fieldset>
      <legend className="mb-1 text-sm text-ink-2">{t("ef.foto")}</legend>
      <p className="mb-2 text-xs text-muted">{t("ef.fotoSub")}</p>
      <input type="hidden" name="imgId" value={current?.id ?? ""} />
      {current && (
        <div className="mb-2 flex items-center gap-3 rounded-xl border border-accent bg-surface-2 p-2">
          <ExerciseThumb x={current} className="h-14 w-14" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{current.name}</span>
          <button type="button" className="px-2 text-xs text-ink-2 hover:text-critical" onClick={() => setPicked(undefined)}>
            {t("ef.fotoQuitar")}
          </button>
        </div>
      )}
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ef.fotoBuscar")} aria-label={t("ef.fotoBuscar")} />
      {words.length > 0 &&
        (found.length ? (
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {found.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => (setPicked(x.id), setQ(""))}
                  className={`w-full rounded-xl border p-1.5 text-left ${x.id === picked ? "border-accent" : "border-line hover:border-ink-2"}`}
                  aria-pressed={x.id === picked}
                >
                  <ExerciseThumb x={x} className="aspect-square h-auto w-full" />
                  <span className="mt-1 line-clamp-2 block text-[11px] leading-tight text-ink-2">{x.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-muted">{t("ef.fotoNada")}</p>
        ))}
    </fieldset>
  );
}

function MuscleChecks({ name, legend, checked = [], t }: { name: string; legend: string; checked?: string[]; t: ReturnType<typeof translator> }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-ink-2">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {MUSCLES.map((m) => (
          <label key={m.id} className="rounded-full border border-line px-3 py-1 text-xs has-checked:border-accent has-checked:bg-accent has-checked:text-accent-ink">
            <input type="checkbox" name={name} value={m.id} defaultChecked={checked.includes(m.id)} className="sr-only" />
            {t(`musculo.${m.id}` as Key)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
