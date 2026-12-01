import "server-only";
// los textos de los cinco idiomas (por si algo traduce antes de que instrumentation.ts los cargue)
import "./all";
import { cookies, headers } from "next/headers";
import { getDb } from "../db";
import { viewCache } from "../session";
import { DEFAULT_LOCALE, LANG_COOKIE, LOCALES, isLocale, translator, type Locale } from "./index";
import { SERVER_TEXT } from "./serverText";

/**
 * Idioma para pintar: el de la cookie de este dispositivo; si no hay, el guardado en la cuenta (otro dispositivo,
 * o tras iniciar sesión); si no, español. En la caché privada, como el resto de vistas.
 */
export async function viewLocale(): Promise<Locale> {
  "use cache: private";
  viewCache();
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLocale(c)) return c;
  try {
    const lang = (await getDb()).lang;
    if (isLocale(lang)) return lang;
  } catch {}
  return DEFAULT_LOCALE;
}

/** Idioma y traductor para un componente del servidor. */
export async function getT() {
  const locale = await viewLocale();
  return { locale, t: translator(locale) };
}

/** Sin sesión (pantallas de entrada): la cookie del idioma o, si no hay, el idioma del navegador. */
export async function loginLocale(): Promise<Locale> {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLocale(c)) return c;
  // «en-GB,en;q=0.9,es;q=0.8» → el primero que tengamos
  const wanted = ((await headers()).get("accept-language") ?? "").split(",").map((p) => p.split(";")[0].trim().slice(0, 2).toLowerCase());
  return wanted.find((l): l is Locale => (LOCALES as readonly string[]).includes(l)) ?? DEFAULT_LOCALE;
}

/** Mensaje de una acción del servidor (escrito en español) en el idioma de este dispositivo (serverText.ts). */
export async function say(es: string): Promise<string> {
  const locale = await loginLocale();
  return locale === "es" ? es : (SERVER_TEXT[es]?.[locale] ?? es);
}

/** Igual, con huecos: sayWith("{n} días guardados.", { n: 3 }). */
export async function sayWith(es: string, vars: Record<string, string | number>): Promise<string> {
  return (await say(es)).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}
