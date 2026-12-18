import type { NextConfig } from "next";
import { EXERCISE_IMG_SOURCE } from "./src/lib/strength/labels";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // el indicador de desarrollo tapaba «Cerrar sesión» en la barra lateral (abajo a la izquierda)
  devIndicators: { position: "bottom-right" },
  partialPrefetching: true,
  // métricas de PostHog (servidor de Europa) por la propia web: así no las cortan los bloqueadores
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: "https://eu-assets.i.posthog.com/static/:path*" },
      { source: "/ingest/array/:path*", destination: "https://eu-assets.i.posthog.com/array/:path*" },
      { source: "/ingest/:path*", destination: "https://eu.i.posthog.com/:path*" },
      // fotos de los ejercicios por nuestra dirección (ver labels.ts)
      { source: "/ejercicio-img/:path*", destination: `${EXERCISE_IMG_SOURCE}/:path*` },
    ];
  },
  // los textos de cada idioma llevan su huella en el nombre (scripts/build-i18n.ts): se pueden guardar para siempre
  async headers() {
    const forever = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    // las fotos de los ejercicios tampoco cambian (commit fijo): que Vercel y el móvil las guarden
    return [
      { source: "/i18n/:file*", headers: forever },
      { source: "/ejercicio-img/:path*", headers: forever },
    ];
  },
  skipTrailingSlashRedirect: true,
  // la imagen para compartir compone el muñeco con las imágenes de public/cuerpo: que vayan con la función
  outputFileTracingIncludes: { "/api/compartir/*": ["./public/cuerpo/**/*"] },
  experimental: {
    // el build avisa cuando la versión de Next.js instalada tiene un fallo de seguridad publicado
    agentUpgrade: "security",
    // volver a una pestaña ya vista en los últimos 30 s es instantáneo; las acciones que guardan datos la refrescan igual
    staleTimes: { dynamic: 30 },
    // las fotos de los entrenos llegan reducidas (~150-300 KB), pero con el resto del formulario pueden pasar de 1 MB
    serverActions: { bodySizeLimit: "2mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
