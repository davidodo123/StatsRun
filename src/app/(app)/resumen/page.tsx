import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Empty, Loading, PageHeader } from "@/components/ui";
import { Icon } from "@/components/icons";
import { getDb } from "@/lib/db";
import { viewToday } from "@/lib/analysis";
import { getT } from "@/lib/i18n/server";
import { intlLocale } from "@/lib/i18n";
import { availablePeriods, periodBounds, periodKey } from "@/lib/engine/wrapped";

export const metadata: Metadata = { title: "Resúmenes" };

export default function WrappedListPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const [db, today, { t, locale }] = await Promise.all([getDb(), viewToday(), getT()]);
  const list = availablePeriods(db.activities, today);
  const nf = (n: number) => n.toLocaleString(intlLocale(locale), { maximumFractionDigits: 0 });
  // lo de cada periodo para la tarjeta: actividades y km corriendo
  const sums = (from: string, to: string) => {
    const xs = db.activities.filter((a) => a.date >= from && a.date <= to);
    return { n: xs.length, km: xs.filter((a) => a.sport === "run").reduce((s, a) => s + a.distanceM, 0) / 1000 };
  };
  const years = list.filter((p) => p.kind === "year");
  const months = list.filter((p) => p.kind === "month");

  return (
    <div>
      <PageHeader title={t("wr.lista.titulo")} subtitle={t("wr.lista.sub")} />
      {!list.length && <Empty title={t("wr.lista.vacio")} />}
      {years.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.lista.anios")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {years.map((p) => {
              const { from, to } = periodBounds(p);
              const s = sums(from, to);
              return (
                <Link key={periodKey(p)} href={`/resumen/${periodKey(p)}`} className="flex items-center justify-between gap-3 rounded-2xl bg-accent p-5 text-black">
                  <span className="min-w-0">
                    <span className="block font-display text-6xl leading-none">{p.year}</span>
                    <span className="mt-1 block text-sm font-semibold text-black/70">
                      {t("wr.act", { n: nf(s.n) })}
                      {s.km >= 1 && ` · ${nf(s.km)} km`}
                      {today < to && ` · ${t("wr.lista.hastaHoy")}`}
                    </span>
                  </span>
                  <Icon name="play" className="h-8 w-8 shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      )}
      {months.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{t("wr.lista.meses")}</h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {months.map((p) => {
              const { from, to } = periodBounds(p);
              const s = sums(from, to);
              // «Noviembre 2026» (con «de» no cabía en dos columnas)
              const name = `${new Date(`${from}T12:00:00Z`).toLocaleDateString(intlLocale(locale), { month: "long", timeZone: "UTC" })} ${p.year}`;
              return (
                <li key={periodKey(p)}>
                  <Link href={`/resumen/${periodKey(p)}`} className="block rounded-xl border border-line bg-surface p-3 hover:border-accent">
                    <span className="block truncate font-semibold first-letter:uppercase">{name}</span>
                    <span className="block text-xs text-ink-2">
                      {s.n === 1 ? t("wr.act1") : t("wr.act", { n: nf(s.n) })}
                      {s.km >= 1 && ` · ${nf(s.km)} km`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
