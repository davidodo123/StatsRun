import Link from "next/link";
import type { Activity } from "@/lib/types";
import { bannerPeriod, periodBounds, periodKey, periodOpen } from "@/lib/engine/wrapped";
import { translator, type Locale } from "@/lib/i18n";
import { periodName } from "@/lib/i18n/wrappedText";
import { Icon } from "./icons";

/** En Inicio: «Ya está tu resumen de noviembre» (la primera semana del mes siguiente) o «Tu 2026» (del 1 de diciembre al 15 de enero). */
export function WrappedBanner({ activities, today, locale }: { activities: Activity[]; today: string; locale: Locale }) {
  const p = bannerPeriod(today);
  if (!p || !periodOpen(p, today)) return null;
  const { from, to } = periodBounds(p);
  if (!activities.some((a) => a.date >= from && a.date <= to && a.date <= today)) return null;
  const t = translator(locale);
  const title = p.kind === "year" ? t("wr.banner.anio", { anio: p.year }) : t("wr.banner.mes", { mes: periodName({ period: p }, locale) });
  return (
    <Link href={`/resumen/${periodKey(p)}`} className="mb-4 flex items-center gap-4 rounded-2xl bg-accent p-4 text-black">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-black text-accent">
        <Icon name="play" className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-2xl leading-tight uppercase">{title}</span>
        <span className="block text-sm text-black/70">{t("wr.banner.sub")}</span>
      </span>
      <span className="shrink-0 text-sm font-bold uppercase">{t("wr.banner.ver")} →</span>
    </Link>
  );
}
