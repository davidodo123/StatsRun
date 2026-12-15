import { describe, expect, it } from "vitest";
import { foldLine, planCalendar } from "./calendarFeed";
import type { Plan, PlannedSession } from "./types";

const ses = (p: Partial<PlannedSession>): PlannedSession => ({ id: `${p.date ?? "2026-12-15"}-${p.type ?? "easy"}`, date: "2026-12-15", type: "easy", title: "Rodaje suave", description: "", steps: [], distanceKm: 8, durationMin: 48, ...p });
const plan = (sessions: PlannedSession[]) => ({ weeks: [{ index: 0, start: "2026-12-14", phase: "base", recovery: false, targetKm: 20, focus: "", sessions }] }) as unknown as Plan;
const NOW = new Date("2026-12-15T09:30:00.123Z");
const raw = (sessions: PlannedSession[], lang?: string) => planCalendar({ plan: plan(sessions), lang }, NOW, "https://app.test");
/** Como lo lee un calendario: las líneas partidas, juntas otra vez. */
const lines = (ics: string) => ics.replace(/\r\n /g, "").split("\r\n");
const values = (ics: string, name: string) => lines(ics).filter((l) => l.startsWith(name)).map((l) => l.slice(name.length));

describe("calendario suscrito", () => {
  it("un evento de día entero por sesión, que acaba al día siguiente", () => {
    const ics = raw([ses({ date: "2026-12-31", title: "Tirada larga", type: "long", distanceKm: 12.5 })]);
    expect(values(ics, "DTSTART;VALUE=DATE:")).toEqual(["20261231"]);
    expect(values(ics, "DTEND;VALUE=DATE:")).toEqual(["20270101"]);
    expect(values(ics, "DTSTAMP:")).toEqual(["20261215T093000Z"]);
    expect(values(ics, "SUMMARY:")).toEqual(["Tirada larga · 12\\,5 km"]);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("dentro, tiempo, ritmo, para qué es y los pasos", () => {
    const ics = raw([ses({ pace: { fast: 330, slow: 360 }, description: "Suave; sin prisa", steps: ["Calienta", "Corre"] })]);
    expect(values(ics, "DESCRIPTION:")[0]).toBe("8 km · ~48 min · 5:30–6:00 /km\\n\\nSuave\; sin prisa\\n\\n1. Calienta\\n2. Corre");
  });

  it("fuerza: sin kilómetros ni ritmo, y después de la carrera del mismo día", () => {
    const ics = raw([ses({ type: "strength", title: "Pierna · Fuerza", distanceKm: 0, pace: { fast: 300, slow: 300 } }), ses({})]);
    expect(values(ics, "SUMMARY:")).toEqual(["Rodaje suave · 8 km", "Pierna · Fuerza"]);
    expect(values(ics, "DESCRIPTION:")[1]).toBe("~48 min");
  });

  it("identificadores: los mismos cada vez y nunca repetidos", () => {
    const s = [ses({ id: "a" }), ses({ id: "a", date: "2026-12-17" })];
    expect(values(raw(s), "UID:")).toEqual(["a@zancavolt", "a-2@zancavolt"]);
    expect(values(raw(s), "UID:")).toEqual(values(raw(s), "UID:"));
  });

  it("un texto con saltos de línea no puede colar otra propiedad", () => {
    const ics = raw([ses({ title: "Pierna\r\nATTENDEE:mailto:x@y.z" })]);
    expect(lines(ics).some((l) => l.startsWith("ATTENDEE"))).toBe(false);
    expect(values(ics, "SUMMARY:")[0]).toContain("\\nATTENDEE");
  });

  it("en el idioma de la cuenta", () => {
    expect(values(raw([ses({ title: "Cuestas cortas" })], "en"), "SUMMARY:")).toEqual(["Short hills · 8 km"]);
  });

  it("sin plan: un calendario vacío, no un error", () => {
    const ics = planCalendar({}, NOW, "https://app.test");
    expect(ics).toContain("X-WR-CALNAME:Zancavolt");
    expect(ics).not.toContain("BEGIN:VEVENT");
  });

  it("ninguna línea pasa de 75 bytes, sin romper tildes", () => {
    const long = "Último esfuerzo: ñandú, corazón y pulmón ″ ".repeat(8);
    for (const l of raw([ses({ description: long })]).split("\r\n")) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
    expect(foldLine(long).replace(/\r\n /g, "")).toBe(long);
  });
});
