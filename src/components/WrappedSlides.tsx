// Las historias del «Wrapped» (resumen del mes o del año): se pintan en el servidor con los datos y el idioma,
// y WrappedStories solo pasa de una a otra.
import type { ReactNode } from "react";
import type { Wrapped } from "@/lib/engine/wrapped";
import { fmtDuration, fmtPace } from "@/lib/format";
import { dayMonth, intlLocale, translator, type Key, type Locale, type T } from "@/lib/i18n";
import { logroTitle } from "@/lib/i18n/achievementText";
import type { Sex } from "@/lib/types";
import { Icon, type IconName } from "./icons";
import { MuscleMap } from "./MuscleMap";
import { periodTitle } from "@/lib/i18n/wrappedText";

const CAR_KG = 1500;

const monthName = (m: number, locale: Locale) => new Date(Date.UTC(2026, m, 15)).toLocaleDateString(intlLocale(locale), { month: "long", timeZone: "UTC" });
const weekdayName = (d: number, locale: Locale) => new Date(Date.UTC(2026, 10, 2 + d)).toLocaleDateString(intlLocale(locale), { weekday: "long", timeZone: "UTC" }); // 2 nov 2026 = lunes

function Slide({ eyebrow, children, lime }: { eyebrow: string; children: ReactNode; lime?: boolean }) {
  return (
    <div className={`flex h-full flex-col justify-center px-6 pb-16 pt-20 ${lime ? "bg-accent text-black" : "bg-bg text-ink"}`}>
      <p className={`text-sm font-bold tracking-[0.2em] uppercase ${lime ? "text-black/70" : "text-accent"}`}>{eyebrow}</p>
      <div className="mt-3 min-w-0">{children}</div>
    </div>
  );
}

const Big = ({ children, lime }: { children: ReactNode; lime?: boolean }) => (
  <p className={`font-display text-[min(150px,36vw)] leading-[0.85] tabular [overflow-wrap:anywhere] ${lime ? "text-black" : "text-accent"}`}>{children}</p>
);

function Line({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <Icon name={icon} className="h-5 w-5 shrink-0 text-accent" />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

function compare(now: number, before: number, w: Wrapped, t: T): string | undefined {
  if (!before) return;
  const antes = w.period.kind === "year" ? t("wr.antesAnio") : t("wr.antesMes");
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return t("wr.igual", { antes });
  return pct > 0 ? t("wr.mas", { pct, antes }) : t("wr.menos", { pct: -pct, antes });
}

export interface SlideExtras {
  name?: string;
  sex?: Sex;
  bodyKg?: number;
  partnerName?: string;
}

/** Las historias del periodo, solo las que tienen algo que contar. La última es el resumen (con el botón de compartir aparte). */
export interface WrappedSlide {
  node: ReactNode;
  lime?: boolean;
}

export function wrappedSlides(w: Wrapped, x: SlideExtras, locale: Locale): WrappedSlide[] {
  const t = translator(locale);
  const nf = (n: number, d = 0) => n.toLocaleString(intlLocale(locale), { maximumFractionDigits: d });
  const out: ReactNode[] = [];

  // 1. portada
  out.push(
    <Slide key="intro" eyebrow={w.complete ? "Zancavolt" : t("wr.hastaHoy")} lime>
      <h2 className="pt-2 font-display text-[min(120px,28vw)] leading-none uppercase [overflow-wrap:anywhere]">{periodTitle(w, locale)}</h2>
      {x.name && <p className="mt-5 text-xl font-semibold">{t("wr.hola", { nombre: x.name.split(" ")[0] })}</p>}
      <p className="mt-2 text-lg text-black/70">
        {w.count === 1 ? t("wr.act1") : t("wr.act", { n: nf(w.count) })} · {w.activeDays === 1 ? t("wr.dias1") : t("wr.dias", { n: w.activeDays })}
      </p>
      <p className="mt-10 text-sm font-semibold text-black/60">{t("wr.toca")} →</p>
    </Slide>,
  );

  // 2. running: los km
  const r = w.run;
  if (r) {
    const vs = compare(r.km, r.prevKm, w, t);
    const marathons = r.km / 42.195;
    const best = r.byMonth ? r.byMonth.reduce((b, km, i) => (km > r.byMonth![b] ? i : b), 0) : undefined;
    out.push(
      <Slide key="run" eyebrow={t("wr.run.eyebrow")}>
        <Big>{nf(r.km, r.km < 100 ? 1 : 0)}</Big>
        <p className="font-display text-4xl uppercase">{t("wr.run.km")}</p>
        {vs && <p className="mt-3 text-lg font-semibold">{vs}</p>}
        <ul className="mt-6 space-y-2 text-ink-2">
          <Line icon="timer">{t("wr.run.horas", { h: nf(r.sec / 3600, 1) })}</Line>
          <Line icon="shoe">{r.count === 1 ? t("wr.run.salida1") : t("wr.run.salidas", { n: r.count })}</Line>
          {r.elev > 0 && <Line icon="mountain">{t("wr.run.desnivel", { m: nf(r.elev) })}</Line>}
          <Line icon="sparkle">{marathons >= 1 ? t("wr.run.maratones", { n: nf(marathons, 1) }) : t("wr.run.pista", { n: nf(r.km / 0.4) })}</Line>
        </ul>
        {r.byMonth && best !== undefined && (
          <div className="mt-6">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.run.porMes")}</p>
            <div className="mt-2 flex h-20 items-end gap-1" aria-hidden>
              {r.byMonth.map((km, i) => (
                <span key={i} className={`min-w-0 flex-1 rounded-t ${i === best ? "bg-accent" : "bg-surface-2"}`} style={{ height: `${Math.max(4, (km / Math.max(1, r.byMonth![best])) * 100)}%` }} />
              ))}
            </div>
            <p className="mt-2 text-sm text-ink-2">{t("wr.run.mejorMes", { mes: monthName(best, locale), km: nf(r.byMonth[best], 1) })}</p>
          </div>
        )}
      </Slide>,
    );

    // 3. running: la más larga y la más rápida
    out.push(
      <Slide key="dest" eyebrow={t("wr.dest.eyebrow")}>
        <div className="space-y-7">
          <div>
            <p className="text-sm text-muted">{t("wr.dest.larga")}</p>
            <p className="font-display text-7xl leading-none text-accent">{nf(r.longest.km, 1)} km</p>
            <p className="mt-1 truncate text-ink-2">
              {r.longest.name} · {dayMonth(r.longest.date, locale)}
            </p>
          </div>
          {r.fastest && (
            <div>
              <p className="text-sm text-muted">{t("wr.dest.rapida")}</p>
              <p className="font-display text-7xl leading-none text-accent">
                {fmtPace(r.fastest.paceSec)}
                <span className="ml-1 text-3xl text-ink">/km</span>
              </p>
              <p className="mt-1 truncate text-ink-2">
                {r.fastest.name} · {nf(r.fastest.km, 1)} km · {dayMonth(r.fastest.date, locale)}
              </p>
            </div>
          )}
          {r.avgPaceSec > 0 && (
            <div>
              <p className="text-sm text-muted">{t("wr.dest.media")}</p>
              <p className="font-display text-5xl leading-none">
                {fmtPace(r.avgPaceSec)}
                <span className="ml-1 text-2xl">/km</span>
              </p>
            </div>
          )}
        </div>
      </Slide>,
    );
  }

  // 4. récords y logros
  const nRecords = w.records.length + (w.strength?.records.length ?? 0);
  if (nRecords || w.achievements.length || (w.vdot && w.vdot.end > w.vdot.start)) {
    out.push(
      <Slide key="rec" eyebrow={t("wr.rec.eyebrow")}>
        <h2 className="font-display text-5xl leading-none uppercase">{nRecords === 0 ? t("wr.rec.sin") : nRecords === 1 ? t("wr.rec.titulo1") : t("wr.rec.titulo", { n: nRecords })}</h2>
        {w.records.length > 0 && (
          <ul className="mt-5 space-y-2">
            {w.records.slice(0, 6).map((rec) => (
              <li key={rec.distance} className="flex items-center gap-3 rounded-xl bg-surface p-3">
                <Icon name="medal" className="h-6 w-6 shrink-0 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(`ra.d${rec.distance}` as Key)}</span>
                  <span className="block truncate text-xs text-muted">{rec.first ? t("wr.rec.primera") : t("wr.rec.antes", { t: fmtDuration(rec.prevSec!) })}</span>
                </span>
                <span className="font-display text-3xl text-accent tabular">{fmtDuration(rec.sec)}</span>
              </li>
            ))}
          </ul>
        )}
        {w.strength && w.strength.records.length > 0 && (
          <>
            <p className="mt-5 text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.rec.fuerza")}</p>
            <ul className="mt-2 space-y-1 text-ink-2">
              {w.strength.records.slice(0, 4).map((rec) => (
                <Line key={rec.exerciseId} icon="trophy">
                  <span className="font-semibold text-ink">{rec.name}</span> · {rec.kind === "peso" ? `${nf(rec.prev, 1)} → ${nf(rec.value, 1)} kg` : t("wr.rec.reps", { n: rec.value })}
                </Line>
              ))}
            </ul>
          </>
        )}
        {w.achievements.length > 0 && (
          <>
            <p className="mt-5 text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.rec.logros")}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {w.achievements.slice(0, 8).map((a) => (
                <li key={a.id} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-sm">
                  <Icon name={a.icon} className="h-4 w-4 text-accent" />
                  {logroTitle(a, t)}
                </li>
              ))}
            </ul>
          </>
        )}
        {w.vdot && w.vdot.end > w.vdot.start && <p className="mt-5 text-ink-2">{t("wr.rec.vdot", { a: nf(w.vdot.start, 1), b: nf(w.vdot.end, 1) })}</p>}
      </Slide>,
    );
  }

  // 5. fuerza
  const s = w.strength;
  if (s) {
    const vs = compare(s.count, s.prevCount, w, t);
    const cars = s.volumeKg / CAR_KG;
    out.push(
      <Slide key="fuerza" eyebrow={t("wr.f.eyebrow")}>
        <Big>{s.count}</Big>
        <p className="font-display text-4xl uppercase">{t("wr.f.entrenos")}</p>
        {vs && <p className="mt-3 text-lg font-semibold">{vs}</p>}
        <ul className="mt-6 space-y-2 text-ink-2">
          <Line icon="dumbbell">{t("wr.f.series", { n: nf(s.sets) })}</Line>
          {s.minutes > 0 && <Line icon="timer">{t("wr.f.minutos", { h: nf(s.minutes / 60, 1) })}</Line>}
        </ul>
        {s.volumeKg > 0 && (
          <div className="mt-6">
            <p className="font-display text-6xl leading-none text-accent tabular">{nf(s.volumeKg)}</p>
            <p className="text-sm font-semibold tracking-wider uppercase">{t("wr.f.kilos")}</p>
            <p className="mt-1 text-ink-2">{cars >= 1.5 ? t("wr.f.coches", { n: nf(cars) }) : cars >= 0.7 ? t("wr.f.coche1") : x.bodyKg ? t("wr.f.veces", { n: nf(s.volumeKg / x.bodyKg) }) : null}</p>
          </div>
        )}
        {s.topExercise && (
          <div className="mt-6 rounded-xl bg-surface p-3">
            <p className="text-xs text-muted">{t("wr.f.favorito")}</p>
            <p className="truncate text-lg font-semibold">{s.topExercise.name}</p>
            <p className="text-sm text-ink-2">{t("wr.f.series", { n: s.topExercise.sets })}</p>
          </div>
        )}
      </Slide>,
    );

    // 6. músculos
    const top = (Object.entries(s.muscles) as [string, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (top.length) {
      const full = Math.max(10, top[0][1]);
      out.push(
        <Slide key="musculos" eyebrow={t("wr.m.eyebrow")}>
          <h2 className="font-display text-5xl leading-none uppercase">{t("wr.m.titulo")}</h2>
          <div className="mx-auto mt-4 max-w-xs">
            <MuscleMap sets={s.muscles} full={full} locale={locale} sex={x.sex} />
          </div>
          <ol className="mt-4 space-y-1">
            {top.map(([m, n], i) => (
              <li key={m} className="flex items-baseline gap-3">
                <span className="w-6 shrink-0 font-display text-2xl text-accent">{i + 1}</span>
                <span className="flex-1 font-semibold">{t(`musculo.${m}` as Key)}</span>
                <span className="text-sm text-ink-2">{t("wr.m.series", { n: nf(n, 1) })}</span>
              </li>
            ))}
          </ol>
        </Slide>,
      );
    }
  }

  // 7. otros deportes
  if (w.other.length) {
    const icons: Record<string, IconName> = { ride: "bike", swim: "swim", walk: "walk", other: "bolt" };
    out.push(
      <Slide key="otros" eyebrow={t("wr.o.eyebrow")}>
        <h2 className="font-display text-5xl leading-none uppercase">{t("wr.o.titulo")}</h2>
        <ul className="mt-6 space-y-4">
          {w.other.map((o) => (
            <li key={o.sport} className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface">
                <Icon name={icons[o.sport]} className="h-6 w-6 text-accent" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t(`sport.${o.sport}` as Key)}</span>
                <span className="block text-sm text-ink-2">
                  {o.count} × · {fmtDuration(o.sec)}
                </span>
              </span>
              {o.km > 0 && <span className="font-display text-3xl text-accent">{nf(o.km, o.km < 100 ? 1 : 0)} km</span>}
            </li>
          ))}
        </ul>
      </Slide>,
    );
  }

  // 8. tus datos
  out.push(
    <Slide key="datos" eyebrow={t("wr.d.eyebrow")}>
      <Big>{w.activeDays}</Big>
      <p className="font-display text-4xl uppercase">{t("wr.d.dias")}</p>
      <ul className="mt-6 space-y-3 text-ink-2">
        <Line icon="flame">{w.longestStreak === 1 ? t("wr.d.racha1") : t("wr.d.racha", { n: w.longestStreak })}</Line>
        {w.favWeekday !== undefined && <Line icon="calendar">{t("wr.d.dia", { dia: weekdayName(w.favWeekday, locale) })}</Line>}
        {w.favSlot && <Line icon="sunrise">{t("wr.d.cuando", { franja: t(`wr.slot.${w.favSlot}` as Key) })}</Line>}
        {w.steps && <Line icon="walk">{t("wr.d.pasos", { n: nf(w.steps.total), media: nf(w.steps.avg) })}</Line>}
        {w.sleepAvg !== undefined && <Line icon="star">{t("wr.d.sueno", { h: nf(w.sleepAvg, 1) })}</Line>}
        {w.partner && x.partnerName && <Line icon="users">{t("wr.d.con", { nombre: x.partnerName, n: w.partner.count })}</Line>}
      </ul>
    </Slide>,
  );

  // 9. tipo de atleta
  if (w.type)
    out.push(
      <Slide key="tipo" eyebrow={t("wr.t.eyebrow")} lime>
        <h2 className="pt-3 font-display text-[min(110px,26vw)] leading-none uppercase [overflow-wrap:anywhere]">{t(`wr.t.${w.type}` as Key)}</h2>
        <p className="mt-5 text-xl font-semibold">{t(`wr.t.${w.type}.d` as Key)}</p>
      </Slide>,
    );

  // 10. resumen
  out.push(
    <Slide key="fin" eyebrow={t("wr.fin.eyebrow")}>
      <h2 className="font-display text-6xl leading-none uppercase [overflow-wrap:anywhere]">{periodTitle(w, locale)}</h2>
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
        {[
          [nf(w.count), t("wr.fin.actividades")],
          [nf(w.totalSec / 3600, 0), t("wr.fin.horas")],
          ...(r ? [[nf(r.km, r.km < 100 ? 1 : 0), t("wr.fin.km")]] : []),
          ...(s ? [[nf(s.count), t("wr.fin.fuerza")]] : []),
          ...(nRecords ? [[nf(nRecords), t("wr.fin.records")]] : []),
          [String(w.activeDays), t("wr.d.dias")],
        ].map(([v, label]) => (
          <div key={label}>
            <dd className="font-display text-5xl leading-none text-accent tabular">{v}</dd>
            <dt className="mt-1 text-sm text-ink-2">{label}</dt>
          </div>
        ))}
      </dl>
      {w.type && (
        <p className="mt-6 inline-block rounded-full bg-accent px-3 py-1 text-sm font-bold text-black uppercase">{t(`wr.t.${w.type}` as Key)}</p>
      )}
    </Slide>,
  );
  // las lima: la portada y el tipo de atleta
  return out.map((node) => ({ node, lime: ["intro", "tipo"].includes(String((node as { key?: unknown }).key)) }));
}
