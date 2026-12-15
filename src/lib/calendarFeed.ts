// El plan como calendario suscrito (formato iCalendar, RFC 5545): un evento de día entero por sesión.
// Lo lee la app Calendario del iPhone, Google Calendar u Outlook desde /api/calendario/<clave>.ics.
import type { Db, PlannedSession } from "./types";
import { fmtPaceRange } from "./format";
import { addDays } from "./dates";
import { intlLocale, isLocale, translator, type Locale } from "./i18n";
import { planText } from "./i18n/planText";
import { sessionLabel } from "./pushMessage";

/** Texto de una propiedad: la barra, la coma, el punto y coma y los saltos de línea van escapados. */
const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");

/** Las líneas no pueden pasar de 75 bytes: se parten y la siguiente empieza con un espacio (sin cortar una letra con tilde). */
export function foldLine(line: string): string {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > 75) {
      out.push(cur);
      cur = " ";
      bytes = 1;
    }
    cur += ch;
    bytes += n;
  }
  return [...out, cur].join("\r\n");
}

const compactDate = (d: string) => d.replaceAll("-", "");

/** Lo que sale al abrir el evento: distancia, tiempo y ritmo, para qué es la sesión y sus pasos. */
function details(s: PlannedSession, locale: Locale): string {
  const facts = [
    s.distanceKm > 0 && `${s.distanceKm.toLocaleString(intlLocale(locale))} km`,
    s.durationMin > 0 && `~${s.durationMin} min`,
    s.pace && s.type !== "strength" && fmtPaceRange(s.pace),
    s.zone && planText(s.zone, locale),
  ].filter(Boolean);
  const steps = s.steps.map((x, i) => `${i + 1}. ${planText(x, locale)}`);
  return [facts.join(" · "), planText(s.description, locale), steps.join("\n")].filter(Boolean).join("\n\n");
}

/** Calendario con todas las sesiones del plan (vacío si no hay plan: quien está suscrito no ve un error). */
export function planCalendar(db: Pick<Db, "plan" | "lang">, now: Date, appUrl: string): string {
  const locale: Locale = isLocale(db.lang) ? db.lang : "es";
  const t = translator(locale);
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const sessions = (db.plan?.weeks.flatMap((w) => w.sessions) ?? []).sort(
    (a, b) => a.date.localeCompare(b.date) || Number(a.type === "strength") - Number(b.type === "strength"),
  );
  // una sesión cambiada de día conserva su id y puede coincidir con el de otra: cada evento necesita el suyo
  const seen = new Map<string, number>();
  const events = sessions.flatMap((s) => {
    const n = (seen.get(s.id) ?? 0) + 1;
    seen.set(s.id, n);
    return [
      "BEGIN:VEVENT",
      `UID:${escape(n > 1 ? `${s.id}-${n}` : s.id)}@zancavolt`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compactDate(s.date)}`,
      `DTEND;VALUE=DATE:${compactDate(addDays(s.date, 1))}`, // el final no cuenta: el día siguiente
      `SUMMARY:${escape(sessionLabel(s, locale))}`,
      `DESCRIPTION:${escape(details(s, locale))}`,
      `URL:${appUrl}/plan/actual`,
      "TRANSP:TRANSPARENT", // no te marca como ocupado todo el día
      "END:VEVENT",
    ];
  });
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Zancavolt//Plan//ES",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "NAME:Zancavolt",
      "X-WR-CALNAME:Zancavolt",
      `X-WR-CALDESC:${escape(t("cal.suscritoDesc"))}`,
      // cada cuánto pedirlo (es una sugerencia: manda el calendario de cada uno)
      "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
      "X-PUBLISHED-TTL:PT1H",
      ...events,
      "END:VCALENDAR",
    ]
      .map(foldLine)
      .join("\r\n") + "\r\n"
  );
}
