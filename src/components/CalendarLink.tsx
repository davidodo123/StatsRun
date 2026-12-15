"use client";

import { useActionState, useState } from "react";
import { newCalendarLink, revokeCalendarLink, type CalendarLinkState } from "@/app/actions";
import { translator, type Locale } from "@/lib/i18n";

/** Crear, cambiar o anular el enlace para ver el plan en la app Calendario. El enlace solo se ve justo después de crearlo. */
export function CalendarLink({ active, locale = "es" }: { active: boolean; locale?: Locale }) {
  const t = translator(locale);
  const [state, action, pending] = useActionState<CalendarLinkState, FormData>(newCalendarLink, {});
  const [copied, setCopied] = useState(false);
  // al anularlo, el enlace que se acababa de crear tampoco vale: fuera
  const url = active ? state.url : undefined;
  return (
    <div className="space-y-3 text-sm">
      <p className="text-ink-2">{t("cal.suscritoTexto")}</p>
      {url ? (
        <div className="space-y-2 rounded-xl border border-accent p-3">
          <p className="font-semibold">{t("cal.enlaceListo")}</p>
          <code className="block break-all rounded-lg bg-surface-2 p-2 text-xs">{url}</code>
          <div className="flex flex-wrap gap-2">
            {/* webcal:// abre la app Calendario con «Suscribirse» */}
            <a href={url.replace(/^https?:/, "webcal:")} className="btn not-android text-sm">
              {t("cal.abrir")}
            </a>
            <button
              type="button"
              className="btn btn-ghost text-sm"
              onClick={() =>
                navigator.clipboard.writeText(url).then(
                  () => setCopied(true),
                  () => setCopied(false),
                )
              }
            >
              {copied ? t("hk.copiada") : t("cal.copiar")}
            </button>
          </div>
          <p className="text-xs text-muted">{t("cal.google")}</p>
        </div>
      ) : (
        <form action={action}>
          <button className={active ? "btn btn-ghost" : "btn"} disabled={pending}>
            {pending ? t("hk.creando") : active ? t("cal.cambiar") : t("cal.crear")}
          </button>
          {active && <p className="mt-1 text-xs text-muted">{t("cal.cambiarAviso")}</p>}
        </form>
      )}
      <p className="text-xs text-muted">{t("cal.privado")}</p>
      {active && (
        <form action={revokeCalendarLink}>
          <button className="text-xs text-muted underline hover:text-critical">{t("cal.anular")}</button>
        </form>
      )}
    </div>
  );
}
