import { describe, expect, it } from "vitest";
import { availablePeriods, bannerPeriod, buildWrapped, parsePeriod, periodBounds, periodKey, periodOpen, previousPeriod, type WrappedInput } from "./wrapped";
import type { Activity } from "../types";

let n = 0;
const act = (date: string, sport: Activity["sport"], km: number, min: number, extra: Partial<Activity> = {}): Activity => ({
  id: `a${n++}`,
  source: "manual",
  name: sport === "run" ? "Rodaje" : "Entreno",
  sport,
  sportRaw: sport,
  date,
  startLocal: `${date}T08:00:00`,
  distanceM: km * 1000,
  movingSec: min * 60,
  elapsedSec: min * 60,
  elevationGainM: 0,
  ...extra,
});
const lift = (date: string, kg: number, reps = 8, extra: Partial<Activity> = {}) =>
  act(date, "strength", 0, 50, {
    workout: { exercises: [{ exerciseId: "Bench", name: "Press banca", sets: [{ type: "calentamiento", kg: 20, reps: 10 }, { kg, reps }, { kg, reps }] }] },
    ...extra,
  });
const input = (activities: Activity[], extra: Partial<WrappedInput> = {}): WrappedInput => ({
  activities,
  musclesOf: (id) => (id === "Bench" ? { muscles: ["pecho"], secondary: ["triceps"] } : undefined),
  ...extra,
});

describe("Periodos del wrapped", () => {
  it("claves, límites y periodo anterior", () => {
    expect(parsePeriod("2026-11")).toEqual({ kind: "month", year: 2026, month: 11 });
    expect(parsePeriod("2026")).toEqual({ kind: "year", year: 2026 });
    expect(parsePeriod("2026-13")).toBeUndefined();
    expect(parsePeriod("hola")).toBeUndefined();
    expect(periodBounds({ kind: "month", year: 2026, month: 2 })).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(periodBounds({ kind: "month", year: 2026, month: 12 })).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(periodKey(previousPeriod({ kind: "month", year: 2026, month: 1 }))).toBe("2025-12");
    expect(periodKey(previousPeriod({ kind: "year", year: 2026 }))).toBe("2025");
  });

  it("un mes se abre al acabar; el año, desde el 1 de diciembre", () => {
    expect(periodOpen({ kind: "month", year: 2026, month: 11 }, "2026-11-30")).toBe(false);
    expect(periodOpen({ kind: "month", year: 2026, month: 11 }, "2026-12-01")).toBe(true);
    expect(periodOpen({ kind: "year", year: 2026 }, "2026-11-30")).toBe(false);
    expect(periodOpen({ kind: "year", year: 2026 }, "2026-12-01")).toBe(true);
  });

  it("aviso en Inicio: el año en diciembre y hasta el 15 de enero; si no, el mes anterior su primera semana", () => {
    expect(bannerPeriod("2026-12-01")).toEqual({ kind: "year", year: 2026 });
    expect(bannerPeriod("2027-01-15")).toEqual({ kind: "year", year: 2026 });
    expect(bannerPeriod("2027-01-16")).toBeUndefined();
    expect(bannerPeriod("2027-02-03")).toEqual({ kind: "month", year: 2027, month: 1 });
    expect(bannerPeriod("2027-02-08")).toBeUndefined();
  });

  it("lista: solo meses terminados con actividad y el año desde diciembre", () => {
    const acts = [act("2026-10-05", "run", 5, 30), act("2026-11-20", "run", 5, 30), act("2026-12-01", "run", 5, 30)];
    expect(availablePeriods(acts, "2026-11-25").map(periodKey)).toEqual(["2026-10"]);
    expect(availablePeriods(acts, "2026-12-01").map(periodKey)).toEqual(["2026", "2026-11", "2026-10"]);
  });
});

describe("Wrapped", () => {
  it("sin actividades en el periodo, no hay resumen", () => {
    expect(buildWrapped(input([act("2026-10-05", "run", 5, 30)]), { kind: "month", year: 2026, month: 11 }, "2026-12-01")).toBeUndefined();
  });

  it("running: km, la más larga, la más rápida y la comparación con el mes anterior", () => {
    const acts = [
      act("2026-10-10", "run", 10, 60),
      act("2026-11-02", "run", 8, 48, { name: "Rápida", elevationGainM: 40 }),
      act("2026-11-09", "run", 16, 104, { name: "Larga" }),
      act("2026-11-12", "run", 2, 10, { name: "Corta" }), // más rápida pero de menos de 3 km: no cuenta
    ];
    const w = buildWrapped(input(acts), { kind: "month", year: 2026, month: 11 }, "2026-12-01")!;
    expect(w.complete).toBe(true);
    expect(w.run?.count).toBe(3);
    expect(w.run?.km).toBe(26);
    expect(w.run?.elev).toBe(40);
    expect(w.run?.longest.name).toBe("Larga");
    expect(w.run?.fastest?.name).toBe("Rápida");
    expect(w.run?.prevKm).toBe(10);
    expect(w.activeDays).toBe(3);
  });

  it("récords: un 10K más rápido que el de antes, y el primer 5K", () => {
    const acts = [act("2026-10-10", "run", 10, 55), act("2026-11-08", "run", 10, 50, { name: "10K bueno" }), act("2026-11-15", "run", 5, 30)];
    const w = buildWrapped(input(acts), { kind: "month", year: 2026, month: 11 }, "2026-12-01")!;
    const r10 = w.records.find((r) => r.distance === 10000);
    expect(r10?.first).toBe(false);
    expect(r10?.sec).toBe(3000);
    expect(r10?.prevSec).toBe(3300);
    // el 5K más rápido de noviembre sale del ritmo del 10K bueno (5:00/km): 25 min, sin 5K antes
    const r5 = w.records.find((r) => r.distance === 5000);
    expect(r5?.first).toBe(false); // el 10K de octubre ya daba un 5K (27:30)
    expect(r5?.sec).toBe(1500);
  });

  it("no hay récord si no mejora lo de antes", () => {
    const acts = [act("2026-10-10", "run", 10, 45), act("2026-11-08", "run", 10, 50)];
    const w = buildWrapped(input(acts), { kind: "month", year: 2026, month: 11 }, "2026-12-01")!;
    expect(w.records.find((r) => r.distance === 10000)).toBeUndefined();
  });

  it("fuerza: series sin el calentamiento, kilos, ejercicio favorito, músculos y récord de peso", () => {
    const acts = [lift("2026-10-20", 60), lift("2026-11-03", 60), lift("2026-11-17", 70)];
    const w = buildWrapped(input(acts), { kind: "month", year: 2026, month: 11 }, "2026-12-01")!;
    expect(w.strength?.count).toBe(2);
    expect(w.strength?.sets).toBe(4);
    expect(w.strength?.volumeKg).toBe(60 * 8 * 2 + 70 * 8 * 2);
    expect(w.strength?.topExercise).toEqual({ id: "Bench", name: "Press banca", sets: 4 });
    expect(w.strength?.muscles.pecho).toBe(4);
    expect(w.strength?.muscles.triceps).toBe(2);
    expect(w.strength?.records.map((r) => [r.name, r.value, r.prev])).toEqual([["Press banca", 70, 60]]);
    expect(w.strength?.prevCount).toBe(1);
    expect(w.type).toBe("forjador");
  });

  it("datos: racha, día favorito, pasos, sueño y con quién", () => {
    const acts = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-09", "2026-11-16"].map((d) => act(d, "run", 5, 30, { with: ["ana"] }));
    const health = [
      { date: "2026-11-02", steps: 12000, sleepHours: 7, updatedAt: "" },
      { date: "2026-11-03", steps: 8000, sleepHours: 8, updatedAt: "" },
      { date: "2026-11-04", sleepHours: 6, updatedAt: "" },
      { date: "2026-12-02", steps: 99999, updatedAt: "" }, // fuera del mes
    ];
    const w = buildWrapped(input(acts, { health }), { kind: "month", year: 2026, month: 11 }, "2026-12-03")!;
    expect(w.longestStreak).toBe(3);
    expect(w.favWeekday).toBe(0); // lunes
    expect(w.favSlot).toBe("manana");
    expect(w.steps).toEqual({ total: 20000, avg: 10000, best: { date: "2026-11-02", steps: 12000 } });
    expect(w.sleepAvg).toBe(7);
    expect(w.partner).toEqual({ id: "ana", count: 5 });
  });

  it("el año en diciembre va hasta hoy y se compara con el año pasado hasta la misma fecha", () => {
    const acts = [act("2025-06-01", "run", 10, 60), act("2025-12-20", "run", 30, 180), act("2026-03-01", "run", 12, 70), act("2026-11-30", "run", 8, 45)];
    const w = buildWrapped(input(acts), { kind: "year", year: 2026 }, "2026-12-01")!;
    expect(w.complete).toBe(false);
    expect(w.to).toBe("2026-12-01");
    expect(w.run?.km).toBe(20);
    expect(w.run?.prevKm).toBe(10); // la de diciembre de 2025 no cuenta todavía
    expect(w.run?.byMonth?.[2]).toBe(12);
    expect(w.run?.byMonth?.length).toBe(12);
  });

  it("tipo de atleta: híbrido con carrera y fuerza, madrugador si corre temprano", () => {
    const hybrid = [...["2026-11-02", "2026-11-04", "2026-11-06"].map((d) => act(d, "run", 6, 36)), ...["2026-11-03", "2026-11-05", "2026-11-07"].map((d) => lift(d, 50))];
    expect(buildWrapped(input(hybrid), { kind: "month", year: 2026, month: 11 }, "2026-12-01")?.type).toBe("hibrido");
    const early = ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"].map((d) => act(d, "run", 6, 36, { startLocal: `${d}T06:30:00` }));
    expect(buildWrapped(input(early), { kind: "month", year: 2026, month: 11 }, "2026-12-01")?.type).toBe("madrugador");
  });
});
