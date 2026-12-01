import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Loading } from "@/components/ui";
import { WrappedStories } from "@/components/WrappedStories";
import { wrappedSlides } from "@/components/WrappedSlides";
import { periodName } from "@/lib/i18n/wrappedText";
import { getDb } from "@/lib/db";
import { viewToday } from "@/lib/analysis";
import { viewFriends } from "@/lib/authView";
import { requireViewerId } from "@/lib/session";
import { getT } from "@/lib/i18n/server";
import { buildWrapped, parsePeriod, periodOpen } from "@/lib/engine/wrapped";
import { findExercise } from "@/lib/strength/catalog";

export const metadata: Metadata = { title: "Resumen" };

export default function WrappedPage({ params }: PageProps<"/resumen/[periodo]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/resumen/[periodo]">["params"] }) {
  const [{ periodo }, db, today, uid, { t, locale }] = await Promise.all([params, getDb(), viewToday(), requireViewerId(), getT()]);
  const period = parsePeriod(periodo);
  if (!period || !periodOpen(period, today)) notFound();
  const w = buildWrapped({ activities: db.activities, health: db.health, profile: db.profile, musclesOf: (id) => findExercise(db, id) }, period, today);
  if (!w) notFound();
  const partnerName = w.partner ? (await viewFriends(uid)).find((f) => f.id === w.partner!.id)?.name : undefined;
  const slides = wrappedSlides(w, { name: db.profile?.name, sex: db.profile?.sex, bodyKg: db.profile?.weightKg, partnerName }, locale);
  return <WrappedStories slides={slides} locale={locale} closeHref="/resumen" shareUrl={`/api/resumen/${w.key}?lang=${locale}`} shareTitle={t("wr.fin.textoCompartir", { periodo: periodName(w, locale) })} />;
}
