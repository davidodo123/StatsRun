// «Wrapped» del mes y del año (como el de Spotify o el «Year in Sport» de Strava): running, fuerza, récords,
// logros y datos curiosos de un periodo, comparado con el anterior. Solo cálculos: los textos van en la pantalla.
import type { Activity, DailyHealth, Profile, SportKind } from "../types";
import { addDays, diffDays } from "../dates";
import { runs, estimateVdot } from "./stats";
import { achievements, type Achievement } from "./profile";
import { EFFORT_DISTANCES, type EffortDistance } from "./streams";
import { muscleSets, setLoad, strengthRecords, type StrengthRecord } from "../strength/workouts";
import type { Muscle } from "../strength/labels";

export type WrappedPeriod = { kind: "month"; year: number; month: number } | { kind: "year"; year: number };

const pad = (n: number) => String(n).padStart(2, "0");

/** «2026-11» o «2026» (lo que va en la dirección). */
export const periodKey = (p: WrappedPeriod) => (p.kind === "month" ? `${p.year}-${pad(p.month)}` : String(p.year));

export function parsePeriod(key: string): WrappedPeriod | undefined {
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(key);
  if (!m) return;
  const year = Number(m[1]);
  if (year < 2000 || year > 2100) return;
  if (!m[2]) return { kind: "year", year };
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? { kind: "month", year, month } : undefined;
}

/** Primer y último día del periodo. */
export function periodBounds(p: WrappedPeriod): { from: string; to: string } {
  if (p.kind === "year") return { from: `${p.year}-01-01`, to: `${p.year}-12-31` };
  const from = `${p.year}-${pad(p.month)}-01`;
  return { from, to: addDays(p.month === 12 ? `${p.year + 1}-01-01` : `${p.year}-${pad(p.month + 1)}-01`, -1) };
}

export function previousPeriod(p: WrappedPeriod): WrappedPeriod {
  if (p.kind === "year") return { kind: "year", year: p.year - 1 };
  return p.month === 1 ? { kind: "month", year: p.year - 1, month: 12 } : { kind: "month", year: p.year, month: p.month - 1 };
}

/** ¿Se puede ver ya? Un mes, cuando ha terminado; el año, desde el 1 de diciembre (hasta hoy). */
export function periodOpen(p: WrappedPeriod, today: string): boolean {
  const { from, to } = periodBounds(p);
  if (p.kind === "year") return today >= `${p.year}-12-01` && today >= from;
  return today > to;
}

/** El resumen que se anuncia en Inicio: el año del 1 de diciembre al 15 de enero; si no, el mes que acaba de terminar (su primera semana). */
export function bannerPeriod(today: string): WrappedPeriod | undefined {
  const [y, m, d] = today.split("-").map(Number);
  if (m === 12) return { kind: "year", year: y };
  if (m === 1 && d <= 15) return { kind: "year", year: y - 1 };
  if (d <= 7) return previousPeriod({ kind: "month", year: y, month: m });
}

/** Los resúmenes que tienen algo: meses terminados y años (el actual, desde diciembre), del más reciente al más antiguo. */
export function availablePeriods(acts: Activity[], today: string): WrappedPeriod[] {
  const months = new Set(acts.filter((a) => a.date <= today).map((a) => a.date.slice(0, 7)));
  const out: WrappedPeriod[] = [];
  const years = [...new Set([...months].map((k) => Number(k.slice(0, 4))))].sort((a, b) => b - a);
  for (const year of years) {
    const y: WrappedPeriod = { kind: "year", year };
    if (periodOpen(y, today)) out.push(y);
    for (let month = 12; month >= 1; month--) {
      const p: WrappedPeriod = { kind: "month", year, month };
      if (months.has(periodKey(p)) && periodOpen(p, today)) out.push(p);
    }
  }
  return out;
}

export type AthleteType = "hibrido" | "forjador" | "madrugador" | "escalador" | "fondista" | "constante" | "enMarcha";
export type DaySlot = "madrugada" | "manana" | "mediodia" | "tarde" | "noche";

export interface RunRecord {
  distance: EffortDistance;
  sec: number;
  date: string;
  activityId: string;
  name: string;
  /** La primera vez que corre esa distancia (si no, ha batido su mejor marca). */
  first: boolean;
  prevSec?: number;
}

export interface Wrapped {
  key: string;
  period: WrappedPeriod;
  from: string;
  /** Hasta hoy si el periodo no ha terminado (el año, en diciembre). */
  to: string;
  complete: boolean;
  count: number;
  activeDays: number;
  totalSec: number;
  prevCount: number;
  run?: {
    count: number;
    km: number;
    sec: number;
    elev: number;
    avgPaceSec: number;
    longest: { id: string; name: string; date: string; km: number };
    fastest?: { id: string; name: string; date: string; km: number; paceSec: number };
    prevKm: number;
    /** Solo en el del año: km de cada mes (enero = 0). */
    byMonth?: number[];
    /** Solo en el del mes: km de cada día (el día 1 = 0). */
    byDay?: number[];
  };
  strength?: {
    count: number;
    sets: number;
    volumeKg: number;
    minutes: number;
    topExercise?: { id: string; name: string; sets: number };
    muscles: Partial<Record<Muscle, number>>;
    records: (StrengthRecord & { date: string })[];
    prevCount: number;
  };
  other: { sport: SportKind; count: number; km: number; sec: number }[];
  records: RunRecord[];
  achievements: Achievement[];
  vdot?: { start: number; end: number };
  longestStreak: number;
  /** 0 = lunes … 6 = domingo (con al menos 4 actividades). */
  favWeekday?: number;
  favSlot?: DaySlot;
  steps?: { total: number; avg: number; best: { date: string; steps: number } };
  sleepAvg?: number;
  partner?: { id: string; count: number };
  type?: AthleteType;
  /** Para el calendario: qué se hizo cada día con actividad. */
  days: Record<string, DayKind>;
  /** Actividades por día de la semana (lunes = 0). */
  byWeekday: number[];
  /** Actividades por hora de empiece (0-23). */
  byHour: number[];
}

export type DayKind = "run" | "strength" | "both" | "other";

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

/** Tiempo de una carrera en una distancia: el mejor esfuerzo de su serie o, en 5K o más, su ritmo medio llevado a esa distancia. */
function timeAt(a: Activity, d: EffortDistance): number | undefined {
  if (a.sport !== "run") return;
  const e = a.efforts?.[d];
  if (e !== undefined) return e;
  if (d >= 5000 && a.distanceM >= d * 0.97 && a.movingSec > 0) return (a.movingSec / a.distanceM) * d;
}

function runRecords(acts: Activity[], from: string, to: string): RunRecord[] {
  const out: RunRecord[] = [];
  for (const d of EFFORT_DISTANCES) {
    let before: number | undefined;
    let best: { a: Activity; sec: number } | undefined;
    for (const a of acts) {
      if (a.date > to) continue;
      const sec = timeAt(a, d);
      if (sec === undefined) continue;
      if (a.date < from) before = Math.min(before ?? Infinity, sec);
      else if (!best || sec < best.sec) best = { a, sec };
    }
    if (!best) continue;
    // la primera vez solo cuenta en 5K o más (un primer «400 m» no es noticia)
    if (before === undefined ? d >= 5000 : best.sec < before)
      out.push({ distance: d, sec: Math.round(best.sec), date: best.a.date, activityId: best.a.id, name: best.a.name, first: before === undefined, prevSec: before === undefined ? undefined : Math.round(before) });
  }
  return out;
}

function longestStreak(dates: Set<string>): number {
  let best = 0;
  for (const d of dates) {
    if (dates.has(addDays(d, -1))) continue; // solo desde el primer día de cada racha
    let n = 1;
    while (dates.has(addDays(d, n))) n++;
    best = Math.max(best, n);
  }
  return best;
}

const slotOf = (hour: number): DaySlot => (hour < 7 ? "madrugada" : hour < 12 ? "manana" : hour < 15 ? "mediodia" : hour < 20 ? "tarde" : "noche");

function mostCommon<T>(xs: T[]): T | undefined {
  const n = new Map<T, number>();
  for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
  let best: T | undefined;
  for (const [x, c] of n) if (best === undefined || c > n.get(best)!) best = x;
  return best;
}

function athleteType(w: Omit<Wrapped, "type">, periodDays: number, early: number): AthleteType {
  const runCount = w.run?.count ?? 0;
  const liftCount = w.strength?.count ?? 0;
  if (w.count && liftCount / w.count >= 0.7) return "forjador";
  if (runCount >= 3 && liftCount >= 3 && liftCount / w.count >= 0.3) return "hibrido";
  if (runCount >= 4 && early / runCount >= 0.5) return "madrugador";
  if (w.run && w.run.km >= 20 && w.run.elev / w.run.km >= 20) return "escalador";
  if (w.run && runCount >= 3 && w.run.km / runCount >= 12) return "fondista";
  if (w.activeDays / periodDays >= 0.5) return "constante";
  return "enMarcha";
}

export interface WrappedInput {
  activities: Activity[];
  health?: DailyHealth[];
  profile?: Profile;
  /** Para los músculos y el nombre de cada ejercicio. */
  musclesOf: (id: string) => { muscles: Muscle[]; secondary: Muscle[] } | undefined;
}

/** El resumen de un periodo; `undefined` si no hay ninguna actividad. */
export function buildWrapped(input: WrappedInput, period: WrappedPeriod, today: string): Wrapped | undefined {
  const bounds = periodBounds(period);
  const complete = today > bounds.to;
  const from = bounds.from;
  const to = complete ? bounds.to : today;
  const all = input.activities;
  const acts = all.filter((a) => a.date >= from && a.date <= to).sort((a, b) => a.startLocal.localeCompare(b.startLocal));
  if (!acts.length) return;
  const prev = periodBounds(previousPeriod(period));
  // si este periodo va por la mitad, el anterior se compara hasta el mismo punto (diciembre a medias frente a diciembre del año pasado no; el año hasta hoy frente al año pasado hasta la misma fecha)
  const prevTo = complete ? prev.to : addDays(prev.from, diffDays(to, from));
  const prevActs = all.filter((a) => a.date >= prev.from && a.date <= prevTo);
  const periodDays = diffDays(to, from) + 1;

  const rs = runs(acts);
  const runKm = sum(rs.map((a) => a.distanceM)) / 1000;
  const runSec = sum(rs.map((a) => a.movingSec));
  const longest = rs.reduce<Activity | undefined>((b, a) => (!b || a.distanceM > b.distanceM ? a : b), undefined);
  const fastest = rs.filter((a) => a.distanceM >= 3000 && a.movingSec > 0).reduce<Activity | undefined>((b, a) => (!b || a.movingSec / a.distanceM < b.movingSec / b.distanceM ? a : b), undefined);
  const run: Wrapped["run"] = longest
    ? {
        count: rs.length,
        km: Math.round(runKm * 10) / 10,
        sec: runSec,
        elev: Math.round(sum(rs.map((a) => a.elevationGainM))),
        avgPaceSec: runKm > 0 ? Math.round(runSec / runKm) : 0,
        longest: { id: longest.id, name: longest.name, date: longest.date, km: Math.round(longest.distanceM / 100) / 10 },
        fastest: fastest && { id: fastest.id, name: fastest.name, date: fastest.date, km: Math.round(fastest.distanceM / 100) / 10, paceSec: Math.round(fastest.movingSec / (fastest.distanceM / 1000)) },
        prevKm: Math.round((sum(runs(prevActs).map((a) => a.distanceM)) / 1000) * 10) / 10,
        byDay:
          period.kind === "month"
            ? Array.from({ length: Number(bounds.to.slice(8, 10)) }, (_, d) => Math.round(sum(rs.filter((a) => Number(a.date.slice(8, 10)) === d + 1).map((a) => a.distanceM)) / 100) / 10)
            : undefined,
        byMonth: period.kind === "year" ? Array.from({ length: 12 }, (_, m) => Math.round(sum(rs.filter((a) => Number(a.date.slice(5, 7)) === m + 1).map((a) => a.distanceM)) / 100) / 10) : undefined,
      }
    : undefined;

  const lifts = acts.filter((a) => a.sport === "strength");
  let strength: Wrapped["strength"];
  if (lifts.length) {
    let sets = 0;
    let volume = 0;
    const perExercise = new Map<string, { name: string; sets: number }>();
    for (const a of lifts)
      for (const e of a.workout?.exercises ?? []) {
        const done = e.sets.filter((s) => s.type !== "calentamiento" && s.reps);
        sets += done.length;
        volume += sum(done.map((s) => setLoad(e, s) * (s.reps ?? 0)));
        const x = perExercise.get(e.exerciseId) ?? { name: e.name, sets: 0 };
        x.sets += done.length;
        perExercise.set(e.exerciseId, x);
      }
    const top = [...perExercise.entries()].sort((x, y) => y[1].sets - x[1].sets)[0];
    // récords de fuerza: los de las sesiones del periodo (comparados con todo lo anterior)
    const recs = strengthRecords(all.filter((a) => a.date <= to));
    const records = lifts.flatMap((a) => (recs.get(a.id) ?? []).map((r) => ({ ...r, date: a.date })));
    // el mejor de cada ejercicio (si batió el récord varias veces, el último)
    const bestRec = new Map<string, StrengthRecord & { date: string }>();
    for (const r of records) bestRec.set(r.exerciseId, r);
    strength = {
      count: lifts.length,
      sets,
      volumeKg: Math.round(volume),
      minutes: Math.round(sum(lifts.map((a) => a.movingSec)) / 60),
      topExercise: top && top[1].sets ? { id: top[0], name: top[1].name, sets: top[1].sets } : undefined,
      muscles: muscleSets(lifts, from, input.musclesOf),
      records: [...bestRec.values()],
      prevCount: prevActs.filter((a) => a.sport === "strength").length,
    };
  }

  const other = (["ride", "swim", "walk", "other"] as const)
    .map((sport) => {
      const xs = acts.filter((a) => a.sport === sport);
      return { sport, count: xs.length, km: Math.round(sum(xs.map((a) => a.distanceM)) / 100) / 10, sec: sum(xs.map((a) => a.movingSec)) };
    })
    .filter((x) => x.count);

  const dates = new Set(acts.map((a) => a.date));
  const weekday = acts.length >= 4 ? mostCommon(acts.map((a) => (new Date(`${a.date}T12:00:00Z`).getUTCDay() + 6) % 7)) : undefined;
  // la hora solo si es de verdad (las de Strava y GPS; las manuales llevan la que se puso)
  const hours = acts.map((a) => Number(a.startLocal.slice(11, 13))).filter((h) => Number.isFinite(h));
  const health = (input.health ?? []).filter((d) => d.date >= from && d.date <= to);
  const stepDays = health.filter((d) => d.steps);
  const sleepDays = health.filter((d) => d.sleepHours);
  const partners = mostCommon(acts.flatMap((a) => a.with ?? []));
  const partnerCount = partners ? acts.filter((a) => a.with?.includes(partners)).length : 0;
  // VDOT al empezar y al acabar, solo si los dos salen de carreras (no del nivel del perfil)
  const vdotAt = (day: string) => {
    const v = estimateVdot(all.filter((a) => a.date <= day), undefined, day);
    return v.activityId ? v.vdot : 0;
  };
  const v0 = rs.length ? vdotAt(addDays(from, -1)) : 0;
  const v1 = rs.length ? vdotAt(to) : 0;

  const days: Record<string, DayKind> = {};
  for (const a of acts) {
    const k: DayKind = a.sport === "run" ? "run" : a.sport === "strength" ? "strength" : "other";
    const cur = days[a.date];
    days[a.date] = !cur || cur === k || k === "other" ? (cur ?? k) : cur === "other" ? k : "both";
  }
  const byWeekday = Array.from({ length: 7 }, () => 0);
  for (const a of acts) byWeekday[(new Date(`${a.date}T12:00:00Z`).getUTCDay() + 6) % 7]++;
  const byHour = Array.from({ length: 24 }, () => 0);
  for (const h of hours) if (h >= 0 && h < 24) byHour[h]++;

  const w: Omit<Wrapped, "type"> = {
    key: periodKey(period),
    period,
    from,
    to,
    complete,
    count: acts.length,
    activeDays: dates.size,
    totalSec: sum(acts.map((a) => a.movingSec)),
    prevCount: prevActs.length,
    run,
    strength,
    other,
    records: runRecords(all, from, to),
    achievements: achievements(all.filter((a) => a.date <= to)).filter((x) => x.unlocked && x.date && x.date >= from && x.date <= to),
    vdot: v0 > 0 && v1 > 0 ? { start: Math.round(v0 * 10) / 10, end: Math.round(v1 * 10) / 10 } : undefined,
    longestStreak: longestStreak(dates),
    favWeekday: weekday,
    favSlot: hours.length >= 4 ? mostCommon(hours.map(slotOf)) : undefined,
    steps: stepDays.length
      ? {
          total: sum(stepDays.map((d) => d.steps!)),
          avg: Math.round(sum(stepDays.map((d) => d.steps!)) / stepDays.length),
          best: stepDays.reduce((b, d) => (d.steps! > b.steps ? { date: d.date, steps: d.steps! } : b), { date: stepDays[0].date, steps: stepDays[0].steps! }),
        }
      : undefined,
    sleepAvg: sleepDays.length >= 3 ? Math.round((sum(sleepDays.map((d) => d.sleepHours!)) / sleepDays.length) * 10) / 10 : undefined,
    partner: partners && partnerCount >= 2 ? { id: partners, count: partnerCount } : undefined,
    days,
    byWeekday,
    byHour,
  };
  const early = rs.filter((a) => Number(a.startLocal.slice(11, 13)) < 8).length;
  return { ...w, type: athleteType(w, periodDays, early) };
}
