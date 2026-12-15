"use server";
import { loginLocale, say, sayWith } from "@/lib/i18n/server";
import { weekdayDate } from "@/lib/i18n";
import { planText } from "@/lib/i18n/planText";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { markCelebration } from "@/lib/celebrate";
import { after } from "next/server";
import { updateDb, readDbNow as getDb } from "@/lib/db";
import { VIEW_TAG, requireUserId } from "@/lib/session";
import { generateDemoActivities, localizeDemo } from "@/lib/demo";
import { applyBlockedDates, applyTuneUpRaces, availableDaysOf, generateSeason, keepPastWeeks, moveSession, planChanges } from "@/lib/engine/planner";
import { computeStats } from "@/lib/engine/stats";
import { profileAverages } from "@/lib/engine/profile";
import { areFriends, getFriends } from "@/lib/auth";import { findRace } from "@/lib/races";
import { adaptIfMissed, adaptWithAI, coachConfig } from "@/lib/coach";
import { fmtNum, parsePace, parseTime } from "@/lib/format";
import { appUrl } from "@/lib/appUrl";
import { createCalendarToken, revokeCalendarToken } from "@/lib/calendarToken";
import { createHealthToken, revokeHealthToken } from "@/lib/healthToken";
import { mergeHealth, parseHealthPayload, todayMadrid } from "@/lib/health";
import { applyStrengthRoutines, doneStrength, routinesForPlan } from "@/lib/strength/routinePlan";
import { addDays, diffDays, mondayOf, todayLocal } from "@/lib/dates";
import type { Db, Feel, Focus, Goal, Level, Plan, Profile, Sex, TuneUpRace, PlanChange } from "@/lib/types";
import { downloadCmCourse, findCmRace } from "@/lib/cruzandolametaStore";
import { parseCourseFile } from "@/lib/importers/course";
import { deleteImage, jpegFromDataUrl, photoKey, putImage } from "@/lib/photoStore";
import { acceptPoint, trackStats, type GpsPoint } from "@/lib/gpsTrack";
import { bestEfforts, streamFromPoints } from "@/lib/engine/streams";
import { deleteStream, putStream } from "@/lib/streamStore";
import { routeFromPoints } from "@/lib/route";

export interface FormState {
  ok?: boolean;
  error?: string;
  message?: string;
  change?: PlanChange; // al rehacer el plan: lo que cambió (la pantalla lo pinta en su idioma)
}

/** Tras cambiar datos, la IA reajusta los próximos entrenos en segundo plano. */
async function scheduleAiAdapt() {
  if (!coachConfig().configured) return;
  // el usuario se resuelve ahora: dentro de after() ya no hay petición de la que leer la sesión
  const uid = await requireUserId();
  after(() => adaptWithAI(uid).then(() => undefined));
}

const num = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? "").replace(",", ".").trim();
  return v === "" ? undefined : Number(v);
};

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const age = num(fd, "age");
  const weightKg = num(fd, "weightKg");
  const heightCm = num(fd, "heightCm");
  if (!age || !weightKg || !heightCm || age < 10 || age > 100 || weightKg < 30 || weightKg > 250 || heightCm < 120 || heightCm > 230)
    return { error: await say("Revisa edad, peso y altura.") };

  const focus: Focus = fd.get("focus") === "running" ? "running" : fd.get("focus") === "fuerza" ? "fuerza" : "ambos";
  const prev = (await getDb()).profile;
  // solo fuerza: no se piden los datos de correr y se conservan los que hubiera
  const runner = focus !== "fuerza";
  let availableDays = [...new Set(fd.getAll("availableDays").map(Number))].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
  let longRunDay = num(fd, "longRunDay") ?? 6;
  if (runner) {
    if (availableDays.length < 2) return { error: await say("Marca al menos 2 días en los que puedas entrenar.") };
    if (!availableDays.includes(longRunDay)) return { error: await say("El día de la tirada larga tiene que ser uno de tus días disponibles.") };
  } else {
    availableDays = prev?.availableDays ?? availableDaysOf(prev ?? { daysPerWeek: 4, longRunDay: 6 });
    longRunDay = prev?.longRunDay ?? 6;
  }

  const raceDist = num(fd, "raceDistanceKm");
  const raceTime = parseTime(String(fd.get("raceTime") ?? ""));
  const profile: Profile = {
    name: String(fd.get("name") ?? "").trim() || "Atleta",
    sex: (fd.get("sex") as Sex) ?? "male",
    age,
    weightKg,
    heightCm,
    hrMax: num(fd, "hrMax"),
    hrRest: num(fd, "hrRest"),
    level: runner ? ((fd.get("level") as Level) ?? "principiante") : (prev?.level ?? "nuevo"),
    yearsRunning: runner ? (num(fd, "yearsRunning") ?? 0) : (prev?.yearsRunning ?? 0),
    weeklyKm: runner ? (num(fd, "weeklyKm") ?? 0) : (prev?.weeklyKm ?? 0),
    longestRunKm: runner ? (num(fd, "longestRunKm") ?? 0) : (prev?.longestRunKm ?? 0),
    recentRace: runner ? (raceDist && raceTime ? { distanceKm: raceDist, timeSec: raceTime } : undefined) : prev?.recentRace,
    daysPerWeek: availableDays.length,
    availableDays,
    longRunDay,
    strengthPerWeek: Math.round(Math.min(runner ? 4 : 6, Math.max(0, num(fd, "strengthPerWeek") ?? 1))),
    strengthStyle: fd.get("strengthStyle") === "grupos" ? "grupos" : runner ? "general" : prev?.strengthStyle,
    injuries: String(fd.get("injuries") ?? "").trim() || undefined,
    focus,
  };
  await updateDb((db) => {
    db.profile = profile;
  });
  // si cambia la disponibilidad, rehacer el plan sobre los nuevos días
  const db = await getDb();
  const sameSchedule =
    prev && availableDaysOf(prev).join() === availableDays.join() && prev.longRunDay === longRunDay && prev.strengthPerWeek === profile.strengthPerWeek && (prev.strengthStyle ?? "general") === (profile.strengthStyle ?? "general");
  if (db.plan && !sameSchedule) {
    await rebuildPlan(db);
    await scheduleAiAdapt();
    refresh();
    return { ok: true, message: await say("Perfil guardado. Plan reorganizado con tus nuevos días; la IA lo está ajustando.") };
  }
  refresh();
  return { ok: true, message: await say("Perfil guardado.") };
}

/** Actualiza los km/semana y la tirada más larga del perfil con la media real de las últimas 6 semanas. */
export async function syncProfileAverages(): Promise<void> {
  const today = todayLocal();
  await updateDb((db) => {
    const avg = profileAverages(db.activities, today);
    if (!db.profile || !avg) return;
    db.profile = { ...db.profile, weeklyKm: avg.weeklyKm, longestRunKm: avg.longestRunKm };
  });
  refresh();
}

export async function saveGoal(_: FormState, fd: FormData): Promise<FormState> {
  const raceId = String(fd.get("raceId") ?? "");
  const race = findRace(raceId || undefined);
  // carrera de Cruzando la Meta: se identifica para conservar su recorrido y cargarlo de su web
  const cmId = /^cm-\d+$/.test(raceId) ? raceId.slice(3) : undefined;
  const date = String(fd.get("date") ?? "");
  const distanceKm = num(fd, "distanceKm") ?? race?.distanceKm;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: await say("Indica la fecha de la carrera.") };
  if (diffDays(date, todayLocal()) < 3) return { error: await say("La fecha debe ser al menos dentro de 3 días.") };
  if (!distanceKm || distanceKm < 1 || distanceKm > 100) return { error: await say("Distancia no válida.") };
  const target = String(fd.get("targetTime") ?? "").trim();
  const targetTimeSec = target ? parseTime(target) : undefined;
  if (target && !targetTimeSec) return { error: await say("Tiempo objetivo con formato h:mm:ss o mm:ss.") };

  const goal: Goal = {
    raceId: race?.id ?? (cmId ? raceId : undefined),
    name: String(fd.get("name") ?? "").trim() || race?.name || `Carrera ${distanceKm} km`,
    distanceKm,
    date,
    targetTimeSec,
    elevationGainM: num(fd, "elevationGainM") ?? race?.elevationGainM,
    temperatureC: num(fd, "temperatureC") ?? race?.temperatureC,
  };
  await updateDb((db) => {
    // misma carrera (cambio de fecha u objetivo): se conserva el recorrido subido
    const prev = db.goal;
    const same = prev && (goal.raceId ? prev.raceId === goal.raceId : prev.name === goal.name);
    // otra carrera: el plan que había pasa a «Planes anteriores»
    if (!same) archivePlan(db);
    db.goal = same && prev.course ? { ...goal, course: prev.course } : goal;
  });
  // su recorrido (GPX, KMZ o KML), si lo publican: mapa, distancia y desnivel sin tener que subirlo
  if (cmId && !(await getDb()).goal?.course) {
    const cm = await findCmRace(cmId);
    const file = cm?.courseUrl ? await downloadCmCourse(cm.courseUrl).catch(() => undefined) : undefined;
    if (file) {
      try {
        const course = parseCourseFile(file.name, file.bytes);
        await updateDb((db) => {
          const g = db.goal;
          if (g && g.raceId === goal.raceId) db.goal = { ...g, course, elevationGainM: g.elevationGainM || course.elevationGainM };
        });
      } catch {
        // si no se entiende el archivo, se sigue sin recorrido (se puede subir a mano)
      }
    }
  }
  const db = await getDb();
  if (db.profile) {
    await rebuildPlan(db);
    await scheduleAiAdapt();
    refresh();
    redirect("/plan/actual");
  }
  refresh();
  return { ok: true, message: await say("Objetivo guardado. Completa tu perfil para generar el plan.") };
}

/** Usa el desnivel del recorrido subido para la carrera objetivo y rehace el plan (cambia el ritmo previsto). */
export async function applyCourseToPlan(): Promise<void> {
  await updateDb((db) => {
    const c = db.goal?.course;
    if (db.goal && c?.elevationGainM !== undefined) db.goal = { ...db.goal, elevationGainM: c.elevationGainM };
  });
  const db = await getDb();
  if (db.profile && db.goal) {
    await rebuildPlan(db);
    await scheduleAiAdapt();
  }
  refresh();
}

export async function removeCourse(): Promise<void> {
  await updateDb((db) => {
    if (db.goal) delete db.goal.course;
  });
  refresh();
}

const MAX_PAST_PLANS = 12;

/** Guarda el plan en marcha en «Planes anteriores» (con sus carreras secundarias) y lo quita. */
function archivePlan(db: Db) {
  if (!db.plan) return;
  const plan = db.plan;
  db.pastPlans = [
    { id: crypto.randomUUID().slice(0, 8), archivedAt: new Date().toISOString(), plan, races: (db.races ?? []).filter((r) => r.date <= plan.goal.date) },
    ...(db.pastPlans ?? []),
  ].slice(0, MAX_PAST_PLANS);
  db.plan = undefined;
}

export async function deletePastPlan(fd: FormData): Promise<void> {
  const id = String(fd.get("id") ?? "");
  await updateDb((db) => {
    db.pastPlans = (db.pastPlans ?? []).filter((p) => p.id !== id);
  });
  refresh();
  redirect("/plan");
}

async function rebuildPlan(db: Db): Promise<Plan | undefined> {
  if (!db.profile || !db.goal) return;
  const today = todayLocal();
  const stats = computeStats(db.activities, db.profile, today);
  const hasRecentData = stats.totals.avgWeeklyKm6 > 0;
  const longestRecent = Math.max(
    // ventana de 30 días, como el tope de pico por sesión (Frandsen 2025)
    ...db.activities.filter((a) => a.sport === "run" && diffDays(today, a.date) < 30).map((a) => a.distanceM / 1000),
    0,
  );
  // las carreras A son objetivos con su propio tramo; las B y C se meten luego dentro del plan
  const aGoals = (db.races ?? []).filter((r) => r.priority === "A" && r.date > today).map((r) => ({ name: r.name, distanceKm: r.distanceKm, date: r.date, targetTimeSec: r.targetTimeSec }));
  const plan = generateSeason({
    profile: db.profile,
    goal: db.goal,
    currentVdot: stats.vdot.vdot,
    // datos reales de Strava mandan sobre lo declarado en el perfil
    currentWeeklyKm: hasRecentData ? stats.totals.avgWeeklyKm6 : db.profile.weeklyKm,
    longestRecentKm: longestRecent || db.profile.longestRunKm,
    today,
  }, aGoals);
  // primero las carreras secundarias, para que lo que se mueva por días no disponibles las respete
  applyTuneUpRaces(plan, (db.races ?? []).filter((r) => r.priority !== "A"), today);
  applyBlockedDates(plan, db.unavailableDates ?? [], availableDaysOf(db.profile), today);
  // las sesiones de fuerza usan las rutinas del usuario (pierna en los huecos de pierna, superior en los de superior)
  applyStrengthRoutines(plan, routinesForPlan(db), today, doneStrength(db));
  plan.notes.push(`VDOT tomado de: ${stats.vdot.source}.`);
  if (hasRecentData) plan.notes.push(`Volumen de partida según tus actividades: ${stats.totals.avgWeeklyKm6.toFixed(0)} km/semana (media 6 semanas).`);
  // lo ya pasado del plan anterior se queda como estaba
  const weekStart = mondayOf(today);
  const doneThisWeek = db.activities.filter((a) => a.sport === "strength" && a.date >= weekStart && a.date < today).length;
  const merged = keepPastWeeks(db.plan, plan, today, { perWeek: db.profile.strengthPerWeek, doneThisWeek });
  await updateDb((d) => {
    d.plan = merged;
  });
  return merged;
}

export async function regeneratePlan(): Promise<FormState> {
  const db = await getDb();
  if (!db.profile) return { error: await say("Completa tu perfil para poder adaptar el plan.") };
  if (!db.goal) return { error: await say("Elige tu carrera objetivo para poder adaptar el plan.") };
  const before = db.plan;
  const plan = await rebuildPlan(db);
  if (!plan) return { error: await say("No se ha podido recalcular el plan.") };
  await scheduleAiAdapt();
  refresh();
  const { changedDays, kmBefore, kmAfter } = planChanges(before, plan, todayLocal());
  const parts: string[] = [];
  const vdotBefore = before && fmtNum(before.targetVdot, 1);
  if (vdotBefore && vdotBefore !== fmtNum(plan.targetVdot, 1)) parts.push(`VDOT objetivo ${vdotBefore} → ${fmtNum(plan.targetVdot, 1)}`);
  if (Math.round(kmBefore) !== Math.round(kmAfter)) parts.push(`${Math.round(kmBefore)} → ${Math.round(kmAfter)} km hasta la carrera`);
  if (changedDays) parts.push(`${changedDays} ${changedDays === 1 ? "día cambiado" : "días cambiados"}`);
  const ai = coachConfig().configured ? " La IA lo está ajustando: en un minuto verás sus cambios." : "";
  return {
    ok: true,
    message: parts.length ? `Plan recalculado: ${parts.join(" · ")}.${ai}` : `Tus datos no han cambiado: el plan sale igual.${ai}`,
    change: {
      kind: "recalc",
      days: changedDays,
      kmBefore: Math.round(kmBefore),
      kmAfter: Math.round(kmAfter),
      ...(before && Math.round(before.targetVdot * 10) !== Math.round(plan.targetVdot * 10) ? { vdotBefore: Math.round(before.targetVdot * 10) / 10, vdotAfter: Math.round(plan.targetVdot * 10) / 10 } : {}),
      ai: coachConfig().configured,
    },
  };
}

export async function adaptPlanWithAI(): Promise<FormState> {
  const r = await adaptWithAI(await requireUserId());
  refresh();
  return r.ok ? { ok: true } : { error: await say(r.message) }; // el resumen sale en la tarjeta (refresh) // los avisos del reajuste, en el idioma de cada uno (serverText.ts)
}

export async function loadDemo(): Promise<void> {
  const locale = await loginLocale();
  await updateDb((db) => {
    db.activities = [...db.activities.filter((a) => a.source !== "demo"), ...localizeDemo(generateDemoActivities(todayLocal()), locale)].sort((a, b) =>
      a.startLocal.localeCompare(b.startLocal),
    );
    db.profile ??= {
      name: "Atleta demo",
      sex: "male",
      age: 32,
      weightKg: 72,
      heightCm: 178,
      level: "intermedio",
      yearsRunning: 3,
      weeklyKm: 40,
      longestRunKm: 18,
      daysPerWeek: 5,
      longRunDay: 6,
      strengthPerWeek: 1,
    };
  });
  refresh();
}

export async function clearDemo(): Promise<void> {
  await updateDb((db) => {
    db.activities = db.activities.filter((a) => a.source !== "demo");
  });
  refresh();
}

/** Termina el plan en marcha: pasa a «Planes anteriores». */
export async function clearPlan(): Promise<void> {
  await updateDb((db) => {
    archivePlan(db);
    db.goal = undefined;
  });
  refresh();
  redirect("/plan");
}

// ---------- Carreras secundarias de la temporada ----------

export async function addTuneUpRace(_: FormState, fd: FormData): Promise<FormState> {
  const today = todayLocal();
  const date = String(fd.get("date") ?? "");
  const distanceKm = num(fd, "distanceKm");
  const priority: TuneUpRace["priority"] = fd.get("priority") === "C" ? "C" : fd.get("priority") === "A" ? "A" : "B";
  const target = String(fd.get("targetTime") ?? "").trim();
  const targetTimeSec = target ? parseTime(target) : undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= today) return { error: await say("Indica una fecha a partir de mañana.") };
  if (!distanceKm || distanceKm < 1 || distanceKm > 100) return { error: await say("Distancia no válida.") };
  if (target && !targetTimeSec) return { error: await say("Tiempo objetivo con formato h:mm:ss o mm:ss.") };
  const db = await getDb();
  if (!db.goal) return { error: await say("Primero elige la carrera principal.") };
  // un objetivo A puede ir antes o después de la principal; las B y C, antes del último objetivo
  const lastA = [db.goal.date, ...(db.races ?? []).filter((r) => r.priority === "A").map((r) => r.date)].sort().at(-1)!;
  if (date === db.goal.date) return { error: await say("Ese día ya es la carrera principal.") };
  if (priority === "A" && diffDays(date, today) > 730) return { error: await say("Como mucho dentro de dos años.") };
  if (priority !== "A" && date >= lastA) return { error: `${await say("Tiene que ser antes de tu último objetivo, o márcala como objetivo A.")} (${lastA})` };
  if ((db.races ?? []).some((r) => r.date === date)) return { error: await say("Ya hay otra carrera ese día.") };
  if ((db.races ?? []).filter((r) => r.date >= today).length >= 8) return { error: await say("Como máximo 8 carreras secundarias.") };

  await updateDb((d) => {
    d.races = [
      ...(d.races ?? []),
      { id: crypto.randomUUID().slice(0, 8), name: String(fd.get("name") ?? "").trim().slice(0, 80) || `Carrera ${distanceKm} km`, distanceKm, date, priority, targetTimeSec },
    ].sort((a, b) => a.date.localeCompare(b.date));
  });
  await rebuildPlan(await getDb());
  await scheduleAiAdapt();
  refresh();
  return { ok: true, message: await say("Carrera añadida. El plan se ha reorganizado a su alrededor.") };
}

export async function removeTuneUpRace(fd: FormData): Promise<void> {
  const id = String(fd.get("id") ?? "");
  await updateDb((db) => {
    db.races = (db.races ?? []).filter((r) => r.id !== id);
  });
  await rebuildPlan(await getDb());
  await scheduleAiAdapt();
  refresh();
}

// ---------- Salud del iPhone (atajo) ----------

export interface HealthKeyState extends FormState {
  token?: string;
}

/** Crea la clave del atajo (la anterior deja de valer). Se enseña una sola vez. */
export async function newHealthKey(): Promise<HealthKeyState> {
  const token = await createHealthToken(await requireUserId());
  refresh();
  return { ok: true, token };
}

/** Datos de Health Connect que manda la app de Android (con la sesión: no hace falta la clave del atajo). */
export async function saveHealthFromApp(body: unknown): Promise<FormState> {
  if (JSON.stringify(body ?? null).length > 200_000) return { error: await say("Demasiados datos.") };
  const today = todayMadrid();
  const parsed = parseHealthPayload(body, today);
  if ("error" in parsed) return { error: parsed.error };
  await updateDb((db) => {
    db.health = mergeHealth(db.health ?? [], parsed.days, today);
    db.healthConnectAt = new Date().toISOString();
  });
  refresh();
  return { ok: true, message: parsed.days.length === 1 ? await say("1 día guardado.") : await sayWith("{n} días guardados.", { n: parsed.days.length }) };
}

export async function revokeHealthKey(): Promise<void> {
  await revokeHealthToken(await requireUserId());
  refresh();
}

// ---------- Calendario suscrito ----------

export interface CalendarLinkState extends FormState {
  url?: string;
}

/** Crea el enlace para suscribirse al plan desde la app Calendario (el anterior deja de valer). Se enseña una sola vez. */
export async function newCalendarLink(): Promise<CalendarLinkState> {
  const token = await createCalendarToken(await requireUserId());
  refresh();
  return { ok: true, url: `${appUrl()}/api/calendario/${token}.ics` };
}

export async function revokeCalendarLink(): Promise<void> {
  await revokeCalendarToken(await requireUserId());
  refresh();
}

// ---------- Disponibilidad puntual ----------

/** Marca un día o rango como no disponible: mueve las sesiones afectadas y la IA rehace la rutina. */
export async function markUnavailable(_: FormState, fd: FormData): Promise<FormState> {
  const from = String(fd.get("from") ?? "");
  const to = String(fd.get("to") ?? "") || from;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return { error: await say("Revisa las fechas.") };
  if (diffDays(to, from) > 60) return { error: await say("Como máximo 60 días seguidos.") };
  if (from < todayLocal()) return { error: await say("Elige hoy o un día que no haya pasado.") };
  const dates: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) dates.push(d);
  return markUnavailableDates(dates);
}

/** Marca días sueltos sin poder entrenar (p. ej. los que dijo en el chat): las sesiones se mueven a sus días libres. */
export async function markUnavailableDates(list: string[]): Promise<FormState> {
  const today = todayLocal();
  const dates = [...new Set(list)].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Math.abs(diffDays(d, today)) <= 60).sort();
  if (!dates.length) return { error: await say("Revisa las fechas.") };
  let moved = 0;
  let dropped = 0;
  await updateDb((db) => {
    db.lastSkip = { at: new Date().toISOString(), dates, plan: db.plan && structuredClone(db.plan), unavailableDates: db.unavailableDates };
    db.unavailableDates = [...new Set([...(db.unavailableDates ?? []), ...dates])].filter((d) => diffDays(today, d) <= 30).sort();
    if (db.plan && db.profile) ({ moved, dropped } = applyBlockedDates(db.plan, db.unavailableDates, availableDaysOf(db.profile), today));
  });
  await scheduleAiAdapt();
  refresh();
  const parts = [await say("Anotado.")];
  if (moved) parts.push(await sayWith("Sesiones movidas: {n}.", { n: moved }));
  if (dropped) parts.push(await sayWith("Sesiones quitadas: {n}.", { n: dropped }));
  if (coachConfig().configured) parts.push(await say("La IA está rehaciendo tu rutina."));
  return { ok: true, message: parts.join(" ") };
}

/** «Cambiar de día»: pasa una sesión a otro día de la próxima semana (si ya hay otra, se intercambian). Se puede deshacer. */
export async function moveSessionDay(_: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get("session") ?? "");
  const to = String(fd.get("to") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(to)) return { error: await say("Elige un día.") };
  const today = todayLocal();
  // se asigna dentro de updateDb: el tipo, explícito (si no, TypeScript lo deja en el valor inicial)
  let result = { error: await say("No tienes plan.") } as ReturnType<typeof moveSession>;
  let title = "";
  let from = "";
  await updateDb((db) => {
    if (!db.plan) return;
    const before = structuredClone(db.plan);
    const s = db.plan.weeks.flatMap((w) => w.sessions).find((x) => x.id === id);
    title = s?.title ?? "";
    from = s?.date ?? "";
    result = moveSession(db.plan, id, to, today);
    if ("error" in result) return;
    db.lastSkip = { at: new Date().toISOString(), dates: [from], plan: before, unavailableDates: db.unavailableDates, move: { title, from, to } };
  });
  if ("error" in result) return { error: await say(result.error) };
  refresh();
  // en el idioma de cada uno: los nombres de las sesiones y los días también
  const locale = await loginLocale();
  const name = (t: string) => planText(t, locale);
  const vars = { sesion: name(title), dia: weekdayDate(to, locale), otras: result.swapped.map((x) => `«${name(x.title)}»`).join(", "), dia2: weekdayDate(from, locale) };
  const msg = result.swapped.length ? await sayWith("«{sesion}», al {dia}, y {otras} pasa al {dia2}.", vars) : await sayWith("«{sesion}», al {dia}.", vars);
  const warn = result.clash ? await sayWith("Quedan seguidas «{a}» y «{b}», dos sesiones fuertes: tómate la segunda con calma o cambia otra.", { a: name(result.clash[0]), b: name(result.clash[1]) }) : "";
  return { ok: true, message: warn ? `${msg} ${warn}` : msg };
}

/** «Hoy no puedo» / «No puedo ese día»: marca el día de una sesión de hoy o futura como no disponible (los pasados ya no). */
export async function skipSession(fd: FormData): Promise<void> {
  const date = String(fd.get("date") ?? "");
  if (date < todayLocal()) return;
  const f = new FormData();
  f.set("from", date);
  await markUnavailable({}, f);
}

/** Deshace el último «no puedo ese día» o «cambiar de día»: vuelven el plan y los días tal como estaban. */
export async function undoSkip(): Promise<void> {
  await updateDb((db) => {
    const last = db.lastSkip;
    if (!last) return;
    if (last.plan && db.plan?.createdAt === last.plan.createdAt) db.plan = last.plan;
    db.unavailableDates = last.unavailableDates;
    db.lastSkip = undefined;
  });
  refresh();
}

/** «Vuelvo a estar disponible»: quita el día y rehace el plan para que vuelvan las sesiones que se movieron o quitaron. */
export async function clearUnavailable(fd: FormData): Promise<void> {
  const date = String(fd.get("date") ?? "");
  await updateDb((db) => {
    db.unavailableDates = (db.unavailableDates ?? []).filter((d) => d !== date);
    db.lastSkip = undefined;
  });
  const db = await getDb();
  if (db.plan) {
    await rebuildPlan(db);
    await scheduleAiAdapt();
  }
  refresh();
}

// ---------- Registro manual de actividades ----------

const SPORTS = ["run", "ride", "swim", "walk", "strength", "other"] as const;
const FEELS: Feel[] = ["muy_facil", "facil", "bien", "duro", "muy_duro"];

export async function saveActivity(_: FormState, fd: FormData): Promise<FormState> {
  const date = String(fd.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: await say("Indica la fecha.") };
  if (date > todayLocal()) return { error: await say("La fecha no puede ser futura.") };
  const sport = String(fd.get("sport") ?? "run") as (typeof SPORTS)[number];
  if (!SPORTS.includes(sport)) return { error: await say("Deporte no válido.") };
  const distanceKm = num(fd, "distanceKm") ?? 0;
  if (distanceKm < 0 || distanceKm > 400) return { error: await say("Distancia no válida.") };
  // tiempo en movimiento; si no se indica, a partir del ritmo medio y la distancia
  const paceSec = parsePace(String(fd.get("pace") ?? ""));
  const typedSec = parseTime(String(fd.get("duration") ?? ""));
  const durationSec = typedSec ?? (paceSec && distanceKm > 0 ? Math.round(paceSec * distanceKm) : undefined);
  if (!durationSec || durationSec < 60 || durationSec > 24 * 3600)
    return { error: await say("Indica el tiempo en movimiento (h:mm:ss o mm:ss, mínimo 1 minuto) o la distancia y el ritmo medio.") };
  if (sport === "run" && distanceKm > 0 && durationSec / distanceKm < 150) return { error: await say("Ese ritmo es más rápido que 2:30 /km: revisa distancia y tiempo.") };
  const avgHr = num(fd, "avgHr");
  if (avgHr !== undefined && (avgHr < 40 || avgHr > 230)) return { error: await say("FC media fuera de rango (40-230).") };
  const maxHr = num(fd, "maxHr");
  if (maxHr !== undefined && (maxHr < 40 || maxHr > 240)) return { error: await say("FC máxima fuera de rango.") };
  const steps = num(fd, "steps");
  if (steps !== undefined && (steps < 0 || steps > 200_000)) return { error: await say("Pasos fuera de rango.") };
  const maxAltitudeM = num(fd, "maxAltitudeM");
  if (maxAltitudeM !== undefined && (maxAltitudeM < -500 || maxAltitudeM > 9000)) return { error: await say("Altitud máxima fuera de rango.") };
  // sin cadencia del reloj, se saca de los pasos: pasos por minuto en movimiento
  const stepCadence = steps && (sport === "run" || sport === "walk") ? Math.round(steps / (durationSec / 60)) : undefined;
  const avgCadence = num(fd, "avgCadence") ?? (stepCadence && stepCadence >= 30 && stepCadence <= 260 ? stepCadence : undefined);
  const rpe = num(fd, "rpe");
  const time = String(fd.get("time") ?? "07:00") || "07:00";
  const existingId = String(fd.get("id") ?? "") || undefined;
  const sessionId = String(fd.get("sessionId") ?? "") || undefined;
  const label: Record<string, string> = { run: "Carrera", ride: "Bici", swim: "Natación", walk: "Caminata", strength: "Fuerza", other: "Entrenamiento" };
  // solo se puede añadir a amigos
  const friendIds = new Set((await getFriends(await requireUserId())).map((f) => f.id));
  const withIds = [...new Set(fd.getAll("with").map(String))].filter((x) => friendIds.has(x));

  const id = existingId ?? `manual-${Date.now().toString(36)}`;
  // foto del entreno: llega ya reducida desde el navegador
  const photoRaw = String(fd.get("photo") ?? "");
  const photo = photoRaw ? jpegFromDataUrl(photoRaw, MAX_PHOTO) : undefined;
  if (photoRaw && !photo) return { error: await say("La foto no es válida o es demasiado grande.") };
  const uid = await requireUserId();
  if (photo) await putImage(photoKey(uid, id), photo);
  else if (fd.get("removePhoto")) await deleteImage(photoKey(uid, id));
  await updateDb((db) => {
    const prev = db.activities.find((a) => a.id === id);
    const act = {
      ...prev,
      id,
      source: prev?.source ?? ("manual" as const),
      name: String(fd.get("name") ?? "").trim() || label[sport],
      sport,
      sportRaw: prev?.sportRaw ?? sport,
      date,
      startLocal: `${date}T${/^\d{2}:\d{2}$/.test(time) ? time : "07:00"}:00`,
      distanceM: Math.round(distanceKm * 1000),
      movingSec: durationSec,
      elapsedSec: Math.max(durationSec, prev?.elapsedSec ?? 0),
      elevationGainM: num(fd, "elevationGainM") ?? 0,
      avgHr,
      maxHr,
      avgCadence,
      steps: steps || undefined,
      maxAltitudeM,
      rpe: rpe && rpe >= 1 && rpe <= 10 ? rpe : undefined,
      feel: FEELS.find((f) => f === fd.get("feel")),
      feelings: String(fd.get("feelings") ?? "").trim().slice(0, 1000) || undefined,
      notes: String(fd.get("notes") ?? "").trim() || undefined,
      sessionId,
      with: withIds.length ? withIds : undefined,
      photoAt: photo ? new Date().toISOString() : fd.get("removePhoto") ? undefined : prev?.photoAt,
    };
    db.activities = [...db.activities.filter((a) => a.id !== id), act].sort((a, b) => a.startLocal.localeCompare(b.startLocal));
  });
  await scheduleAiAdapt();
  // nuevo: volver con el formulario limpio para no registrarlo dos veces
  refresh();
  await markCelebration(sport);
  if (!existingId) redirect(sessionId ? "/plan/actual?registrado=1" : `/registrar?guardado=${encodeURIComponent(id)}`);
  return { ok: true, message: await say("Entreno actualizado.") };
}

const MAX_PHOTO = 900_000;
// 4 h a un punto por segundo
const MAX_GPS_POINTS = 15_000;

/** Guarda una carrera grabada con el GPS del móvil: distancia, tiempo y desnivel se recalculan aquí con los mismos puntos. */
export async function saveRecordedRun(input: { sport?: string; name?: string; startLocal?: string; points?: unknown; rpe?: number; feel?: string; feelings?: string }): Promise<FormState> {
  const sport = (["run", "walk", "ride"] as const).find((x) => x === input.sport) ?? "run";
  const startLocal = String(input.startLocal ?? "");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(startLocal) || startLocal.slice(0, 10) > todayLocal()) return { error: await say("Fecha de la carrera no válida.") };
  const raw = Array.isArray(input.points) ? input.points.slice(0, MAX_GPS_POINTS) : [];
  const points: GpsPoint[] = [];
  for (const r of raw) {
    const o = (r ?? {}) as Record<string, unknown>;
    const p: GpsPoint = { t: Number(o.t), lat: Number(o.lat), lon: Number(o.lon) };
    if (Number.isFinite(Number(o.alt)) && o.alt !== null) p.alt = Number(o.alt);
    if (Number.isFinite(Number(o.acc)) && o.acc !== null) p.acc = Number(o.acc);
    if (o.b) p.b = 1;
    if (Number.isFinite(p.t) && acceptPoint(points.at(-1), p)) points.push(p);
  }
  const stats = trackStats(points);
  if (stats.distanceM < 100 || stats.movingSec < 60) return { error: await say("La grabación es demasiado corta para guardarla (menos de 100 m o de 1 minuto).") };
  const elapsedSec = Math.round((points.at(-1)!.t - points[0].t) / 1000);
  const rpe = Number(input.rpe);
  const label = { run: "Carrera", walk: "Caminata", ride: "Bici" }[sport];
  const id = `gps-${Date.now().toString(36)}`;
  const stream = streamFromPoints(points);
  await updateDb((db) => {
    db.activities = [
      ...db.activities,
      {
        id,
        source: "manual" as const,
        name: String(input.name ?? "").trim().slice(0, 80) || `${label} con GPS`,
        sport,
        sportRaw: sport,
        date: startLocal.slice(0, 10),
        startLocal,
        distanceM: Math.round(stats.distanceM),
        movingSec: stats.movingSec,
        elapsedSec: Math.max(stats.movingSec, elapsedSec),
        elevationGainM: stats.elevationGainM,
        maxAltitudeM: points.some((p) => p.alt !== undefined) ? Math.round(Math.max(...points.map((p) => p.alt ?? -Infinity))) : undefined,
        rpe: rpe >= 1 && rpe <= 10 ? Math.round(rpe) : undefined,
        feel: FEELS.find((f) => f === input.feel),
        feelings: String(input.feelings ?? "").trim().slice(0, 1000) || undefined,
        route: routeFromPoints(points),
        efforts: stream && sport === "run" ? bestEfforts(stream) : undefined,
      },
    ].sort((a, b) => a.startLocal.localeCompare(b.startLocal));
  });
  if (stream) await putStream(await requireUserId(), id, stream);
  await scheduleAiAdapt();
  await markCelebration(sport);
  refresh();
  redirect(`/actividad/${id}`);
}

/** Pone, cambia (`dataUrl`) o quita (null) la foto de un entreno propio. */
export async function setActivityPhoto(id: string, dataUrl: string | null): Promise<FormState> {
  const uid = await requireUserId();
  const photo = dataUrl === null ? undefined : jpegFromDataUrl(dataUrl, MAX_PHOTO);
  if (dataUrl !== null && !photo) return { error: await say("La foto no es válida o es demasiado grande.") };
  if (!(await getDb()).activities.some((a) => a.id === id)) return { error: await say("No existe ese entreno.") };
  if (photo) await putImage(photoKey(uid, id), photo);
  else await deleteImage(photoKey(uid, id));
  await updateDb((db) => {
    const a = db.activities.find((x) => x.id === id);
    if (a) a.photoAt = photo ? new Date().toISOString() : undefined;
  });
  refresh();
  return { ok: true };
}

/** Añade a mis entrenos la sesión en la que me ha incluido un amigo (copia distancia, tiempo, desnivel y recorrido). */
export async function copySharedActivity(fd: FormData): Promise<void> {
  const uid = await requireUserId();
  const ownerId = String(fd.get("owner") ?? "");
  const actId = String(fd.get("id") ?? "");
  if (!(await areFriends(uid, ownerId))) return;
  const src = (await getDb(ownerId)).activities.find((a) => a.id === actId);
  if (!src?.with?.includes(uid)) return;
  const sharedFrom = `${ownerId}:${actId}`;
  let copied = false;
  await updateDb((db) => {
    copied = false; // la escritura puede reintentarse
    if (db.activities.some((a) => a.sharedFrom === sharedFrom)) return;
    copied = true;
    db.activities = [
      ...db.activities,
      {
        id: `shared-${Date.now().toString(36)}`,
        source: "manual" as const,
        name: src.name,
        sport: src.sport,
        sportRaw: src.sportRaw,
        date: src.date,
        startLocal: src.startLocal,
        distanceM: src.distanceM,
        movingSec: src.movingSec,
        elapsedSec: src.elapsedSec,
        elevationGainM: src.elevationGainM,
        maxAltitudeM: src.maxAltitudeM,
        route: src.route,
        // el pulso, el RPE y las sensaciones son de cada uno: se rellenan al editarla
        with: [ownerId],
        sharedFrom,
      },
    ].sort((a, b) => a.startLocal.localeCompare(b.startLocal));
  });
  if (copied) await markCelebration(src.sport);
  await scheduleAiAdapt();
  refresh();
}

/** Descarta una sesión compartida sin añadirla. */
export async function dismissSharedActivity(fd: FormData): Promise<void> {
  const sharedFrom = `${String(fd.get("owner") ?? "")}:${String(fd.get("id") ?? "")}`;
  await updateDb((db) => {
    db.dismissedShared = [...new Set([...(db.dismissedShared ?? []), sharedFrom])].slice(-200);
  });
  refresh();
}

export async function deleteActivity(fd: FormData): Promise<void> {
  const id = String(fd.get("id") ?? "");
  await updateDb((db) => {
    const gone = db.activities.find((a) => a.id === id);
    db.activities = db.activities.filter((a) => a.id !== id);
    // si era fuerza, lo que queda de la semana se vuelve a colocar sin él
    if (gone?.workout && db.plan) applyStrengthRoutines(db.plan, routinesForPlan(db), todayLocal(), doneStrength(db));
  });
  const uid = await requireUserId();
  await Promise.all([deleteImage(photoKey(uid, id)), deleteStream(uid, id)]);
  // la vuelta a la página de antes la hace el botón (DeleteActivityButton), que sabe de dónde se venía
  refresh();
}

/** Tras guardar desde una ruta de API (importar, recorrido de la carrera): fuera las páginas guardadas en el navegador. */
export async function refreshViews(): Promise<void> {
  updateTag(VIEW_TAG);
  refresh();
}

/** Al abrir el plan (components/AutoAdapt): si quedaron sesiones sin hacer, la IA reprograma en segundo plano (máx. 1 vez al día). */
export async function checkMissedSessions(): Promise<void> {
  if (!coachConfig().configured) return;
  const uid = await requireUserId();
  after(() => adaptIfMissed(uid));
}
