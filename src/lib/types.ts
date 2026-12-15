// Modelo de datos de la app. Todas las fechas de calendario son "YYYY-MM-DD" (hora local del atleta).
import type { Equipment, ExerciseCategory, Muscle } from "./strength/labels";

export type Sex = "male" | "female";
export type Level = "nuevo" | "principiante" | "intermedio" | "avanzado";

export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  hrMax?: number; // si no se indica, se estima (Tanaka)
  hrRest?: number;
  level: Level;
  yearsRunning: number;
  weeklyKm: number; // volumen actual medio
  longestRunKm: number; // tirada más larga en las últimas 4-6 semanas
  recentRace?: { distanceKm: number; timeSec: number };
  daysPerWeek: number; // 2-7 (= nº de availableDays si se indican)
  availableDays?: number[]; // días de la semana en que puede entrenar (0 = lunes ... 6 = domingo)
  longRunDay: number; // 0 = lunes ... 6 = domingo
  strengthPerWeek: number; // 0-4 con plan de carrera; hasta 6 si solo hace fuerza
  strengthStyle?: StrengthStyle; // cómo reparte la fuerza (sin indicar = general)
  injuries?: string;
  focus?: Focus; // qué entrena (sin indicar = los dos, como antes)
}

/** Fuerza general (cuerpo entero, poca fatiga: se corre todos los días) o por grupos (pecho, espalda, pierna…: el día de pierna no se corre). */
export type StrengthStyle = "general" | "grupos";

/** Qué entrena: solo correr, solo fuerza o los dos. Cambia el Inicio, el menú y el perfil. */
export type Focus = "running" | "fuerza" | "ambos";
export const focusOf = (p?: Pick<Profile, "focus">): Focus => p?.focus ?? "ambos";

export interface Goal {
  raceId?: string;
  name: string;
  distanceKm: number;
  date: string;
  targetTimeSec?: number; // vacío = "terminar"
  elevationGainM?: number;
  temperatureC?: number;
  course?: RaceCourse; // recorrido oficial subido (KMZ/KML/GPX)
}

/**
 * Otra carrera de la temporada, antes de la principal. B = se compite a tope (mini afinamiento y días suaves después);
 * C = se corre como un entreno de calidad.
 */
export interface TuneUpRace {
  id: string;
  name: string;
  distanceKm: number;
  date: string;
  priority: "A" | "B" | "C"; // A = otro objetivo con su propio tramo de plan (puede ir después de la principal)
  targetTimeSec?: number;
}

/** Totales de un día enviados desde la app Salud del iPhone. */
export interface DailyHealth {
  date: string;
  steps?: number;
  activeKcal?: number; // energía activa
  restingKcal?: number; // energía en reposo (metabolismo basal)
  hrvMs?: number; // variabilidad de la frecuencia cardiaca (SDNN del Apple Watch, ms)
  restingHr?: number; // pulso en reposo (ppm)
  sleepHours?: number; // horas dormidas la noche anterior
  updatedAt: string;
}

export interface CourseMarker {
  kind: "salida" | "meta" | "agua" | "km";
  lat: number;
  lon: number;
  name?: string;
}

/** Recorrido de una carrera: trazado, distancia y desnivel calculados del archivo. */
export interface RaceCourse {
  route: string; // encoded polyline (lib/route.ts)
  distanceKm: number;
  elevationGainM?: number;
  elevationLossM?: number;
  markers: CourseMarker[];
  fileName: string;
  name?: string;
}

export type Feel = "muy_facil" | "facil" | "bien" | "duro" | "muy_duro";

export type SportKind = "run" | "ride" | "swim" | "walk" | "strength" | "other";

export interface Activity {
  id: string;
  source: "strava" | "demo" | "manual";
  name: string;
  sport: SportKind;
  sportRaw: string;
  date: string; // YYYY-MM-DD local
  startLocal: string; // ISO local
  distanceM: number;
  movingSec: number;
  elapsedSec: number;
  elevationGainM: number;
  avgHr?: number;
  maxHr?: number;
  avgCadence?: number; // pasos por minuto (carrera)
  steps?: number; // pasos totales
  maxAltitudeM?: number; // altitud máxima
  kilojoules?: number;
  sufferScore?: number;
  prCount?: number;
  rpe?: number; // esfuerzo percibido 1-10
  feel?: Feel; // cómo se le ha hecho respecto a lo esperado
  feelings?: string; // sensaciones en sus palabras: la IA las lee para reajustar la rutina
  notes?: string;
  sessionId?: string; // sesión del plan a la que corresponde
  route?: string; // recorrido GPS como encoded polyline (lib/route.ts)
  decoupling?: number | null; // desacople aeróbico en % (tiradas de 1 h o más con pulso, de Strava); null = mirado, sin datos
  with?: string[]; // ids de los amigos con los que se hizo la sesión
  sharedFrom?: string; // "<idUsuario>:<idActividad>" si se copió de la sesión de un amigo
  photoAt?: string; // cuándo se subió su foto (va aparte, en photoKey)
  workout?: Workout; // entreno de fuerza registrado en vivo: ejercicios y series
  efforts?: Partial<Record<number, number>>; // mejores esfuerzos (metros → segundos) sacados de su serie (lib/engine/streams.ts)
}

export type SessionType =
  | "easy"
  | "recovery"
  | "long"
  | "tempo"
  | "intervals"
  | "repetitions"
  | "marathon_pace"
  | "race_pace"
  | "hills"
  | "fartlek"
  | "strides"
  | "run_walk"
  | "strength"
  | "race";

export interface PaceRange {
  fast: number; // seg/km
  slow: number; // seg/km
}

export interface PlannedSession {
  id: string;
  date: string;
  type: SessionType;
  title: string;
  description: string;
  steps: string[];
  distanceKm: number; // 0 en fuerza
  durationMin: number;
  pace?: PaceRange;
  zone?: string;
  aiAdjusted?: boolean; // contenido reescrito por el entrenador IA
  strengthKind?: "pierna" | "posterior" | "superior" | "completo" | "pecho" | "espalda" | "hombro"; // fuerza: qué trabaja
  routineId?: string; // fuerza: rutina del usuario que toca ese día
  movedFrom?: string; // «Cambiar de día»: el día que tenía en el plan
}

export type Phase = "base" | "construccion" | "especifico" | "taper";

export interface PlanWeek {
  index: number;
  start: string; // lunes
  phase: Phase;
  recovery: boolean;
  targetKm: number;
  sessions: PlannedSession[];
  focus: string;
}

export interface Plan {
  createdAt: string;
  goal: Goal; // la última carrera objetivo
  objectives?: { name: string; date: string }[]; // temporada con varios objetivos (carreras A), en orden
  startVdot: number;
  targetVdot: number;
  realisticVdot: number;
  warnings: string[];
  notes: string[];
  weeks: PlanWeek[];
}

export interface StravaAuth {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // epoch seg
  athleteId: number;
  athleteName: string;
  scope: string;
}

/** Cómo estaba todo antes del último «no puedo ese día». */
/** Un móvil o navegador suscrito a las notificaciones (Web Push). */
export interface PushSub {
  endpoint: string;
  p256dh: string;
  auth: string;
  at: string; // cuándo se activó
  device?: string; // «iPhone», «Android»… para enseñarlo
}

export interface PushSettings {
  subs: PushSub[];
  restDays?: boolean; // avisar también los días de descanso
  lastSent?: string; // AAAA-MM-DD del último aviso (no repetir el mismo día)
}

export interface LastSkip {
  at: string;
  dates: string[];
  move?: { title: string; from: string; to: string }; // si fue «Cambiar de día» y no «No puedo ese día»
  plan?: Plan;
  unavailableDates?: string[];
}

export interface Db {
  profile?: Profile;
  goal?: Goal;
  races?: TuneUpRace[]; // carreras secundarias de la temporada (la principal es goal)
  health?: DailyHealth[]; // pasos y calorías de cada día (Salud del iPhone, por Atajos)
  healthTokenHash?: string; // sha256 de la clave personal con la que el atajo envía los datos
  calendarTokenHash?: string; // sha256 de la clave del enlace con el que la app Calendario lee el plan
  healthConnectAt?: string; // última vez que la app de Android mandó datos de Health Connect
  plan?: Plan;
  pastPlans?: ArchivedPlan[]; // planes terminados o sustituidos, del más reciente al más antiguo
  measurements?: BodyMeasurement[]; // medidas corporales, por fecha (una por día)
  targets?: Target[]; // objetivos de semana, mes o año (Estadísticas)
  activities: Activity[];
  strava?: StravaAuth;
  lastSync?: string;  dismissedShared?: string[]; // sesiones compartidas por amigos que no se quieren añadir ("<idUsuario>:<idActividad>")
  routesSynced?: boolean; // ya se trajeron de Strava los recorridos de lo sincronizado antes de guardar mapas
  coach?: CoachState;
  unavailableDates?: string[]; // fechas concretas sin poder entrenar (futuras: no planificar; pasadas: "no pude")
  lastSkip?: LastSkip; // el último «no puedo ese día», para poder deshacerlo
  push?: PushSettings; // notificación de cada mañana con lo que toca hoy
  places?: GymPlace[]; // dónde entrena fuerza y con qué material
  activePlaceId?: string;
  customExercises?: CustomExercise[]; // ejercicios creados por el usuario (además del catálogo)
  routines?: Routine[]; // rutinas de fuerza
  strengthCoach?: StrengthCoachState; // lo que el atleta le contó a la IA de fuerza y su última respuesta
  strengthChat?: StrengthChatMessage[]; // conversación con el entrenador de fuerza (sección Fuerza)
  aiPreferences?: AiPreference[]; // lo que la IA tiene que recordar del atleta (sus gustos y correcciones)
  aiFeedback?: AiFeedback[]; // valoraciones de las respuestas de la IA (para mejorarla con ejemplos)
  lang?: string; // idioma elegido (lib/i18n: es, en, ca, pt, fr); en cada dispositivo manda la cookie
  aiUsage?: Partial<Record<"chat" | "routines" | "adapt", { period: string; n: number }>>; // usos de la IA en el día o la semana (lib/aiPlan.ts)
}

export type SetType = "normal" | "calentamiento" | "descendente" | "fallo";

/** Serie de una rutina: lo que toca (kg y repeticiones orientativos). */
export interface RoutineSet {
  type?: SetType; // sin tipo = normal
  kg?: number;
  reps?: number;
}

export interface RoutineExercise {
  exerciseId: string;
  sets: RoutineSet[];
  bw?: boolean; // con peso corporal: los kg de cada serie son lastre añadido
  restSec?: number; // descanso entre series
  notes?: string;
  superset?: number; // mismo número en ejercicios seguidos = superserie (se alternan y se descansa al acabar la ronda)
}

export interface Routine {
  id: string;
  name: string;
  exercises: RoutineExercise[];
  notes?: string;
  folder?: string; // carpeta en la que se agrupa (Gimnasio, Casa…)
  source?: "ia"; // creada por el entrenador IA de fuerza (se sustituye al volver a pedirla)
  kind?: "pierna" | "posterior" | "superior" | "completo" | "pecho" | "espalda" | "hombro"; // hueco del plan para el que está hecha
  phases?: Phase[]; // fases del plan en que se usa (sin fases = cualquiera)
  planSlot?: "pierna" | "posterior" | "superior" | "completo" | "pecho" | "espalda" | "hombro" | "no"; // elegido por el usuario: día del plan en que va (o «no» para no usarla); sin indicar, lo decide el plan
  createdAt: string;
  updatedAt: string;
}

/** Serie hecha en un entreno. */
export interface WorkoutSet extends RoutineSet {
  rir?: number; // repeticiones en reserva
}

export interface WorkoutExercise {
  exerciseId: string;
  name: string; // nombre al hacerlo (por si luego se borra un ejercicio propio)
  sets: WorkoutSet[];
  bw?: boolean; // con peso corporal: carga = bodyKg + kg de la serie (lastre)
  bodyKg?: number; // peso del perfil el día del entreno
  notes?: string;
}

export interface Workout {
  routineId?: string;
  exercises: WorkoutExercise[];
  emom?: EmomInfo; // hecho como EMOM: cada ronda completada es una serie de su ejercicio
}

/** EMOM («cada minuto, al minuto»): rondas de un intervalo fijo. */
export interface EmomInfo {
  intervalSec: number;
  rounds: number; // las que tocaban
  done: number; // las completadas
}

/** Medidas corporales de un día (todas opcionales). */
export interface BodyMeasurement {
  date: string;
  weightKg?: number;
  fatPct?: number;
  waistCm?: number;
  hipCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
}

/** Un sitio donde se entrena fuerza y el material que hay. */
export interface GymPlace {
  id: string;
  name: string;
  equipment: Equipment[];
  notes?: string; // p. ej. «mancuernas de 2 a 20 kg, kettlebell de 16»
}

/** Ejercicio creado por el usuario. */
export interface CustomExercise {
  id: string; // "c_…"
  name: string;
  cat: ExerciseCategory;
  eq: Equipment[];
  muscles: Muscle[];
  secondary: Muscle[];
  steps: string[];
  createdAt: string;
}

/** Las tres IA de la app: el ajuste del plan, la fuerza del plan y el chat de fuerza. */
export type AiArea = "plan" | "fuerza" | "chat";

/** Algo que la IA tiene que tener siempre en cuenta («No quiere zancadas», «Entrena a las 7:00»). */
export interface AiPreference {
  id: string;
  text: string;
  area: "todas" | "plan" | "fuerza"; // a qué IA se le manda (el chat usa las de fuerza)
  source: "valoracion" | "chat" | "manual";
  at: string;
}

/** Valoración de una respuesta de la IA. */
export interface AiFeedback {
  at: string;
  area: AiArea;
  ref: string; // qué respuesta: fecha de la revisión del plan, de las rutinas o del mensaje del chat
  rating: 1 | -1;
  reason?: string;
  response?: string; // copia de la respuesta valorada (para ejemplos)
}

/** Un mensaje del chat de fuerza; los de la IA pueden traer rutinas propuestas para guardar. */
export interface StrengthChatMessage {
  role: "user" | "assistant";
  text: string;
  at: string;
  routines?: Routine[];
  saved?: boolean; // ya guardó las rutinas propuestas
  activity?: ChatActivity; // entreno que contó y la IA dejó listo para guardar
  activityId?: string; // id de la actividad ya guardada
  planRequest?: string; // cambio del plan que pidió, listo para aplicar
  planDays?: string[]; // días que dijo que no puede entrenar, listos para marcar
  planResult?: string; // lo que hizo la IA al aplicarlo (texto; los mensajes antiguos solo tienen esto)
  planChange?: PlanChange; // lo mismo, en datos (se pinta en el idioma de la app)
}

/** Lo que cambió en el plan al rehacerlo o al aplicar un cambio del chat (para la tarjeta de «Plan recalculado»). */
export interface PlanChange {
  kind: "recalc" | "chat";
  days?: number; // días con sesiones distintas
  kmBefore?: number;
  kmAfter?: number; // km hasta la carrera
  vdotBefore?: number;
  vdotAfter?: number;
  blocked?: number; // días marcados sin entrenar
  adjusted?: number; // sesiones que ajustó la IA
  summary?: string; // lo que explica la IA (ya en el idioma de la app)
  ai?: boolean; // la IA sigue ajustando en segundo plano
}

/** Entreno contado en el chat (por escrito o por voz) y pasado a datos por la IA. */
export interface ChatActivity {
  sport: SportKind;
  date: string;
  time?: string; // HH:MM
  name: string;
  distanceKm?: number;
  durationSec: number;
  elevationGainM?: number;
  avgHr?: number;
  rpe?: number;
  feel?: Feel;
  feelings?: string;
  exercises?: WorkoutExercise[]; // fuerza: ejercicios y series
}

export interface StrengthCoachState {
  material: string; // en sus palabras: «kettlebell de 16, mancuernas de 15-18 kg…»
  ability: string; // lo que puede hacer o su rutina normal
  updatedAt: string;
  model?: string;
  summary?: string;
  error?: string;
}

/** Plan que ya no está en marcha: se guarda para consultarlo. */
export interface ArchivedPlan {
  id: string;
  archivedAt: string;
  plan: Plan;
  races?: TuneUpRace[]; // carreras secundarias que tenía
}

/** Objetivo de semana, mes o año: km, horas, desnivel o número de actividades. */
export interface Target {
  id: string;
  period: "week" | "month" | "year";
  metric: "km" | "hours" | "elev" | "count";
  sport: SportKind | "all";
  value: number;
}

export interface CoachState {
  updatedAt: string;
  model: string;
  summary: string;
  changed: number;
  verdict?: "progresar" | "mantener" | "descargar" | "recuperar";
  error?: string;
}
