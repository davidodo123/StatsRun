import "server-only";
// Entrenador IA (OpenRouter): reajusta y reprograma las sesiones de los próximos días (carrera y fuerza)
// a partir de las actividades registradas, la carga, el cumplimiento y la disponibilidad del atleta.
// El planificador determinista sigue mandando en la estructura (fases, volumen semanal);
// la IA reescribe, mueve o quita sesiones existentes dentro de límites seguros.
import { readDbNow, updateDb } from "./db";
import { aiLeft, aiLimitMessage, countAiUse } from "./aiPlan";
import { isAiUnlimited } from "./auth";
import { computeStats } from "./engine/stats";
import { availableDaysOf, isHardSession, matchPlan, recoveryDaysAfter } from "./engine/planner";
import { trainingPaces } from "./engine/physiology";
import { PHASE_LABEL, assessReadiness, type Readiness } from "./engine/readiness";
import { WEEKDAYS, addDays, diffDays, todayLocal, weekday } from "./dates";
import type { Db, PlannedSession, SessionType, Workout } from "./types";
import { findExercise } from "./strength/catalog";
import { MUSCLE_LABEL } from "./strength/labels";
import { routinesForPlan } from "./strength/routinePlan";
import { workoutSets, workoutVolume } from "./strength/workouts";
import { EXAMPLES_RULE, PREFERENCES_RULE, preferencesFor, ratedExamples } from "./aiMemory";
import { STUDY_RULE, studyFor } from "./knowledge";

const API = "https://openrouter.ai/api/v1/chat/completions";
const HORIZON_DAYS = 14;

/** Instrucciones en español y respuesta en el idioma de la app del atleta (lo que añade al final del prompt). */
export function withLanguage(system: string, lang?: string): string {
  const name = { en: "inglés", ca: "catalán", pt: "portugués de Portugal", fr: "francés" }[lang ?? ""];
  // los modelos gratis escribían sin tildes («Diagnostico», «sesion»)
  return name ? `${system}

IMPORTANTE: el atleta usa la app en ${name}. Escribe todo lo que lee (textos, títulos, descripciones, pasos y nombres) en ${name}, con su ortografía y acentos correctos.` : `${system}

IMPORTANTE: escribe con buena ortografía, con todas las tildes y eñes («sesión», «día», «más», «está»).`;
}

// Modelos gratis de OpenRouter (sin saldo): si el primero está saturado, OpenRouter pasa al siguiente.
// Cupo de la cuenta: 50 peticiones al día entre todos (1.000 si alguna vez se recargan 10 $)
const FREE_MODELS = "nvidia/nemotron-3.5-super-vl:free,google/gemma-4-31b-it:free,google/gemma-4-26b-a4b-it:free";

export function coachConfig() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || FREE_MODELS;
  return { apiKey, model, configured: Boolean(apiKey) };
}

/** Modelo para crear rutinas de fuerza (se cambia en OPENROUTER_STRENGTH_MODEL; puede ser uno de pago más capaz). */
export const strengthModel = () => process.env.OPENROUTER_STRENGTH_MODEL || FREE_MODELS;

/** Nombre para enseñar: el primer modelo de la lista, sin «:free». */
export const modelName = (model: string) => model.split(",")[0].trim().replace(/:free$/, "");

/** Llamada a OpenRouter que devuelve el primer objeto JSON de la respuesta. */
// sin «max_tokens», OpenRouter reserva el máximo del modelo (16 k) y con poco saldo responde 402
export async function chatJson<T>(system: string, user: string, temperature = 0.4, modelOverride?: string, maxTokens = 3500): Promise<T> {
  const { model: defaultModel } = coachConfig();
  const models = (modelOverride ?? defaultModel).split(",").map((m) => m.trim()).filter(Boolean);
  try {
    return await chatJsonOnce<T>(models, system, user, temperature, maxTokens);
  } catch (e) {
    // a veces el modelo gratis contesta sin JSON (o roto): un segundo intento empezando por el siguiente de la lista
    const noJson = e instanceof SyntaxError || (e as Error).message === "La IA no devolvió JSON.";
    if (!noJson || models.length < 2) throw e;
    return chatJsonOnce<T>([...models.slice(1), models[0]], system, user, temperature, maxTokens);
  }
}

async function chatJsonOnce<T>(models: string[], system: string, user: string, temperature: number, maxTokens: number): Promise<T> {
  const { apiKey } = coachConfig();
  const res = await fetch(API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.APP_URL ?? "http://localhost:3000",
      "X-Title": "StatsRun",
    },
    body: JSON.stringify({
      ...(models.length > 1 ? { models } : { model: models[0] }),
      temperature,
      max_tokens: maxTokens,
      // los modelos gratis «piensan» antes de responder y se comían todo max_tokens sin llegar al JSON
      reasoning: { enabled: false },
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(150_000),
  });
  // sin saldo (402) o modelos gratis saturados o sin cupo del día (429)
  if (res.status === 402 || res.status === 429) {
    console.error(`OpenRouter ${res.status} (${models.join(", ")}):`, (await res.text()).slice(0, 300));
    throw new Error("NO_CREDITS");
  }
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  const content: string = json.choices?.[0]?.message?.content ?? "";
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("La IA no devolvió JSON.");
  return JSON.parse(content.slice(start, end + 1)) as T;
}

// ---------------- Reajuste del plan ----------------

const TYPES: SessionType[] = [
  "easy", "recovery", "long", "tempo", "intervals", "repetitions", "marathon_pace",
  "race_pace", "hills", "fartlek", "strides", "run_walk", "strength",
];

interface AiSession {
  id: string;
  date?: string;
  remove?: boolean;
  type?: string;
  title?: string;
  description?: string;
  steps?: string[];
  distanceKm?: number;
  durationMin?: number;
  reason?: string;
  rutina?: string; // otra rutina suya para esa sesión de fuerza (solo si la pidió)
}

interface AiResponse {
  summary?: string;
  sessions?: AiSession[];
}

const SYSTEM = `Eres un entrenador de running y fuerza titulado. Reajustas y reprogramas un plan existente según los datos reales, las sensaciones y la disponibilidad del atleta.

DIAGNÓSTICO (manda): "diagnostico" lo calcula la app y NO puedes contradecirlo.
- "progresar": sube como mucho un escalón en las sesiones de calidad (ritmo algo más rápido dentro del rango, una repetición más o +5-10 % de distancia), nunca todo a la vez.
- "mantener": misma carga; puedes afinar el contenido, pero no subir volumen ni intensidad.
- "descargar": semana de descarga por fatiga acumulada. Quita ~40 % del volumen de los próximos 7 días acortando sesiones; mantén algo de ritmo en sesiones cortas (p. ej. 4 × 3′ a umbral en lugar de 6), sin series al límite; fuerza con 1-2 series menos y lejos del fallo.
- "recuperar": hay molestias. Nada de calidad ni cuestas en los próximos días: rodaje suave corto, bici/elíptica o descanso; en fuerza no cargues la zona dolorida. Si la molestia dura más de una o dos semanas, recomienda ir al fisio.
  Semáforo de dolor (0-10) para volver a correr: 0-2 sigue el plan; 3-4 que no empeora, haz la sesión pero no subas la siguiente; 5 o más, dolor que empeora corriendo, que cambia la zancada o que sigue al día siguiente → para y vuelve un paso atrás.
  Si "sintomasEnfermedad" es true: con fiebre, malestar general o síntomas en el pecho, descanso hasta 24 h sin fiebre; con solo mocos o garganta, como mucho rodaje muy suave y corto. Después, vuelve de forma gradual.
Explica el diagnóstico en "summary" con palabras sencillas (p. ej. "Estás en fase de alarma tras subir la carga…").

PRINCIPIOS:
- Selye (síndrome general de adaptación): estímulo → fatiga (alarma) → adaptación si hay descanso; si se encadena carga sin recuperar, agotamiento. La mejora aparece al disipar la fatiga, no durante ella.
- Banister: rendimiento = forma − fatiga. La fatiga se va antes que la forma; por eso las descargas funcionan.
- Distribución de intensidad: ~80 % del tiempo suave (conversacional) y ~20 % de calidad. Los rodajes suaves, suaves de verdad. Para corredores populares sirve tanto la polarizada como la piramidal (algo de umbral/tempo); lo clave es que lo suave sea suave.
- Pico de una sola sesión (Frandsen 2025): ninguna sesión más de un 10 % por encima de la tirada más larga de los últimos 30 días ("distanciaMaxSesionKm"). Si una sesión planificada lo supera, acórtala hasta ese tope y explícalo.
- Progresión semanal: sube el volumen poco a poco; subir más de un 30 % en una semana se asocia a más lesiones.
- Afinamiento (últimas 1-3 semanas antes de la carrera): baja el volumen un 40-60 % de forma progresiva, pero mantén la intensidad y la frecuencia (series cortas a ritmo de carrera). No quites todas las sesiones de calidad.
- Nunca dos sesiones duras (larga, tempo, series, cuestas, fartlek, ritmo carrera) en días consecutivos.
- Carreras secundarias ("carrerasSecundarias", ya están en el plan y no se tocan): ni calidad ni fuerza el día antes. Las B se compiten a tope: sin series los 2-3 días previos y solo rodajes suaves los "diasSuavesDespues" días siguientes. Las C se corren como entreno de calidad: cuentan como la sesión dura de esa semana.
- Haz lo mínimo que haga progresar; sube solo si se recupera bien y se ha estancado o le sobra. Más no es siempre mejor.
- Flexibilidad: si se pierde una sesión, se sigue por donde iba; no se recupera todo ni se acumula. Si una sesión era clave, recolócala o sustituye un rodaje cercano por una versión reducida.
- El estrés de fuera (sueño, trabajo, exámenes) también es carga: con mal descanso, prioriza lo suave.
- "pasosYCaloriasUltimos7Dias" (Salud del iPhone) es la actividad fuera de los entrenos: días de muchos pasos (más de ~15.000, p. ej. de pie en el trabajo o de viaje) también cansan las piernas; si coinciden antes de una sesión dura o de la tirada larga, menciónalo y no subas la carga.
- "recuperacionSalud" (si viene): sueño, pulso en reposo y VFC frente a su línea base de 30 días. Ya cuentan en el diagnóstico; menciónalos con sus números cuando expliquen el veredicto («duermes 5,8 h de media», «el pulso en reposo va 6 ppm por encima de lo normal»). Una VFC baja un solo día no significa nada: lo que cuenta es la media de 7 días.

FUERZA ("strength", distanceKm 0) para corredores:
- 1-3 sesiones/semana según "fuerzaPorSemana" (1 en afinamiento). Cada sesión trae "tipoFuerza": "pierna" (fuerza pesada de pierna), "posterior" (cadena posterior + pliometría), "superior" (tren superior y core) o "completo". Con fuerza por grupos: "pecho", "espalda", "hombro" (tren superior, no cargan las piernas) y "pierna" en un día sin correr: no pongas carrera ese día.
- Si la sesión trae "rutina", es una rutina del propio atleta (sus ejercicios están en "rutinasDeFuerza"): respeta sus ejercicios. Puedes quitar series (descarga, fatiga) o quitar saltos (molestias), pero no la sustituyas por otra rutina ni inventes ejercicios, salvo que lo pida en "peticionDelAtleta": entonces pon en esa sesión "rutina": "<nombre exacto de una de rutinasDeFuerza>". Nunca cambies una sesión de tren superior por una de pierna ni al revés.
- Tren superior y core no cansan las piernas: no interfieren con la carrera y pueden ir cualquier día. La de pierna y la posterior sí: nunca el día antes de la tirada larga o de una sesión clave.
- Mira "fuerza" en las actividades recientes (músculos, series, volumen): tras una sesión pesada de pierna (cuádriceps, isquios, glúteos), el día siguiente no pongas calidad ni tirada larga; si fue de tren superior, sigue con normalidad.
- Multiarticulares (sentadilla o búlgara, peso muerto rumano, hip thrust, step-up), gemelo y sóleo, core antirrotación.
- Intensidad por RPE/RIR: series a RPE 6-8 (2-4 repeticiones en reserva). Sin fallo en los multiarticulares; el fallo, solo en aislamiento y al final.
- Base: 3 × 8-12 a RPE 7. Construcción: fuerza pesada 3-4 × 4-6 a RPE 7-8 + pliometría corta (mejora la economía de carrera). Específico: mantenimiento 2 × 5-6. Afinamiento: activación.
- Progresión doble: primero repeticiones dentro del rango, luego más peso.
- Interferencia: la fuerza, mejor el mismo día que la sesión dura (después de correr o 6 h más tarde), para que los días suaves sigan siendo suaves; nunca el día antes de la tirada larga o de una sesión clave.

REGLAS:
- Solo puedes tocar las sesiones de "sesionesAAjustar" (mismo "id"). No inventes ids.
- Puedes cambiar la fecha de una sesión ("date"), pero SOLO a una de "fechasLibres" y nunca la de una sesión con "cambiadaPorElAtleta": ese día lo eligió él. Nunca dos sesiones de carrera el mismo día ni dos de fuerza el mismo día (fuerza + carrera el mismo día sí).
- Solo puedes quitar una sesión ({"id","remove":true}) si el diagnóstico es "descargar" o "recuperar". Con "progresar" o "mantener" NO quites ninguna: el atleta quiere entrenar todos sus días; si hay que bajar carga, acorta la sesión (menos km o minutos) o hazla más suave.
- Las SENSACIONES ("sensacion", "comoSeSintio") comparadas con "sesionPlanificada" explican el diagnóstico: cítalas en "summary" (ej.: "Como el jueves las series se te hicieron fáciles…").
- "desacoplePct" (desacople aeróbico de las tiradas largas): < 5 % buena base aeróbica; 5-10 % mejorable; > 10 % la base aún no aguanta esa duración, así que no alargues la tirada larga y mete más rodaje suave. Con desnivel o calor sube solo, sin ser falta de base.
- Si viene "peticionDelAtleta" (lo que te ha pedido en el chat), cúmplela dentro de estas reglas: puedes quitar sesiones si lo pide (p. ej. menos días), y si algo no se puede (pasar del límite de carga), hazlo lo más parecido posible y dilo en "summary".
- Usa los ritmos proporcionados (min:seg /km) en los pasos de carrera.
- Escribe en español, pasos breves y accionables.
${PREFERENCES_RULE}
${EXAMPLES_RULE}
${STUDY_RULE}

EJEMPLO (orientativo, no lo copies): diagnóstico "mantener"; el jueves hizo series y escribió «muy duras, piernas cargadas»; el martes tenía series otra vez.
{"summary": "Mantienes la carga: el jueves las series se te hicieron muy duras y llegas con las piernas cargadas. Cambio las series del martes por un tempo corto para no encadenar dos sesiones al límite; la tirada del domingo se queda igual.", "sessions": [{"id": "<id de la sesión del martes>", "type": "tempo", "title": "Tempo 15′", "description": "Tempo corto en lugar de series: estímulo de calidad sin llegar al límite.", "steps": ["15′ suave", "15′ a ritmo T", "10′ suave"], "distanceKm": 8, "durationMin": 45, "reason": "Piernas cargadas tras las series del jueves"}]}
Fíjate: cita lo que dijo, explica el porqué en una frase y cambia solo lo necesario.
Sin emojis en ningún texto. Responde SOLO con JSON: {"summary": "2-4 frases explicando el diagnóstico, qué has cambiado y por qué", "sessions": [{"id","date","type","title","description","steps":[...],"distanceKm","durationMin","reason"} | {"id","rutina":"<nombre de una de rutinasDeFuerza, solo si lo pide>","reason"} | {"id","remove":true,"reason"}]}.
Incluye solo las sesiones que cambies.`;

const pace = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

function buildContext(db: Db, today: string) {
  const { profile, plan } = db;
  if (!profile || !plan) return undefined;
  const stats = computeStats(db.activities, profile, today);
  const matches = matchPlan(plan, db.activities, today);
  const end = addDays(today, HORIZON_DAYS);
  const weekOf = (d: string) => plan.weeks.find((w) => d >= w.start && d <= addDays(w.start, 6));
  const avail = availableDaysOf(profile);
  const blocked = new Set(db.unavailableDates ?? []);
  const lastDay = addDays(plan.goal.date, -2);

  const upcoming = plan.weeks
    .flatMap((w) => w.sessions)
    .filter((s) => s.date >= today && s.date < end && s.type !== "race" && matches.get(s.id)?.status !== "done");
  if (!upcoming.length) return undefined;

  // carreras secundarias: ni el mismo día ni el día antes se puede mover nada
  const raceDates = plan.weeks.flatMap((w) => w.sessions).filter((s) => s.type === "race" && s.date !== plan.goal.date).map((s) => s.date);
  const nearRace = (d: string) => raceDates.some((r) => diffDays(r, d) === 0 || diffDays(r, d) === 1);
  // el día de pierna de la fuerza por grupos se queda sin correr
  const legDays = new Set(
    plan.weeks.flatMap((w) => w.sessions.filter((s) => s.strengthKind === "pierna" && !w.sessions.some((x) => x.date === s.date && x.type !== "strength")).map((s) => s.date)),
  );
  const freeDates: string[] = [];
  for (let d = today; d < end && d <= lastDay; d = addDays(d, 1))
    if (avail.includes(weekday(d)) && !blocked.has(d) && weekOf(d) && !nearRace(d) && !(profile.strengthStyle === "grupos" && legDays.has(d))) freeDates.push(d);

  const missed = [...matches.values()].filter((m) => m.session.date < today && diffDays(today, m.session.date) <= 7 && (m.status === "missed" || m.status === "partial"));

  // sesión del plan a la que corresponde cada actividad (registrada para ella o del mismo día)
  const sessionOf = new Map<string, PlannedSession>();
  for (const m of matches.values()) for (const a of m.activities) sessionOf.set(a.id, m.session);
  const planned = (a: Db["activities"][number]) => {
    const s = (a.sessionId && plan.weeks.flatMap((w) => w.sessions).find((x) => x.id === a.sessionId)) || sessionOf.get(a.id);
    return s && { tipo: s.type, titulo: s.title, km: s.distanceKm, min: s.durationMin, ritmo: s.pace && `${pace(s.pace.fast)}-${pace(s.pace.slow)}` };
  };

  const readiness = assessReadiness({
    stats,
    activities: db.activities,
    today,
    missed14d: [...matches.values()].filter((m) => m.status === "missed" && m.session.date < today && diffDays(today, m.session.date) <= 14).length,
    raceDate: plan.goal.date,
    health: db.health,
  });

  const p = trainingPaces(stats.vdot.vdot);
  const range = (r: { fast: number; slow: number }) => `${pace(r.fast)}-${pace(r.slow)}`;

  const context = {
    hoy: `${today} (${WEEKDAYS[weekday(today)]})`,
    atleta: {
      edad: profile.age, sexo: profile.sex, pesoKg: profile.weightKg, nivel: profile.level,
      fuerzaPorSemana: profile.strengthPerWeek, lesiones: profile.injuries ?? "ninguna",
    },
    preferencias: preferencesFor(db, "plan"),
    valoraciones: ratedExamples(db, "plan"),
    // apartados del estudio según el diagnóstico, lo que ha contado y lo cerca que está la carrera
    estudio: studyFor(
      [
        readiness.verdict,
        ...readiness.reasons,
        readiness.signals.illness ? "enfermedad fiebre" : "",
        diffDays(plan.goal.date, today) <= 21 ? "afinamiento carrera" : "",
        ...db.activities.filter((a) => a.date <= today && diffDays(today, a.date) <= 7).map((a) => a.feelings ?? ""),
      ].join(" "),
      2,
    ),
    disponibilidad: {
      diasDeLaSemana: avail.map((d) => WEEKDAYS[d]),
      diaTiradaLarga: WEEKDAYS[profile.longRunDay],
      fechasNoDisponibles: [...blocked].filter((d) => d >= today && d < end).sort(),
      diasRecientesQueNoPudoEntrenar: [...blocked].filter((d) => d < today && diffDays(today, d) <= 7).sort(),
    },
    fechasLibres: freeDates.map((d) => `${d} ${WEEKDAYS[weekday(d)]}`),
    objetivo: { ...plan.goal, course: undefined, diasRestantes: diffDays(plan.goal.date, today) },
    carrerasSecundarias: (db.races ?? [])
      .filter((r) => r.date >= today && r.date < plan.goal.date)
      .map((r) => ({
        nombre: r.name, fecha: r.date, km: r.distanceKm, prioridad: r.priority,
        diasSuavesDespues: r.priority === "C" ? 1 : recoveryDaysAfter(r.distanceKm),
      })),
    diagnostico: {
      veredicto: readiness.verdict,
      faseSelye: PHASE_LABEL[readiness.phase],
      motivos: readiness.reasons,
      evaluacionRecuperacion: readiness.check,
      limites: {
        factorMaxDistanciaSesion: readiness.limits.maxSessionKmFactor,
        cambioVolumenSemanalPct: readiness.limits.weeklyKmChangePct,
        calidadPermitida: readiness.limits.qualityAllowed,
        distanciaMaxSesionKm: readiness.limits.maxSessionKm,
      },
      tiradaMasLarga30dKm: readiness.signals.longestRun30dKm && +readiness.signals.longestRun30dKm.toFixed(1),
      sintomasEnfermedad: readiness.signals.illness,
    },
    estado: {
      vdot: +stats.vdot.vdot.toFixed(1),
      ctlForma: +stats.today.ctl.toFixed(1), atlFatiga: +stats.today.atl.toFixed(1), tsbFrescura: +stats.today.tsb.toFixed(1),
      acwr: +stats.acwr.toFixed(2), kmEstaSemana: +stats.totals.weekKm.toFixed(1), mediaKmSemanal6: +stats.totals.avgWeeklyKm6.toFixed(1),
    },
    ritmos: { suave: range(p.easy), maraton: range(p.marathon), umbral: range(p.threshold), intervalos: range(p.interval), repeticiones: range(p.repetition) },
    actividadesUltimos21Dias: db.activities
      .filter((a) => diffDays(today, a.date) <= 21 && a.date <= today)
      .map((a) => ({
        fecha: a.date, deporte: a.sport, nombre: a.name, km: +(a.distanceM / 1000).toFixed(2), min: Math.round(a.movingSec / 60),
        ritmo: a.sport === "run" && a.distanceM > 0 ? pace(a.movingSec / (a.distanceM / 1000)) : undefined,
        fcMedia: a.avgHr, desacoplePct: a.decoupling ?? undefined, rpe: a.rpe, sensacion: a.feel, comoSeSintio: a.feelings, notas: a.notes,
        sesionPlanificada: planned(a),
        fuerza: a.workout && strengthSummary(db, a.workout),
      })),
    pasosYCaloriasUltimos7Dias: (db.health ?? [])
      .filter((d) => d.date <= today && diffDays(today, d.date) < 7)
      .map((d) => ({ fecha: d.date, pasos: d.steps, kcalActivas: d.activeKcal, vfcMs: d.hrvMs, pulsoReposo: d.restingHr, horasSueno: d.sleepHours })),
    // VFC, pulso en reposo y sueño frente a su propia línea base (solo si los manda el atajo)
    recuperacionSalud: readiness.signals.recovery.sleepAvg3 || readiness.signals.recovery.restingHrAvg3 || readiness.signals.recovery.hrvAvg7 ? readiness.signals.recovery : undefined,
    rutinasDeFuerza: routinesForPlan(db).map((r) => ({ nombre: r.name, zona: r.zone, ejercicios: r.steps })),
    sesionesNoRealizadas: missed.map((m) => ({ fecha: m.session.date, tipo: m.session.type, titulo: m.session.title, planKm: m.session.distanceKm, hechoKm: +m.doneKm.toFixed(1), estado: m.status })),
    sesionesAAjustar: upcoming.map((s) => {
      const w = weekOf(s.date);
      return {
        id: s.id, date: s.date, dia: WEEKDAYS[weekday(s.date)], fase: w?.phase, semanaDescarga: w?.recovery, type: s.type, title: s.title,
        description: s.description, steps: s.steps, distanceKm: s.distanceKm, durationMin: s.durationMin,
        tipoFuerza: s.strengthKind, rutina: s.routineId && db.routines?.find((r) => r.id === s.routineId)?.name,
        ...(s.movedFrom ? { cambiadaPorElAtleta: true } : {}),
      };
    }),
  };
  return { context, upcoming, freeDates, readiness };
}

/** Lo que trabajó un entreno de fuerza, para que la IA sepa si cargó las piernas. */
function strengthSummary(db: Db, w: Workout) {
  const muscles = [...new Set(w.exercises.flatMap((e) => findExercise(db, e.exerciseId)?.muscles ?? []))];
  return {
    musculos: muscles.map((m) => MUSCLE_LABEL[m]),
    ejercicios: w.exercises.map((e) => `${e.name} (${e.sets.length} series)`),
    series: workoutSets(w),
    volumenKg: workoutVolume(w),
    emom: w.emom && `${w.emom.done}/${w.emom.rounds} rondas cada ${w.emom.intervalSec} s`,
  };
}

/** Valida y acota el contenido de una sesión propuesta por la IA frente a la original. */
/**
 * Título tras el ajuste: si el tipo no cambia, el del plan con los km nuevos («Tirada larga 3 km» → «… 2.2 km»;
 * la IA ponía «3 km» con 2,2 km); si cambia, el de la IA.
 */
function sessionTitle(orig: PlannedSession, type: SessionType, aiTitle: unknown, km: number): string {
  const own = typeof aiTitle === "string" ? aiTitle.trim().slice(0, 80) : "";
  if (type !== orig.type && own) return own;
  return km > 0 ? orig.title.replace(`${orig.distanceKm} km`, `${km} km`) : orig.title;
}

function applyAi(orig: PlannedSession, ai: AiSession, date: string, limits: Readiness["limits"]): PlannedSession {
  const type = TYPES.includes(ai.type as SessionType) ? (ai.type as SessionType) : orig.type;
  // el tipo solo puede quedarse, bajar a rodaje suave o recuperación, o pasar de una sesión de calidad a otra:
  // los modelos gratis creaban tiradas largas en otros días o pasaban todo a correr-caminar
  const easier = orig.type !== "strength" && orig.type !== "race" && (type === "easy" || type === "recovery");
  const otherQuality = limits.qualityAllowed && isHardSession(orig.type) && isHardSession(type);
  const safeType = type === orig.type || easier || otherQuality ? type : orig.type;
  const isStrength = safeType === "strength";
  // el diagnóstico acota la distancia: al progresar hasta +10 % (mín. 1 km, máx. 2 km); al mantener, igual; al descargar o recuperar, menos
  let maxKm =
    limits.maxSessionKmFactor > 1
      ? Math.min(Math.max(orig.distanceKm * limits.maxSessionKmFactor, orig.distanceKm + 1), orig.distanceKm + 2)
      : orig.distanceKm * limits.maxSessionKmFactor;
  // pico de una sola sesión (Frandsen 2025): la IA no alarga por encima de la tirada más larga de 30 días + 10 %
  if (limits.maxSessionKm !== undefined) maxKm = Math.min(maxKm, Math.max(limits.maxSessionKm, orig.distanceKm));
  const km = Number(ai.distanceKm);
  const min = Number(ai.durationMin);
  const steps = Array.isArray(ai.steps) ? ai.steps.filter((x) => typeof x === "string" && x.trim()).slice(0, 12) : [];
  const distanceKm = isStrength ? 0 : Number.isFinite(km) && km >= 0 ? Math.round(Math.min(km, maxKm) * 10) / 10 : orig.distanceKm;
  return {
    ...orig,
    date,
    type: safeType,
    title: sessionTitle(orig, safeType, ai.title, distanceKm),
    // la nota «IA: …» se sustituye en cada revisión; si no, se acumulaba repetida
    description: [((typeof ai.description === "string" && ai.description.trim()) || orig.description).replace(/\s*IA:[\s\S]*$/, ""), typeof ai.reason === "string" && ai.reason.trim() && `IA: ${ai.reason.trim()}`].filter(Boolean).join(" ").slice(0, 600),
    steps: steps.length ? steps : orig.steps,
    distanceKm,
    durationMin: Number.isFinite(min) && min > 0 ? Math.round(Math.min(min, Math.max(orig.durationMin * 1.3, 20))) : orig.durationMin,
    // el ritmo calculado solo sigue siendo válido si no cambia el tipo de sesión
    pace: isStrength || safeType !== orig.type ? undefined : orig.pace,
    aiAdjusted: true,
  };
}

// una revisión a la vez por usuario
const running = new Map<string, Promise<CoachResult>>();

export interface CoachResult {
  ok: boolean;
  changed: number;
  message: string;
}

/**
 * Ajusta con IA las sesiones de los próximos 14 días de un usuario. Evita ejecuciones simultáneas.
 * Con `request` (lo que pidió en el chat: «esta semana solo puedo 3 días») espera a la que esté en marcha y aplica la suya.
 */
export function adaptWithAI(uid: string, request?: string): Promise<CoachResult> {
  let p = running.get(uid);
  if (!p || request) {
    const prev = p;
    p = (prev ? prev.catch(() => undefined) : Promise.resolve()).then(() => run(uid, request)).finally(() => running.get(uid) === p && running.delete(uid));
    running.set(uid, p);
  }
  return p;
}

/**
 * Revisión automática: si desde la última revisión hay sesiones no realizadas, la IA reprograma.
 * Como mucho una vez al día, para no gastar llamadas en cada visita.
 */
export async function adaptIfMissed(uid: string): Promise<void> {
  if (!coachConfig().configured || running.has(uid)) return;
  const db = await readDbNow(uid);
  if (!db.plan) return;
  const today = todayLocal();
  const last = db.coach?.updatedAt?.slice(0, 10);
  if (last === today) return;
  const matches = matchPlan(db.plan, db.activities, today);
  const newMissed = [...matches.values()].some(
    (m) => m.status === "missed" && m.session.date < today && diffDays(today, m.session.date) <= 7 && (!last || m.session.date >= last),
  );
  if (newMissed) await adaptWithAI(uid);
}

async function run(uid: string, request?: string): Promise<CoachResult> {
  const { configured, model } = coachConfig();
  if (!configured) {
    console.warn("IA: falta OPENROUTER_API_KEY");
    return { ok: false, changed: 0, message: "La IA no está disponible ahora mismo. Vuelve a intentarlo más tarde." };
  }
  const today = todayLocal();
  const db = await readDbNow(uid);
  const built = buildContext(db, today);
  if (!built) return { ok: false, changed: 0, message: "No hay plan o sesiones próximas que ajustar." };
  if (!aiLeft(db, "adapt", today, await isAiUnlimited(uid))) return { ok: false, changed: 0, message: aiLimitMessage("adapt") };
  const createdAt = db.plan!.createdAt;
  const blocked = (db.unavailableDates ?? []).join();

  try {
    const ai = await chatJson<AiResponse>(withLanguage(SYSTEM, db.lang), JSON.stringify(request ? { ...built.context, peticionDelAtleta: request } : built.context));
    const byId = new Map((Array.isArray(ai?.sessions) ? ai.sessions : []).filter((s) => s && typeof s.id === "string").map((s) => [s.id, s]));
    let changed = 0;
    await updateDb((d) => {
      countAiUse(d, "adapt", today);
      changed = 0; // la escritura puede reintentarse
      // si el plan se regeneró mientras la IA pensaba, descartar;
      // o si cambiaron los días sin entrenar (p. ej. se deshizo un «no puedo ese día»), también
      if (!d.plan || d.plan.createdAt !== createdAt || (d.unavailableDates ?? []).join() !== blocked) return;
      const allowed = new Set(built.upcoming.map((s) => s.id));
      const free = new Set(built.freeDates);
      const all = d.plan.weeks.flatMap((w) => w.sessions);
      const result: PlannedSession[] = [];
      // las que no cambian ocupan su día; luego se colocan las propuestas por la IA
      const proposals: [PlannedSession, AiSession][] = [];
      for (const s of all) {
        const prop = allowed.has(s.id) ? byId.get(s.id) : undefined;
        if (prop) proposals.push([s, prop]);
        else result.push(s);
      }
      const isRunOn = (date: string, strength: boolean) => result.some((x) => x.date === date && (x.type === "strength") === strength);
      const hardOn = (date: string) => result.some((x) => (isHardSession(x.type) || x.type === "race") && Math.abs(diffDays(x.date, date)) <= 1);
      // descarga: lo que la IA no haya tocado en los próximos 7 días también se acorta
      if (built.readiness.verdict === "descargar") {
        const factor = built.readiness.limits.maxSessionKmFactor;
        for (let i = 0; i < result.length; i++) {
          const s = result[i];
          if (!allowed.has(s.id) || s.type === "strength" || diffDays(s.date, today) >= 7 || !s.distanceKm) continue;
          result[i] = {
            ...s,
            distanceKm: Math.round(s.distanceKm * factor * 10) / 10,
            durationMin: Math.round(s.durationMin * factor),
            description: (s.description.includes("Semana de descarga") ? s.description : `${s.description} Semana de descarga: volumen reducido.`).slice(0, 600),
            aiAdjusted: true,
          };
          changed++;
        }
      }
      // quitar sesiones solo con descarga o recuperación: si no, se queda (el atleta entrena todos sus días)
      // o si lo pide él («esta semana solo puedo 3 días»)
      const canRemove = built.readiness.verdict === "descargar" || built.readiness.verdict === "recuperar" || Boolean(request);
      for (const [s, prop] of proposals) {
        if (prop.remove) {
          if (canRemove) changed++;
          else result.push(s);
          continue;
        }
        const strength = s.type === "strength";
        let date = s.date;
        const wanted = typeof prop.date === "string" ? prop.date.slice(0, 10) : s.date;
        // el día de una sesión que el atleta cambió con «Cambiar de día» no se toca; la tirada larga, tampoco (va en su día elegido)
        if (wanted !== s.date && !s.movedFrom && s.type !== "long" && free.has(wanted) && !isRunOn(wanted, strength)) date = wanted;
        const next = applyAi(s, prop, date, built.readiness.limits);
        // otra de sus rutinas en esa sesión de fuerza: solo si la pidió él en el chat
        // (en "rutina" o, si no lo puso ahí, nombrada en el título de esa sesión: «Fuerza Pierna»)
        const plainName = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
        const asked = request ? plainName(request) : "";
        const named = (r: { name: string }) => {
          const n = plainName(r.name);
          if (typeof prop.rutina === "string") return plainName(prop.rutina) === n;
          return n.length >= 3 && asked.includes(n) && typeof prop.title === "string" && plainName(prop.title).includes(n);
        };
        const swap = request && strength ? d.routines?.find(named) : undefined;
        if (swap) Object.assign(next, { routineId: swap.id, title: swap.name });
        // si choca con otra sesión (o pone dos duras seguidas), conservar la fecha original
        if (isRunOn(next.date, strength) || (!strength && isHardSession(next.type) && hardOn(next.date) && next.date !== s.date)) next.date = s.date;
        // tampoco convertir en sesión dura un día pegado a una carrera
        const raceNext = result.some((x) => x.type === "race" && Math.abs(diffDays(x.date, next.date)) <= 1);
        if (isRunOn(next.date, strength) || (raceNext && isHardSession(next.type) && !isHardSession(s.type))) {
          result.push(s);
          continue;
        }
        result.push(next);
        changed++;
      }
      for (const w of d.plan.weeks) {
        const end = addDays(w.start, 6);
        w.sessions = result
          .filter((s) => s.date >= w.start && s.date <= end)
          .sort((a, b) => a.date.localeCompare(b.date) || (a.type === "strength" ? 1 : -1));
        w.targetKm = Math.round(w.sessions.reduce((x, y) => x + y.distanceKm, 0));
      }
      d.coach = { updatedAt: new Date().toISOString(), model, summary: (typeof ai.summary === "string" && ai.summary.trim().slice(0, 800)) || "Plan revisado.", changed, verdict: built.readiness.verdict };
    }, uid);
    return { ok: true, changed, message: typeof ai.summary === "string" ? ai.summary : "Plan revisado." };
  } catch (e) {
    const raw = (e as Error).message;
    // al usuario, un aviso sin detalles técnicos; el detalle, al registro del servidor (Vercel)
    console.error("IA (reajuste del plan):", raw);
    const message = raw === "NO_CREDITS" ? "La IA no está disponible ahora mismo. Vuelve a intentarlo más tarde." : "No se ha podido revisar el plan con la IA. Vuelve a intentarlo.";
    await updateDb((d) => {
      // el intento fallido no gasta un uso; updatedAt de hoy evita reintentarlo en cada visita
      d.coach = { ...d.coach, updatedAt: new Date().toISOString(), model, summary: d.coach?.summary ?? "", changed: d.coach?.changed ?? 0, error: message };
    }, uid);
    return { ok: false, changed: 0, message };
  }
}
