// PostHog (métricas y errores, servidor en Europa) solo para quien acepta las métricas, y cargado después de pintar:
// son ~100 KB que antes se descargaban al abrir la app aunque no se usaran.
import type { PostHog } from "posthog-js";
import { CONSENT_KEY } from "@/components/analyticsConsent";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
export const analyticsEnabled = Boolean(token);

let ready: Promise<PostHog> | undefined;

function load(): Promise<PostHog> {
  return (ready ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(token!, {
      // por la propia web (next.config: /ingest → eu.i.posthog.com): así no lo cortan los bloqueadores
      api_host: "/ingest",
      ui_host: "https://eu.posthog.com",
      defaults: "2026-08-30",
      persistence: "localStorage+cookie",
      advanced_disable_flags: true,
      // sin grabaciones de pantalla ni clics automáticos: solo qué páginas se visitan y los errores; nunca datos de salud
      autocapture: false,
      disable_session_recording: true,
      capture_exceptions: true,
      person_profiles: "identified_only",
    });
    return posthog;
  }));
}

export function consented(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === "si";
  } catch {
    return false;
  }
}

/** Hace algo con PostHog si está activo; solo lo descarga si se aceptaron las métricas (o `force`, al aceptarlas). */
export function withPosthog(fn: (ph: PostHog) => void, force = false) {
  if (!analyticsEnabled || (!force && !consented() && !ready)) return;
  load()
    .then(fn)
    .catch(() => undefined);
}

/** Cuando la página ha cargado y el navegador está libre. */
export function onIdle(go: () => void) {
  const idle = () => ("requestIdleCallback" in window ? window.requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500));
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}

/** Al abrir la app: si se aceptaron las métricas, PostHog después de pintar. */
export function startAnalyticsWhenIdle() {
  if (analyticsEnabled && consented()) onIdle(() => withPosthog(() => undefined));
}
