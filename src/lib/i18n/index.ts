// Idiomas de la app. El español es el original: sus claves mandan y los demás tienen que traducirlas todas
// (TypeScript avisa si falta alguna). Funciona igual en el servidor y en el navegador: el idioma llega como prop.
// Para no mandar al móvil los cinco idiomas (141 KB), aquí solo va el español (generated/es.json); los demás se registran:
// en el servidor, todos (all.ts, desde instrumentation.ts); en el navegador, el de cada uno (public/i18n/, antes de pintar).
import type { es } from "./es";
import type { AREAS } from "./areas";
import ES from "./generated/es.json";

export const LOCALES = ["es", "en", "ca", "pt", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";
/** Cookie con el idioma elegido en este dispositivo (además se guarda en la cuenta). */
export const LANG_COOKIE = "rio_lang";

/** Cada idioma con su nombre en ese idioma (así se reconoce en el selector). */
export const LOCALE_NAMES: Record<Locale, string> = { es: "Español", en: "English", ca: "Català", pt: "Português", fr: "Français" };
// para Intl (fechas y números)
const INTL: Record<Locale, string> = { es: "es-ES", en: "en-GB", ca: "ca-ES", pt: "pt-PT", fr: "fr-FR" };

// textos base (es.ts y compañía) más los de cada zona (areas/)
// todas las claves de todas las zonas (por zona, no solo las comunes)
type KeysOf<A> = A extends { es: infer E } ? keyof E : never;
type AreaKey = KeysOf<(typeof AREAS)[number]>;
export type Key = keyof typeof es | AreaKey;
export type Dict = Record<Key, string>;
const ES_DICT = ES as Dict;

// los idiomas cargados: en el servidor, los cinco; en el navegador, el de cada uno (lo deja public/i18n/<idioma>.js en self.__I18N__)
type Registry = Partial<Record<Locale, Dict>>;
const registry = (): Registry => ((globalThis as { __I18N__?: Registry }).__I18N__ ??= {});

/** Deja disponibles estos idiomas para translator() (all.ts lo hace con los cinco). */
export function registerDicts(dicts: Registry) {
  Object.assign(registry(), dicts);
}

// en el navegador, un idioma que no ha llegado (p. ej. un móvil sin la cookie del idioma, con el de la cuenta en otro):
// se apunta en la cookie y se recarga una vez para que llegue; mientras, en español
function missing(locale: Locale) {
  if (typeof window === "undefined") return;
  try {
    if (sessionStorage.getItem("rio-i18n-recarga") === locale) return;
    sessionStorage.setItem("rio-i18n-recarga", locale);
    document.cookie = `${LANG_COOKIE}=${locale}; path=/; max-age=${365 * 86400}; samesite=lax`;
    setTimeout(() => location.reload(), 0);
  } catch {}
}

export const isLocale = (x: unknown): x is Locale => typeof x === "string" && (LOCALES as readonly string[]).includes(x);

/** Traductor: t("nav.inicio"), t("inicio.hola", { nombre: "David" }) sustituye {nombre}. */
export function translator(locale: Locale) {
  let d = locale === "es" ? ES_DICT : registry()[locale];
  if (!d) {
    missing(locale);
    d = ES_DICT;
  }
  const dict = d;
  return (key: Key, vars?: Record<string, string | number>) => {
    let s = dict[key] ?? ES_DICT[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}
export type T = ReturnType<typeof translator>;

/** «domingo 25 oct» en el idioma (la fecha va en AAAA-MM-DD). */
export function weekdayDate(date: string, locale: Locale): string {
  const d = new Date(`${date}T00:00:00Z`);
  const weekday = d.toLocaleDateString(INTL[locale], { weekday: "long", timeZone: "UTC" });
  return `${weekday} ${dayMonth(date, locale)}`;
}

/** «lun 26 oct» / «Mon 26 Oct»: día de la semana abreviado y fecha. */
export function shortWeekdayDate(date: string, locale: Locale): string {
  const w = new Date(`${date}T00:00:00Z`).toLocaleDateString(INTL[locale], { weekday: "short", timeZone: "UTC" }).replace(/\.$/, "");
  return `${w} ${dayMonth(date, locale)}`;
}

/** Locale de Intl para números y fechas («es-ES», «en-GB»…). */
export const intlLocale = (locale: Locale) => INTL[locale];

/** «25 oct» / «25 Oct» en el idioma. */
export function dayMonth(date: string, locale: Locale): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(INTL[locale], { day: "numeric", month: "short", timeZone: "UTC" }).replace(/\.$/, "");
}

/** Nombre corto del día de la semana (0 = lunes): «L», «M»… en español; «M», «T»… en inglés. */
export function weekdayInitials(locale: Locale): string[] {
  return Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(INTL[locale], { weekday: "narrow", timeZone: "UTC" }).toUpperCase(),
  );
}
