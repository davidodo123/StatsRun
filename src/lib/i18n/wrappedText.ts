// Nombre del periodo de un resumen en el idioma: «noviembre» / «2026» y «Tu noviembre» / «Tu 2026».
import type { Wrapped } from "../engine/wrapped";
import { intlLocale, translator, type Locale } from "./index";

/** «noviembre» o «2026», en el idioma. */
export function periodName(w: Pick<Wrapped, "period">, locale: Locale): string {
  if (w.period.kind === "year") return String(w.period.year);
  return new Date(Date.UTC(w.period.year, w.period.month - 1, 15)).toLocaleDateString(intlLocale(locale), { month: "long", timeZone: "UTC" });
}

/** «Tu noviembre» / «Tu 2026». */
export function periodTitle(w: Pick<Wrapped, "period">, locale: Locale): string {
  const t = translator(locale);
  return w.period.kind === "year" ? t("wr.tuAnio", { anio: w.period.year }) : t("wr.tuMes", { mes: periodName(w, locale) });
}
