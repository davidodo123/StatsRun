import { ImageResponse } from "next/og";
import { getUserId } from "@/lib/session";
import { readDbNow as getDb } from "@/lib/db";
import { ACCENT } from "@/lib/shareCard";
import { intlLocale, isLocale, translator, type Key } from "@/lib/i18n";
import { buildWrapped, parsePeriod, periodOpen } from "@/lib/engine/wrapped";
import { findExercise } from "@/lib/strength/catalog";
import { todayLocal } from "@/lib/dates";
import { fmtDuration } from "@/lib/format";
import { periodTitle } from "@/lib/i18n/wrappedText";

const LOGO = (
  <svg width="56" height="56" viewBox="0 0 64 64" style={{ marginRight: 18 }}>
    <rect width="64" height="64" rx="14" fill={ACCENT} />
    <path d="M14 46l12-20 8 12 6-8 10 16z" fill="#000" />
  </svg>
);

// Imagen del resumen del mes o del año (1080 × 1920) para compartir en una historia
export async function GET(req: Request, { params }: RouteContext<"/api/resumen/[periodo]">) {
  const uid = await getUserId();
  if (!uid) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const period = parsePeriod((await params).periodo);
  const today = todayLocal();
  if (!period || !periodOpen(period, today)) return Response.json({ error: "No existe" }, { status: 404 });
  const db = await getDb(uid);
  const w = buildWrapped({ activities: db.activities, health: db.health, profile: db.profile, musclesOf: (id) => findExercise(db, id) }, period, today);
  if (!w) return Response.json({ error: "No existe" }, { status: 404 });
  const lang = new URL(req.url).searchParams.get("lang");
  const locale = isLocale(lang) ? lang : isLocale(db.lang) ? db.lang : "es";
  const t = translator(locale);
  const nf = (n: number, d = 0) => n.toLocaleString(intlLocale(locale), { maximumFractionDigits: d });
  const records = w.records.length + (w.strength?.records.length ?? 0);
  // lo grande: los km si corre; si no, los entrenos de fuerza; si no, las actividades
  const [big, bigLabel] = w.run ? [nf(w.run.km, w.run.km < 100 ? 1 : 0), t("wr.fin.km")] : w.strength ? [String(w.strength.count), t("wr.fin.fuerza")] : [String(w.count), t("wr.fin.actividades")];
  const stats: [string, string][] = [];
  stats.push([nf(w.count), t("wr.fin.actividades")], [nf(w.totalSec / 3600), t("wr.fin.horas")], [String(w.activeDays), t("wr.d.dias")]);
  if (w.run && w.strength) stats.push([String(w.strength.count), t("wr.fin.fuerza")]);
  if (records) stats.push([String(records), t("wr.fin.records")]);
  if (w.run) stats.push([`${nf(w.run.longest.km, 1)} km`, t("wr.dest.larga")]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#000000", color: "#ffffff", padding: "110px 80px 90px" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 34, color: "#a6a6a6", letterSpacing: 2 }}>
          {LOGO}
          ZANCAVOLT
        </div>
        <div style={{ marginTop: 80, fontSize: 120, lineHeight: 1, letterSpacing: -3, display: "flex", textTransform: "uppercase" }}>{periodTitle(w, locale)}</div>
        {!w.complete && <div style={{ marginTop: 16, fontSize: 36, color: "#a6a6a6" }}>{t("wr.hastaHoy")}</div>}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ fontSize: 300, lineHeight: 1, color: ACCENT, letterSpacing: -10, display: "flex" }}>{big}</div>
          <div style={{ fontSize: 48, display: "flex" }}>{bigLabel}</div>
          {w.records.slice(0, 3).map((r) => (
            <div key={r.distance} style={{ display: "flex", alignItems: "center", fontSize: 38, color: "#d0d0d0", marginTop: 18 }}>
              <div style={{ width: 22, height: 22, borderRadius: 11, background: ACCENT, marginRight: 18 }} />
              {`${t(`ra.d${r.distance}` as Key)} · ${fmtDuration(r.sec)}`}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", borderTop: "2px solid #262626", paddingTop: 40 }}>
          {stats.slice(0, 6).map(([v, label]) => (
            <div key={label} style={{ width: "50%", display: "flex", flexDirection: "column", marginBottom: 34 }}>
              <div style={{ fontSize: 30, color: "#a6a6a6" }}>{label}</div>
              <div style={{ fontSize: 66, letterSpacing: -1 }}>{v}</div>
            </div>
          ))}
        </div>
        {w.type && (
          <div style={{ display: "flex", alignSelf: "flex-start", marginTop: 10, background: ACCENT, color: "#000", borderRadius: 999, padding: "12px 30px", fontSize: 38, textTransform: "uppercase" }}>
            {t(`wr.t.${w.type}` as Key)}
          </div>
        )}
      </div>
    ),
    { width: 1080, height: 1920, headers: { "Cache-Control": "private, no-store" } },
  );
}
