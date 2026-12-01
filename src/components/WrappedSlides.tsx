// Las historias del «Wrapped» (resumen del mes o del año): se pintan en el servidor con los datos y el idioma,
// y WrappedStories solo pasa de una a otra. Más gráficos que texto: calendario, barras, reloj y el muñeco.
import type { ReactNode } from "react";
import type { DayKind, Wrapped } from "@/lib/engine/wrapped";
import { addDays } from "@/lib/dates";
import { fmtDuration, fmtPace } from "@/lib/format";
import { dayMonth, intlLocale, translator, type Key, type Locale, type T } from "@/lib/i18n";
import { logroTitle } from "@/lib/i18n/achievementText";
import type { Muscle } from "@/lib/strength/labels";
import type { Sex } from "@/lib/types";
import { Icon, type IconName } from "./icons";
import { MuscleTop } from "./MuscleMap";
import { periodTitle } from "@/lib/i18n/wrappedText";

const CAR_KG = 1500;

const monthName = (m: number, locale: Locale) => new Date(Date.UTC(2026, m, 15)).toLocaleDateString(intlLocale(locale), { month: "long", timeZone: "UTC" });
const monthInitial = (m: number, locale: Locale) => new Date(Date.UTC(2026, m, 15)).toLocaleDateString(intlLocale(locale), { month: "narrow", timeZone: "UTC" });
// 2 nov 2026 = lunes
const weekdayName = (d: number, locale: Locale) => new Date(Date.UTC(2026, 10, 2 + d)).toLocaleDateString(intlLocale(locale), { weekday: "long", timeZone: "UTC" });
const weekdayInitial = (d: number, locale: Locale) => new Date(Date.UTC(2026, 10, 2 + d)).toLocaleDateString(intlLocale(locale), { weekday: "narrow", timeZone: "UTC" });
const mondayIndex = (date: string) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;

/** Tamaño de letra para que la palabra más larga quepa entera en el ancho del móvil (antes se partía: «NOVIEMB-RE»). */
const fitWord = (text: string, maxPx: number) => {
  const longest = Math.max(...text.split(/\s+/).map((w) => w.length), 1);
  return { fontSize: `min(${maxPx}px, ${(84 / (0.56 * longest)).toFixed(1)}vw)` };
};

function Slide({ eyebrow, children, lime }: { eyebrow: string; children: ReactNode; lime?: boolean }) {
  return (
    <div className={`flex h-full flex-col justify-center px-6 pb-16 pt-20 ${lime ? "bg-accent text-black" : "bg-bg text-ink"}`}>
      <p className={`text-sm font-bold tracking-[0.2em] uppercase ${lime ? "text-black/70" : "text-accent"}`}>{eyebrow}</p>
      <div className="mt-3 min-w-0">{children}</div>
    </div>
  );
}

/** El número grande con su unidad debajo, separados (antes se montaban). */
function Hero({ value, unit, lime, size = "text-[min(130px,32vw)]" }: { value: string; unit: string; lime?: boolean; size?: string }) {
  return (
    <div>
      <p className={`font-display leading-none tabular [overflow-wrap:anywhere] ${size} ${lime ? "text-black" : "text-accent"}`}>{value}</p>
      <p className="mt-2 font-display text-3xl leading-tight uppercase">{unit}</p>
    </div>
  );
}

/** Comparación con el periodo anterior, en una etiqueta. */
function Versus({ now, before, w, t }: { now: number; before: number; w: Wrapped; t: T }) {
  if (!before) return null;
  const antes = w.period.kind === "year" ? t("wr.antesAnio") : t("wr.antesMes");
  const pct = Math.round(((now - before) / before) * 100);
  const text = pct === 0 ? t("wr.igual", { antes }) : pct > 0 ? t("wr.mas", { pct, antes }) : t("wr.menos", { pct: -pct, antes });
  return <p className={`mt-4 inline-block rounded-full px-3 py-1 text-sm font-bold ${pct > 0 ? "bg-accent text-black" : "bg-surface-2 text-ink"}`}>{text}</p>;
}

/** Fila de 2-3 datos con su icono. */
function Tiles({ items }: { items: { icon: IconName; value: string; label: string }[] }) {
  return (
    <dl className={`mt-6 grid gap-2 ${items.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {items.map((x) => (
        <div key={x.label} className="min-w-0 rounded-2xl bg-surface p-3">
          <Icon name={x.icon} className="h-5 w-5 text-accent" />
          <dd className="mt-2 font-display text-3xl leading-none tabular [overflow-wrap:anywhere]">{x.value}</dd>
          <dt className="mt-1 text-xs leading-tight text-muted">{x.label}</dt>
        </div>
      ))}
    </dl>
  );
}

/** Barras (km de cada día o de cada mes), con la mejor en lima. */
function Bars({ values, labels, title }: { values: number[]; labels: (i: number) => string | undefined; title: string }) {
  const max = Math.max(...values, 0.1);
  const best = values.indexOf(Math.max(...values));
  return (
    <div className="mt-6">
      <p className="text-xs font-semibold tracking-wider text-muted uppercase">{title}</p>
      <div className="mt-2 flex h-28 items-end gap-[2px]" aria-hidden>
        {values.map((v, i) => (
          <span key={i} className={`min-w-0 flex-1 rounded-t-sm ${i === best ? "bg-accent" : v ? "bg-ink/35" : "bg-surface-2"}`} style={{ height: `${v ? Math.max(6, (v / max) * 100) : 3}%` }} />
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-muted" aria-hidden>
        {values.map((_, i) => (
          <span key={i} className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap">
            {labels(i) ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

const DAY_COLOR: Record<DayKind, string> = { run: "bg-accent", strength: "bg-ink", both: "bg-accent ring-2 ring-inset ring-ink", other: "bg-ink/40" };

/** Calendario del periodo: el mes, con sus días; el año, una casilla por día (columnas = semanas). */
function Calendar({ w, locale, mono }: { w: Wrapped; locale: Locale; mono?: boolean }) {
  const color = (d: string) => {
    const k = w.days[d];
    if (!k) return mono ? "bg-black/15" : "bg-surface-2";
    return mono ? "bg-black" : DAY_COLOR[k];
  };
  const end = w.period.kind === "year" ? `${w.period.year}-12-31` : addDays(w.period.month === 12 ? `${w.period.year + 1}-01-01` : `${w.period.year}-${String(w.period.month + 1).padStart(2, "0")}-01`, -1);
  const days: string[] = [];
  for (let d = w.from; d <= end; d = addDays(d, 1)) days.push(d);
  const lead = mondayIndex(w.from);
  if (w.period.kind === "month")
    return (
      <div className="grid max-w-[16rem] grid-cols-7 gap-1" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={`h${i}`} className={`text-center text-[11px] font-semibold uppercase ${mono ? "text-black/60" : "text-muted"}`}>
            {weekdayInitial(i, locale)}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`v${i}`} />
        ))}
        {days.map((d) => (
          <span key={d} className={`aspect-square rounded ${color(d)}`} />
        ))}
      </div>
    );
  // el año: 7 filas (lunes a domingo) y una columna por semana
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-[2px]" style={{ gridTemplateColumns: `repeat(${Math.ceil((lead + days.length) / 7)}, minmax(0, 1fr))` }} aria-hidden>
      {Array.from({ length: lead }, (_, i) => (
        <span key={`v${i}`} />
      ))}
      {days.map((d) => (
        <span key={d} className={`aspect-square rounded-[2px] ${color(d)}`} />
      ))}
    </div>
  );
}

function Legend({ w, t }: { w: Wrapped; t: T }) {
  const kinds = new Set(Object.values(w.days));
  const items: [DayKind, string][] = [
    ["run", t("sport.run")],
    ["strength", t("sport.strength")],
    ["both", t("wr.d.ambos")],
    ["other", t("sport.other")],
  ];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
      {items
        .filter(([k]) => kinds.has(k))
        .map(([k, label]) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded-sm ${DAY_COLOR[k]}`} />
            {label}
          </li>
        ))}
    </ul>
  );
}

/** Actividades de cada día de la semana; el favorito en lima. */
function WeekBars({ w, locale, t }: { w: Wrapped; locale: Locale; t: T }) {
  const max = Math.max(...w.byWeekday, 1);
  return (
    <div className="min-w-0 flex-1">
      <p className="text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.d.semana")}</p>
      <div className="mt-2 flex h-24 items-end gap-1" aria-hidden>
        {w.byWeekday.map((n, i) => (
          <span key={i} className={`min-w-0 flex-1 rounded-t-sm ${i === w.favWeekday ? "bg-accent" : "bg-ink/30"}`} style={{ height: `${n ? Math.max(6, (n / max) * 100) : 3}%` }} />
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-center text-[11px] text-muted uppercase" aria-hidden>
        {w.byWeekday.map((_, i) => (
          <span key={i} className={`min-w-0 flex-1 ${i === w.favWeekday ? "font-bold text-accent" : ""}`}>
            {weekdayInitial(i, locale)}
          </span>
        ))}
      </div>
      {w.favWeekday !== undefined && <p className="mt-2 text-sm text-ink-2">{t("wr.d.dia", { dia: weekdayName(w.favWeekday, locale) })}</p>}
    </div>
  );
}

const SLOT_HOURS: Record<string, [number, number]> = { madrugada: [0, 6], manana: [7, 11], mediodia: [12, 14], tarde: [15, 19], noche: [20, 23] };

/** Reloj de 24 h: una barra por hora según las actividades que empezaron a esa hora; la franja favorita en lima. */
function HourRing({ w, t }: { w: Wrapped; t: T }) {
  const max = Math.max(...w.byHour, 1);
  const [a, b] = w.favSlot ? SLOT_HOURS[w.favSlot] : [-1, -1];
  const R = 34;
  return (
    <div className="w-36 shrink-0">
      <p className="text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.d.reloj")}</p>
      <svg viewBox="0 0 160 160" className="mt-1 h-36 w-36" aria-hidden>
        <circle cx="80" cy="80" r={R - 4} fill="none" stroke="var(--surface-2)" strokeWidth="1" />
        {w.byHour.map((n, h) => {
          const ang = ((h + 0.5) / 24) * Math.PI * 2 - Math.PI / 2;
          const len = n ? 8 + (n / max) * 34 : 3;
          const [c, s] = [Math.cos(ang), Math.sin(ang)];
          return (
            <line
              key={h}
              x1={80 + c * R}
              y1={80 + s * R}
              x2={80 + c * (R + len)}
              y2={80 + s * (R + len)}
              stroke={h >= a && h <= b && n ? "var(--accent)" : n ? "var(--text-2)" : "var(--surface-2)"}
              strokeWidth="6"
              strokeLinecap="round"
            />
          );
        })}
        {[0, 6, 12, 18].map((h) => {
          const ang = (h / 24) * Math.PI * 2 - Math.PI / 2;
          return (
            <text key={h} x={80 + Math.cos(ang) * 20} y={80 + Math.sin(ang) * 20 + 4} textAnchor="middle" fontSize="11" fill="var(--muted)">
              {h}
            </text>
          );
        })}
      </svg>
      {w.favSlot && <p className="text-sm text-ink-2">{t("wr.d.cuando", { franja: t(`wr.slot.${w.favSlot}` as Key) })}</p>}
    </div>
  );
}

/** «Como 3,6 maratones»: una bandera por maratón (la última, a medias). */
function IconCount({ n, icon, max = 10 }: { n: number; icon: IconName; max?: number }) {
  const whole = Math.min(max, Math.floor(n));
  const part = whole < max ? n - Math.floor(n) : 0;
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-hidden>
      {Array.from({ length: whole }, (_, i) => (
        <Icon key={i} name={icon} className="h-7 w-7 text-accent" />
      ))}
      {part >= 0.1 && <Icon name={icon} className="h-7 w-7 text-accent opacity-35" />}
      {n > max && <span className="font-display text-2xl text-accent">+{Math.floor(n) - max}</span>}
    </div>
  );
}

/** Barra horizontal para comparar (la más larga frente a la media, etc.). */
function Meter({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="mt-3">
      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-ink/40" style={{ width: `${Math.max(4, Math.min(100, pct))}%` }} />
      </div>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  );
}

const TYPE_ICON: Record<NonNullable<Wrapped["type"]>, IconName> = {
  hibrido: "bolt",
  forjador: "dumbbell",
  madrugador: "sunrise",
  escalador: "mountain",
  fondista: "run",
  constante: "calendar",
  enMarcha: "shoe",
};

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

  // 1. portada: el periodo y sus días entrenados de un vistazo
  out.push(
    <Slide key="intro" eyebrow={w.complete ? "Zancavolt" : t("wr.hastaHoy")} lime>
      <h2 className="pt-2 font-display leading-none uppercase" style={fitWord(periodTitle(w, locale), 110)}>
        {periodTitle(w, locale)}
      </h2>
      {x.name && <p className="mt-3 text-lg font-semibold">{t("wr.hola", { nombre: x.name.split(" ")[0] })}</p>}
      <div className="mt-6">
        <Calendar w={w} locale={locale} mono />
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-4">
        <div>
          <dd className="font-display text-6xl leading-none tabular">{nf(w.count)}</dd>
          <dt className="mt-1 text-sm font-semibold text-black/70">{t("wr.fin.actividades")}</dt>
        </div>
        <div>
          <dd className="font-display text-6xl leading-none tabular">{w.activeDays}</dd>
          <dt className="mt-1 text-sm font-semibold text-black/70">{t("wr.d.dias")}</dt>
        </div>
      </dl>
      <p className="mt-8 text-sm font-semibold text-black/60">{t("wr.toca")}</p>
    </Slide>,
  );

  // 2. running: los km, día a día (o mes a mes)
  const r = w.run;
  if (r) {
    const marathons = r.km / 42.195;
    const values = r.byMonth ?? r.byDay;
    out.push(
      <Slide key="run" eyebrow={t("wr.run.eyebrow")}>
        <Hero value={nf(r.km, r.km < 100 ? 1 : 0)} unit={t("wr.run.km")} />
        <Versus now={r.km} before={r.prevKm} w={w} t={t} />
        {values && (
          <Bars
            values={values}
            title={r.byMonth ? t("wr.run.porMes") : t("wr.run.porDia")}
            labels={(i) => (r.byMonth ? monthInitial(i, locale) : [0, 9, 19, values.length - 1].includes(i) ? String(i + 1) : undefined)}
          />
        )}
        {r.byMonth && Math.max(...r.byMonth) > 0 && (
          <p className="mt-2 text-sm text-ink-2">{t("wr.run.mejorMes", { mes: monthName(r.byMonth.indexOf(Math.max(...r.byMonth)), locale), km: nf(Math.max(...r.byMonth), 1) })}</p>
        )}
        <Tiles
          items={[
            { icon: "timer", value: nf(r.sec / 3600, 1), label: t("wr.run.horasCorto") },
            { icon: "shoe", value: nf(r.count), label: t("wr.run.salidasCorto") },
            ...(r.elev > 0 ? [{ icon: "mountain" as const, value: nf(r.elev), label: t("wr.run.desnivelCorto") }] : []),
          ]}
        />
        {marathons >= 1 && (
          <div className="mt-6">
            <IconCount n={marathons} icon="flag" />
            <p className="mt-2 text-sm text-ink-2">{t("wr.run.maratones", { n: nf(marathons, 1) })}</p>
          </div>
        )}
      </Slide>,
    );

    // 3. running: la más larga y la más rápida, frente a lo normal
    const avgKm = r.count ? r.km / r.count : 0;
    out.push(
      <Slide key="dest" eyebrow={t("wr.dest.eyebrow")}>
        <div className="space-y-4">
          <div className="rounded-2xl bg-surface p-4">
            <p className="flex items-center gap-2 text-sm text-muted">
              <Icon name="ruler" className="h-4 w-4 text-accent" />
              {t("wr.dest.larga")}
            </p>
            <p className="mt-2 font-display text-6xl leading-none text-accent tabular">
              {nf(r.longest.km, 1)}
              <span className="ml-2 text-2xl text-ink">km</span>
            </p>
            <p className="mt-2 truncate text-sm text-ink-2">
              {r.longest.name} · {dayMonth(r.longest.date, locale)}
            </p>
            {avgKm > 0 && <Meter pct={(avgKm / r.longest.km) * 100} label={t("wr.dest.mediaKm", { km: nf(avgKm, 1) })} />}
          </div>
          {r.fastest && (
            <div className="rounded-2xl bg-surface p-4">
              <p className="flex items-center gap-2 text-sm text-muted">
                <Icon name="bolt" className="h-4 w-4 text-accent" />
                {t("wr.dest.rapida")}
              </p>
              <p className="mt-2 font-display text-6xl leading-none text-accent tabular">
                {fmtPace(r.fastest.paceSec)}
                <span className="ml-2 text-2xl text-ink">/km</span>
              </p>
              <p className="mt-2 truncate text-sm text-ink-2">
                {r.fastest.name} · {nf(r.fastest.km, 1)} km · {dayMonth(r.fastest.date, locale)}
              </p>
              {/* la barra es la velocidad: la más rápida llena y la media, en proporción */}
              {r.avgPaceSec > 0 && <Meter pct={(r.fastest.paceSec / r.avgPaceSec) * 100} label={`${t("wr.dest.media")}: ${fmtPace(r.avgPaceSec)} /km`} />}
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
        <Icon name="trophy" className="h-24 w-24 text-accent" />
        <h2 className="mt-3 font-display text-5xl leading-none uppercase">{nRecords === 0 ? t("wr.rec.sin") : nRecords === 1 ? t("wr.rec.titulo1") : t("wr.rec.titulo", { n: nRecords })}</h2>
        {w.records.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-2">
            {w.records.slice(0, 6).map((rec) => (
              <li key={rec.distance} className="min-w-0 rounded-2xl bg-surface p-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
                  <Icon name="medal" className="h-4 w-4 shrink-0 text-accent" />
                  <span className="truncate">{t(`ra.d${rec.distance}` as Key)}</span>
                </span>
                <span className="mt-1 block font-display text-3xl leading-none text-accent tabular">{fmtDuration(rec.sec)}</span>
                <span className="mt-1 block truncate text-[11px] text-muted">{rec.first ? t("wr.rec.primera") : t("wr.rec.antes", { t: fmtDuration(rec.prevSec!) })}</span>
              </li>
            ))}
          </ul>
        )}
        {w.strength && w.strength.records.length > 0 && (
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {w.strength.records.slice(0, 4).map((rec) => (
              <li key={rec.exerciseId} className="min-w-0 rounded-2xl bg-surface p-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
                  <Icon name="dumbbell" className="h-4 w-4 shrink-0 text-accent" />
                  <span className="truncate">{rec.name}</span>
                </span>
                <span className="mt-1 block font-display text-3xl leading-none text-accent tabular">{rec.kind === "peso" ? `${nf(rec.value, 1)} kg` : `× ${rec.value}`}</span>
                {rec.kind === "peso" && rec.prev ? <span className="mt-1 block truncate text-[11px] text-muted">{t("wr.rec.antesKg", { kg: nf(rec.prev, 1) })}</span> : null}
              </li>
            ))}
          </ul>
        )}
        {w.achievements.length > 0 && (
          <>
            <p className="mt-5 text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.rec.logros")}</p>
            <ul className="mt-2 grid grid-cols-4 gap-2">
              {w.achievements.slice(0, 8).map((a) => (
                <li key={a.id} className="flex min-w-0 flex-col items-center gap-1 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-black">
                    <Icon name={a.icon} className="h-6 w-6" />
                  </span>
                  <span className="line-clamp-2 text-[10px] leading-tight text-ink-2">{logroTitle(a, t)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {w.vdot && w.vdot.end > w.vdot.start && <p className="mt-5 text-sm text-ink-2">{t("wr.rec.vdot", { a: nf(w.vdot.start, 1), b: nf(w.vdot.end, 1) })}</p>}
      </Slide>,
    );
  }

  // 5. fuerza
  const s = w.strength;
  if (s) {
    const cars = s.volumeKg / CAR_KG;
    out.push(
      <Slide key="fuerza" eyebrow={t("wr.f.eyebrow")}>
        <Hero value={String(s.count)} unit={t("wr.f.entrenos")} />
        <Versus now={s.count} before={s.prevCount} w={w} t={t} />
        <Tiles
          items={[
            { icon: "dumbbell", value: nf(s.sets), label: t("wr.f.seriesCorto") },
            ...(s.minutes > 0 ? [{ icon: "timer" as const, value: nf(s.minutes / 60, 1), label: t("wr.f.horasCorto") }] : []),
          ]}
        />
        {s.volumeKg > 0 && (
          <div className="mt-6">
            <p className="font-display text-5xl leading-none text-accent tabular">{nf(s.volumeKg)}</p>
            <p className="mt-1 text-sm font-semibold tracking-wider uppercase">{t("wr.f.kilos")}</p>
            {cars >= 0.7 && (
              <div className="mt-3">
                <IconCount n={Math.max(1, cars)} icon="car" max={12} />
              </div>
            )}
            <p className="mt-2 text-sm text-ink-2">{cars >= 1.5 ? t("wr.f.coches", { n: nf(cars) }) : cars >= 0.7 ? t("wr.f.coche1") : x.bodyKg ? t("wr.f.veces", { n: nf(s.volumeKg / x.bodyKg) }) : null}</p>
          </div>
        )}
        {s.topExercise && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl bg-surface p-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-black">
              <Icon name="star" className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-muted">{t("wr.f.favorito")}</span>
              <span className="block truncate font-semibold">{s.topExercise.name}</span>
              <span className="block text-xs text-ink-2">{t("wr.f.series", { n: s.topExercise.sets })}</span>
            </span>
          </div>
        )}
      </Slide>,
    );

    // 6. músculos: el muñeco con el podio marcado
    const top = (Object.entries(s.muscles) as [Muscle, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (top.length) {
      out.push(
        <Slide key="musculos" eyebrow={t("wr.m.eyebrow")}>
          <h2 className="font-display text-4xl leading-none uppercase">{t("wr.m.titulo")}</h2>
          <div className="mt-4">
            <MuscleTop sets={s.muscles} top={top.map(([m]) => m)} sex={x.sex} />
          </div>
          <ol className="mt-4 space-y-2">
            {top.map(([m, n], i) => (
              <li key={m} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent font-display text-base text-black">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{t(`musculo.${m}` as Key)}</span>
                <span className="text-sm text-ink-2 tabular">{t("wr.m.series", { n: nf(n, 1) })}</span>
              </li>
            ))}
          </ol>
        </Slide>,
      );
    }
  }

  // 7. otros deportes: el tiempo de cada uno en barras
  if (w.other.length) {
    const icons: Record<string, IconName> = { ride: "bike", swim: "swim", walk: "walk", other: "bolt" };
    const maxSec = Math.max(...w.other.map((o) => o.sec), 1);
    out.push(
      <Slide key="otros" eyebrow={t("wr.o.eyebrow")}>
        <h2 className="font-display text-5xl leading-none uppercase">{t("wr.o.titulo")}</h2>
        <ul className="mt-6 space-y-5">
          {w.other.map((o) => (
            <li key={o.sport}>
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-black">
                  <Icon name={icons[o.sport]} className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(`sport.${o.sport}` as Key)}</span>
                  <span className="block text-sm text-ink-2">
                    {o.count} × · {fmtDuration(o.sec)}
                  </span>
                </span>
                {o.km > 0 && (
                  <span className="font-display text-3xl text-accent tabular">
                    {nf(o.km, o.km < 100 ? 1 : 0)}
                    <span className="ml-1 text-lg text-ink">km</span>
                  </span>
                )}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(4, (o.sec / maxSec) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Slide>,
    );
  }

  // 8. tus datos: calendario, semana y horas
  out.push(
    <Slide key="datos" eyebrow={t("wr.d.eyebrow")}>
      <Calendar w={w} locale={locale} />
      <Legend w={w} t={t} />
      <div className="mt-6 flex items-start gap-4">
        <WeekBars w={w} locale={locale} t={t} />
        {w.byHour.some(Boolean) && <HourRing w={w} t={t} />}
      </div>
      <Tiles
        items={[
          { icon: "flame", value: String(w.longestStreak), label: t("wr.d.rachaCorto") },
          ...(w.steps ? [{ icon: "walk" as const, value: nf(w.steps.avg), label: t("wr.d.pasosCorto") }] : []),
          ...(w.sleepAvg !== undefined ? [{ icon: "moon" as const, value: nf(w.sleepAvg, 1), label: t("wr.d.suenoCorto") }] : []),
        ]}
      />
      {w.partner && x.partnerName && (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
          <Icon name="users" className="h-5 w-5 shrink-0 text-accent" />
          {t("wr.d.con", { nombre: x.partnerName, n: w.partner.count })}
        </p>
      )}
    </Slide>,
  );

  // 9. tipo de atleta, con su icono en grande
  if (w.type)
    out.push(
      <Slide key="tipo" eyebrow={t("wr.t.eyebrow")} lime>
        <Icon name={TYPE_ICON[w.type]} className="h-32 w-32 text-black" />
        <h2 className="mt-4 font-display leading-none uppercase" style={fitWord(t(`wr.t.${w.type}` as Key), 100)}>
          {t(`wr.t.${w.type}` as Key)}
        </h2>
        <p className="mt-4 text-xl font-semibold">{t(`wr.t.${w.type}.d` as Key)}</p>
      </Slide>,
    );

  // 10. resumen
  const finals: [IconName, string, string][] = [
    ["bolt", nf(w.count), t("wr.fin.actividades")],
    ["timer", nf(w.totalSec / 3600, 0), t("wr.fin.horas")],
    ...(r ? [["run", nf(r.km, r.km < 100 ? 1 : 0), t("wr.fin.km")] as [IconName, string, string]] : []),
    ...(s ? [["dumbbell", nf(s.count), t("wr.fin.fuerza")] as [IconName, string, string]] : []),
    ...(nRecords ? [["trophy", nf(nRecords), t("wr.fin.records")] as [IconName, string, string]] : []),
    ["calendar", String(w.activeDays), t("wr.d.dias")],
  ];
  out.push(
    <Slide key="fin" eyebrow={t("wr.fin.eyebrow")}>
      <h2 className="font-display leading-none uppercase" style={fitWord(periodTitle(w, locale), 60)}>
        {periodTitle(w, locale)}
      </h2>
      <dl className="mt-6 grid grid-cols-2 gap-2">
        {finals.map(([icon, v, label]) => (
          <div key={label} className="min-w-0 rounded-2xl bg-surface p-3">
            <Icon name={icon} className="h-5 w-5 text-accent" />
            <dd className="mt-2 font-display text-4xl leading-none text-accent tabular">{v}</dd>
            <dt className="mt-1 text-xs text-ink-2">{label}</dt>
          </div>
        ))}
      </dl>
      {w.type && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm font-bold text-black uppercase">
          <Icon name={TYPE_ICON[w.type]} className="h-4 w-4" />
          {t(`wr.t.${w.type}` as Key)}
        </p>
      )}
    </Slide>,
  );
  // las lima: la portada y el tipo de atleta
  return out.map((node) => ({ node, lime: ["intro", "tipo"].includes(String((node as { key?: unknown }).key)) }));
}
