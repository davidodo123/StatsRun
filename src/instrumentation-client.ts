// Métricas y errores con PostHog (servidor en Europa). Solo si hay clave del proyecto y el usuario acepta
// (components/Analytics.tsx): sin aceptar, no se descarga ni se guarda nada. Se carga después de pintar (lib/posthogLazy.ts).
import { startAnalyticsWhenIdle } from "./lib/posthogLazy";

startAnalyticsWhenIdle();
