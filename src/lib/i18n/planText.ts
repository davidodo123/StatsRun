// Textos que genera el plan (lib/engine/planner.ts) en otros idiomas: títulos, descripción y pasos de cada sesión
// y el foco de cada semana. El plan se guarda en español; se traduce al pintar.
// Aquí, el inglés junto al español; catalán, portugués y francés, en planTextMore.ts.
import type { Locale } from "./index";
import { PLAN_MORE } from "./planTextMore";

type Tr = Partial<Record<Exclude<Locale, "es">, string>>;

// textos fijos, tal cual los escribe el planificador
export const EXACT: Record<string, Tr> = {
  // zona de la sesión de carrera
  Carrera: { en: "Race" },
  // pasos de la fuerza del plan (routinePlan.ts) en semanas de descarga o de fase específica
  "Semana de descarga: la mitad de series, mismo peso.": { en: "Recovery week: half the sets, same weight." },
  "Fase específica: 1-2 series menos por ejercicio, lejos del fallo.": { en: "Specific phase: 1-2 fewer sets per exercise, well short of failure." },
  // foco de la semana
  "Base aeróbica: volumen suave, técnica y fuerza. Construir el motor.": { en: "Aerobic base: easy volume, technique and strength. Build the engine." },
  "Construcción: umbral y VO2max. Subir la cilindrada.": { en: "Build: threshold and VO2max. Raise your ceiling." },
  "Específico: ritmo de carrera y tiradas largas de calidad.": { en: "Specific: race pace and quality long runs." },
  "Afinado: menos volumen, mantener chispa. Llegar fresco.": { en: "Taper: less volume, keep the spark. Arrive fresh." },
  "Semana de descarga: asimilar el trabajo. Menos volumen, misma constancia.": { en: "Recovery week: absorb the work. Less volume, same consistency." },
  "Semana de carrera: descansa, hidrátate y confía en el trabajo hecho.": { en: "Race week: rest, hydrate and trust the work you've done." },
  // descripciones
  "Ritmo conversacional. Si la FC sube de zona 2, baja el ritmo sin miedo.": { en: "Conversational pace. If your HR goes above zone 2, slow down without worrying." },
  "Muy suave, para soltar piernas.": { en: "Very easy, to loosen your legs." },
  "Método Galloway: alternar correr suave y caminar rápido. Construye base sin castigar articulaciones.": { en: "Galloway method: alternate easy running and brisk walking. Builds a base without pounding your joints." },
  "Soltar piernas, sin cansarse.": { en: "Loosen your legs without getting tired." },
  "Lo importante es el tiempo en pie, no el ritmo.": { en: "Time on your feet matters, not pace." },
  "Tirada específica: practica ritmo, geles e hidratación del día de la carrera.": { en: "Specific long run: practise race-day pace, gels and hydration." },
  "Empieza muy suave y termina a ritmo maratón los últimos 3 km.": { en: "Start very easy and finish the last 3 km at marathon pace." },
  "Ritmo cómodo y constante. Lleva agua si pasa de 75′.": { en: "Comfortable, steady pace. Take water if it's over 75′." },
  "Técnica y economía de carrera sin fatiga.": { en: "Technique and running economy without fatigue." },
  "Fuerza específica: subidas explosivas con buena técnica.": { en: "Specific strength: explosive climbs with good form." },
  "Cambios de ritmo por sensaciones.": { en: "Pace changes by feel." },
  "Umbral: «cómodamente duro». Podrías decir frases cortas.": { en: "Threshold: «comfortably hard». You could say short sentences." },
  "Intervalos a umbral con recuperación corta.": { en: "Threshold intervals with short recoveries." },
  "Mantener chispa sin acumular fatiga.": { en: "Keep the spark without building fatigue." },
  "La sesión clave del maratón: automatizar el ritmo.": { en: "The key marathon session: make the pace automatic." },
  "Ritmo específico de media maratón.": { en: "Half marathon race pace." },
  "Ritmo específico de 10K.": { en: "10K race pace." },
  "Ritmo específico de 5K.": { en: "5K race pace." },
  "Empieza suave y termina a ritmo maratón: enseña a acabar fuerte sin fatiga.": { en: "Start easy and finish at marathon pace: it teaches you to finish strong without fatigue." },
  "Potencia aeróbica y fuerza.": { en: "Aerobic power and strength." },
  "VO2max: duro pero controlado, todas las series iguales.": { en: "VO2max: hard but controlled, all reps the same." },
  "Velocidad sin fatiga.": { en: "Speed without fatigue." },
  "Velocidad y economía.": { en: "Speed and economy." },
  "VO2max para tener margen a ritmo 10K.": { en: "VO2max so 10K pace feels comfortable." },
  "Mantener el umbral alto durante el bloque específico.": { en: "Keep your threshold high during the specific block." },
  "Carrera como entreno de calidad: disfruta del ambiente sin vaciarte; la importante es la principal.": { en: "Race as a quality workout: enjoy the atmosphere without emptying the tank; the main race is what matters." },
  "Día de pierna: hoy no se corre, para que las piernas no carguen dos veces.": { en: "Leg day: no running today, so your legs aren't loaded twice." },
  "Después de correr o en otro momento del día.": { en: "After your run or at another time of day." },
  "Tren superior: no carga las piernas para correr.": { en: "Upper body: it doesn't tire your legs for running." },
  // títulos
  "Activación pre-carrera": { en: "Pre-race shakeout" },
  "Cuestas cortas": { en: "Short hills" },
  "Cuestas largas": { en: "Long hills" },
  "Fartlek": { en: "Fartlek" },
  "6×200 m ágiles": { en: "6×200 m strides" },
  "Activación ligera": { en: "Light activation" },
  "Fuerza de pierna": { en: "Leg strength" },
  "Cadena posterior y saltos": { en: "Posterior chain and jumps" },
  "Tren superior y core": { en: "Upper body and core" },
  "Fuerza general (cuerpo entero)": { en: "General strength (full body)" },
  "Fuerza general": { en: "General strength" }, // planes hechos antes del nombre largo
  "Fuerza pesada de pierna": { en: "Heavy leg strength" },
  "Cadena posterior + pliometría": { en: "Posterior chain + plyometrics" },
  "Fuerza + pliometría (cuerpo entero)": { en: "Strength + plyometrics (full body)" },
  "Mantenimiento de pierna": { en: "Leg maintenance" },
  "Mantenimiento posterior + reactividad": { en: "Posterior maintenance + reactivity" },
  "Tren superior ligero y core": { en: "Light upper body and core" },
  "Fuerza de mantenimiento": { en: "Maintenance strength" },
  "Pecho y tríceps": { en: "Chest and triceps" },
  "Espalda y bíceps": { en: "Back and biceps" },
  "Hombro y brazos": { en: "Shoulders and arms" },
  // pasos fijos
  "Al final: 4 rectas de 20″ progresivas, recuperando andando": { en: "At the end: 4 × 20″ progressive strides, walking recovery" },
  "5′ caminando a buen ritmo": { en: "5′ brisk walking" },
  "5′ caminando": { en: "5′ walking" },
  "20′ muy suave": { en: "20′ very easy" },
  "4 rectas de 15″ a ritmo carrera": { en: "4 × 15″ strides at race pace" },
  "6 rectas de 20″ a ritmo R, recuperación andando 1′": { en: "6 × 20″ strides at R pace, 1′ walking recovery" },
  "Calienta 10-15′ suave": { en: "Warm up 10-15′ easy" },
  "Si vas muy bien, aprieta solo el último 20 %": { en: "If you feel great, push only the last 20 %" },
  "Vuelta a la calma 10′ suave": { en: "Cool down 10′ easy" },
  "Gel cada 30-40′ y agua en cada avituallamiento desde el km 5.": { en: "A gel every 30-40′ and water at every aid station from km 5." },
  "Un gel hacia la mitad, agua en avituallamientos.": { en: "One gel around halfway, water at aid stations." },
  "Sin geles; agua solo si hace calor.": { en: "No gels; water only if it's hot." },
  "Último 20 %: si vas bien, aprieta. Split negativo = carrera perfecta.": { en: "Last 20 %: if you feel good, push. Negative split = perfect race." },
  "2 rondas: puente glúteo 12, plancha 30″, monster walk con banda 10/lado": { en: "2 rounds: glute bridge 12, plank 30″, band monster walk 10/side" },
  "Movilidad 10′": { en: "Mobility 10′" },
  "3 × 8-12 sentadilla goblet a RPE 7 (te quedan 3 repeticiones)": { en: "3 × 8-12 goblet squat at RPE 7 (3 reps left in the tank)" },
  "3 × 8-10/pierna zancada atrás o step-up a RPE 7": { en: "3 × 8-10/leg reverse lunge or step-up at RPE 7" },
  "3 × 8-12 peso muerto rumano a RPE 7": { en: "3 × 8-12 Romanian deadlift at RPE 7" },
  "3 × 15 elevación de gemelos (rodilla recta) + 3 × 15 sóleo (rodilla flexionada)": { en: "3 × 15 calf raises (straight knee) + 3 × 15 soleus (bent knee)" },
  "Plancha Copenhague 2 × 20″/lado": { en: "Copenhagen plank 2 × 20″/side" },
  "Progresión: cuando hagas el máximo de repeticiones en todas las series, sube el peso": { en: "Progression: when you hit the top of the rep range on every set, add weight" },
  "Saltos suaves primero, frescos: comba 3 × 30″ + pogo 3 × 10": { en: "Easy jumps first, while fresh: jump rope 3 × 30″ + pogo 3 × 10" },
  "3 × 10-12 hip thrust o puente de glúteo a RPE 7": { en: "3 × 10-12 hip thrust or glute bridge at RPE 7" },
  "3 × 3-5 curl nórdico (asistido si hace falta)": { en: "3 × 3-5 Nordic curl (assisted if needed)" },
  "Plancha lateral 2 × 30″/lado": { en: "Side plank 2 × 30″/side" },
  "3 × 8-15 flexiones (o press con mancuernas) a RPE 7": { en: "3 × 8-15 push-ups (or dumbbell press) at RPE 7" },
  "3 × 8-12 remo con mancuerna o remo invertido": { en: "3 × 8-12 dumbbell row or inverted row" },
  "3 × 8-12 press de hombro con mancuernas": { en: "3 × 8-12 dumbbell shoulder press" },
  "3 × 6-10 dominada asistida o jalón": { en: "3 × 6-10 assisted pull-up or lat pulldown" },
  "Core: dead bug 3 × 10 + press Pallof 3 × 10/lado": { en: "Core: dead bug 3 × 10 + Pallof press 3 × 10/side" },
  "3 × 8-12 sentadilla goblet a RPE 7": { en: "3 × 8-12 goblet squat at RPE 7" },
  "3 × 8-15 flexiones y 3 × 8-12 remo": { en: "3 × 8-15 push-ups and 3 × 8-12 rows" },
  "3 × 15 gemelo (rodilla recta) + 3 × 15 sóleo": { en: "3 × 15 calf raises (straight knee) + 3 × 15 soleus" },
  "Core: plancha 3 × 40″, plancha lateral 2 × 30″/lado": { en: "Core: plank 3 × 40″, side plank 2 × 30″/side" },
  "Fuerza pesada (mejora la economía de carrera): 4 × 4-6 sentadilla o búlgara a RPE 7-8": { en: "Heavy strength (improves running economy): 4 × 4-6 squat or Bulgarian split squat at RPE 7-8" },
  "3 × 5/pierna step-up alto con carga": { en: "3 × 5/leg loaded high step-up" },
  "3 × 5-6 peso muerto rumano a RPE 7-8, sin llegar al fallo": { en: "3 × 5-6 Romanian deadlift at RPE 7-8, not to failure" },
  "4 × 6-8 gemelo de pie pesado + 3 × 10 sóleo sentado": { en: "4 × 6-8 heavy standing calf raise + 3 × 10 seated soleus" },
  "Plancha Copenhague 3 × 20″/lado": { en: "Copenhagen plank 3 × 20″/side" },
  "Pliometría primero y con calidad máxima: 3 × 5 saltos al cajón, 3 × 15 pogo, 3 × 20 m multisaltos": { en: "Plyometrics first, at top quality: 3 × 5 box jumps, 3 × 15 pogo, 3 × 20 m bounds" },
  "3 × 5-6 peso muerto rumano a RPE 7-8": { en: "3 × 5-6 Romanian deadlift at RPE 7-8" },
  "3 × 6-8 hip thrust a RPE 8": { en: "3 × 6-8 hip thrust at RPE 8" },
  "3 × 4 curl nórdico": { en: "3 × 4 Nordic curl" },
  "Lejos del día de series: la pliometría no se mezcla con cardio intenso": { en: "Away from interval day: plyometrics don't mix with hard cardio" },
  "3 × 6-8 press de banca o flexiones lastradas a RPE 7-8": { en: "3 × 6-8 bench press or weighted push-ups at RPE 7-8" },
  "3 × 6-8 remo con barra o mancuerna": { en: "3 × 6-8 barbell or dumbbell row" },
  "3 × 5-8 dominadas (lastradas si te sobran)": { en: "3 × 5-8 pull-ups (weighted if they're easy)" },
  "2 × 8 press militar": { en: "2 × 8 overhead press" },
  "Core antirrotación: press Pallof 3 × 10/lado + rueda abdominal 3 × 8": { en: "Anti-rotation core: Pallof press 3 × 10/side + ab wheel 3 × 8" },
  "Pliometría primero: 3 × 5 saltos al cajón + 3 × 15 pogo": { en: "Plyometrics first: 3 × 5 box jumps + 3 × 15 pogo" },
  "4 × 4-6 sentadilla o búlgara a RPE 7-8": { en: "4 × 4-6 squat or Bulgarian split squat at RPE 7-8" },
  "3 × 6-8 remo y 3 × 8 flexiones": { en: "3 × 6-8 rows and 3 × 8 push-ups" },
  "3 × 12 gemelo excéntrico (bajada en 3″)": { en: "3 × 12 eccentric calf raise (3″ lowering)" },
  "2 × 5-6 sentadilla búlgara a RPE 7 (mismo peso que en construcción)": { en: "2 × 5-6 Bulgarian split squat at RPE 7 (same weight as in the build phase)" },
  "2 × 5-6 peso muerto rumano a RPE 7": { en: "2 × 5-6 Romanian deadlift at RPE 7" },
  "2 × 8 gemelo pesado + 2 × 12 sóleo": { en: "2 × 8 heavy calf raise + 2 × 12 soleus" },
  "Objetivo: mantener la fuerza ganada, nunca al fallo": { en: "Goal: keep the strength you've built, never to failure" },
  "2 × 4 saltos al cajón + 2 × 15 pogo": { en: "2 × 4 box jumps + 2 × 15 pogo" },
  "2 × 5 peso muerto rumano a RPE 7": { en: "2 × 5 Romanian deadlift at RPE 7" },
  "2 × 8 hip thrust": { en: "2 × 8 hip thrust" },
  "Corto y explosivo: sin agujetas": { en: "Short and explosive: no soreness" },
  "2 × 10 flexiones": { en: "2 × 10 push-ups" },
  "2 × 10 remo": { en: "2 × 10 rows" },
  "2 × 6 dominadas": { en: "2 × 6 pull-ups" },
  "Core: plancha 2 × 40″ + Pallof 2 × 10/lado": { en: "Core: plank 2 × 40″ + Pallof 2 × 10/side" },
  "2 × 6 saltos al cajón": { en: "2 × 6 box jumps" },
  "2 × 15 gemelo": { en: "2 × 15 calf raises" },
  "Core 10′": { en: "Core 10′" },
  "Core: plancha 2 × 40″": { en: "Core: plank 2 × 40″" },
};

// textos con números o ritmos dentro: [patrón en español, texto en cada idioma con $1, $2…]
export const PATTERNS: [RegExp, Tr][] = [
  [/^Rodaje suave (.+) km$/, { en: "Easy run $1 km" }],
  [/^Recuperación (.+) km$/, { en: "Recovery $1 km" }],
  [/^Correr-caminar (.+)$/, { en: "Run-walk $1" }],
  [/^Tirada larga correr-caminar (.+) km$/, { en: "Run-walk long run $1 km" }],
  [/^Tirada larga (.+) km con (.+) km a ritmo carrera$/, { en: "Long run $1 km with $2 km at race pace" }],
  [/^Tirada larga progresiva (.+) km$/, { en: "Progressive long run $1 km" }],
  [/^Tirada larga (.+) km$/, { en: "Long run $1 km" }],
  [/^Rodaje \+ rectas (.+) km$/, { en: "Easy run + strides $1 km" }],
  [/^Rodaje progresivo (.+) km$/, { en: "Progressive run $1 km" }],
  [/^Tempo (.+)′$/, { en: "Tempo $1′" }],
  [/^Cruceros (\d+)×1,6 km$/, { en: "Cruise intervals $1×1.6 km" }],
  [/^Afinado (.+) km a ritmo carrera$/, { en: "Sharpener $1 km at race pace" }],
  [/^(.+) km a ritmo maratón$/, { en: "$1 km at marathon pace" }],
  [/^(\d+)×3 km a ritmo media$/, { en: "$1×3 km at half marathon pace" }],
  [/^(\d+)×1,6 km a ritmo 10K$/, { en: "$1×1.6 km at 10K pace" }],
  [/^(\d+)×1000 m a ritmo 5K$/, { en: "$1×1000 m at 5K pace" }],
  [/^(\d+)×(\d+) m a ritmo I$/, { en: "$1×$2 m at I pace" }],
  [/^(\d+)×400 m a ritmo R$/, { en: "$1×400 m at R pace" }],
  [/^2×(.+) km a umbral$/, { en: "2×$1 km at threshold" }],
  [/^(.+) \(mantenimiento\)$/, { en: "$1 (maintenance)" }],
  [/^(.+) · carrera B$/, { en: "$1 · B race" }],
  [/^(.+) · carrera C$/, { en: "$1 · C race" }],
  // pasos
  [/^(.+) km a ritmo E \((.+)\)$/, { en: "$1 km at E pace ($2)" }],
  [/^(.+) km muy suave \((.+)\)$/, { en: "$1 km very easy ($2)" }],
  [/^(\d+) × \((.+)′ trote muy suave \+ (.+)′ caminando\)$/, { en: "$1 × ($2′ very easy jog + $3′ walking)" }],
  [/^(.+) km alternando 4′ trote \/ 1′ caminar$/, { en: "$1 km alternating 4′ jog / 1′ walk" }],
  [/^(.+) km a ritmo carrera \((.+)\)$/, { en: "$1 km at race pace ($2)" }],
  [/^(.+) km a ritmo M \((.+)\)$/, { en: "$1 km at M pace ($2)" }],
  [/^Calentamiento (.+) km suave \+ movilidad \+ 3 rectas$/, { en: "Warm-up $1 km easy + mobility + 3 strides" }],
  [/^Vuelta a la calma: (.+) km suave$/, { en: "Cool-down: $1 km easy" }],
  [/^(\d+) × 30″ en cuesta \(6-8 %\) fuerte, bajada trotando$/, { en: "$1 × 30″ hard uphill (6-8 %), jog down" }],
  [/^(\d+) × \(1′ rápido a ritmo T-I \+ 1′ suave\)$/, { en: "$1 × (1′ fast at T-I pace + 1′ easy)" }],
  [/^(.+) km continuos a ritmo T \((.+)\)$/, { en: "$1 km continuous at T pace ($2)" }],
  [/^(\d+) × 1,6 km a ritmo T \((.+)\), rec 1′ trote$/, { en: "$1 × 1.6 km at T pace ($2), 1′ jog recovery" }],
  [/^(\d+) × (.+) km a ritmo carrera \((.+)\), rec 2′ trote$/, { en: "$1 × $2 km at race pace ($3), 2′ jog recovery" }],
  [/^(\d+) × (.+) km a ritmo carrera \((.+)\), rec 2′$/, { en: "$1 × $2 km at race pace ($3), 2′ recovery" }],
  [/^(\d+) × 1,6 km a ritmo carrera \((.+)\), rec 90″$/, { en: "$1 × 1.6 km at race pace ($2), 90″ recovery" }],
  [/^(\d+) × 1000 m a ritmo carrera \((.+)\), rec 2′ trote$/, { en: "$1 × 1000 m at race pace ($2), 2′ jog recovery" }],
  [/^(\d+) × 90″ en cuesta fuerte, bajada trotando$/, { en: "$1 × 90″ hard uphill, jog down" }],
  [/^(\d+) × (\d+) m a ritmo I \((.+)\), rec trote igual de largo$/, { en: "$1 × $2 m at I pace ($3), equal-length jog recovery" }],
  [/^6 × 200 m a ritmo R \((.+)\), rec 200 m andando$/, { en: "6 × 200 m at R pace ($1), 200 m walking recovery" }],
  [/^(\d+) × 400 m a ritmo R \((.+)\), rec 400 m trote$/, { en: "$1 × 400 m at R pace ($2), 400 m jog recovery" }],
  [/^(\d+) × 1000 m a ritmo I \((.+)\), rec 2′30″$/, { en: "$1 × 1000 m at I pace ($2), 2′30″ recovery" }],
  [/^2 × (.+) km a ritmo T \((.+)\), rec 2′$/, { en: "2 × $1 km at T pace ($2), 2′ recovery" }],
  [/^Corre a ritmo de umbral \((.+)\), «cómodamente duro»$/, { en: "Run at threshold pace ($1), «comfortably hard»" }],
  [/^Salida: primeros 3-5 km algo más lentos \((.+)\) — no te dejes llevar\.$/, { en: "Start: first 3-5 km a bit slower ($1) — don't get carried away." }],
  [/^Cuerpo de la carrera a (.+) \/km, ajustando por esfuerzo en las subidas\.$/, { en: "Main part of the race at $1 /km, adjusting by effort on the climbs." }],
  [/^Tiempo previsto: (.+) \((.+) \/km medio\)\.$/, { en: "Predicted time: $1 ($2 /km average)." }],
  [/^Recuperación tras (.+): descanso, paseos o algo muy suave si apetece\. Luego empieza la preparación de la siguiente\.$/, { en: "Recovery after $1: rest, walks or something very easy if you feel like it. Then the build-up for the next one starts." }],
  [/^Recuperación: descanso, paseos o algo muy suave si apetece\. Luego empieza la preparación de la siguiente\.$/, { en: "Recovery: rest, walks or something very easy if you feel like it. Then the build-up for the next one starts." }],
];

/** Un texto del plan en el idioma (si no hay traducción, se queda en español). */
// descripción de la fuerza del plan con una rutina tuya (routinePlan.ts), sin el español
type NotEs = Exclude<Locale, "es">;
const ROUTINE_ONLY: Record<NotEs, (name: string) => string> = {
  en: (n) => `Your routine “${n}”.`,
  ca: (n) => `La teva rutina «${n}».`,
  pt: (n) => `A tua rotina «${n}».`,
  fr: (n) => `Ta routine « ${n} ».`,
};
const ROUTINE_PLUS: Record<NotEs, (name: string, legs: boolean) => string> = {
  en: (n, legs) => `Your routine “${n}” and, marked with +, what the plan adds to work ${legs ? "your whole legs" : "your whole upper body"}.`,
  ca: (n, legs) => `La teva rutina «${n}» i, marcat amb +, el que li falta del pla per treballar ${legs ? "tota la cama" : "tot el tren superior"}.`,
  pt: (n, legs) => `A tua rotina «${n}» e, marcado com +, o que lhe falta do plano para trabalhar ${legs ? "a perna toda" : "todo o tronco superior"}.`,
  fr: (n, legs) => `Ta routine « ${n} » et, marqué d'un +, ce que le plan ajoute pour travailler ${legs ? "toute la jambe" : "tout le haut du corps"}.`,
};

export function planText(s: string, locale: Locale): string {
  if (!s) return s;
  // los km se guardan con punto («Tirada larga 12.5 km»): coma decimal en todos los idiomas menos en inglés
  const decimals = (x: string) => (locale === "en" ? x : x.replace(/(\d)\.(\d)/g, "$1,$2"));
  if (locale === "es") return decimals(s);
  // lo que el plan añade a una rutina tuya («+ 3 × 8-12 press de hombro…»): se traduce lo de después del «+ »
  if (s.startsWith("+ ")) return `+ ${planText(s.slice(2), locale)}`;
  // «Tu rutina «Pierna» y, marcado con +, lo que le falta… <descripción de la plantilla>» (routinePlan.ts)
  const mine = /^Tu rutina «(.+?)»(?: y, marcado con \+, lo que le falta del plan para trabajar (toda la pierna|todo el tren superior))?\. ?([\s\S]*)$/.exec(s);
  if (mine) {
    const [, name, part, rest] = mine;
    const head = part ? ROUTINE_PLUS[locale](name, part === "toda la pierna") : ROUTINE_ONLY[locale](name);
    return rest ? `${head} ${planText(rest, locale)}` : head;
  }
  const more = locale === "en" ? undefined : PLAN_MORE[locale];
  const exact = EXACT[s]?.[locale] ?? more?.exact[s];
  if (exact) return exact;
  for (let i = 0; i < PATTERNS.length; i++) {
    const [re, tr] = PATTERNS[i];
    const out = tr[locale] ?? more?.patterns[i];
    if (out && re.test(s)) return decimals(s.replace(re, out));
  }
  return decimals(s);
}
