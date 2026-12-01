import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/Pwa";
import { NativeBridge } from "@/components/NativeBridge";
import { RotateHint } from "@/components/RotateHint";
import I18N_FILES from "@/lib/i18n/generated/files.json";

// Antes de pintar, los textos del idioma de este móvil (el español ya va dentro): el de la cookie o, sin ella, el del
// navegador (lo mismo que hace el servidor). Bloquea a propósito: así no se ve nunca un texto sin traducir.
const I18N_LOADER = `(function(){try{var F=${JSON.stringify(I18N_FILES)};var m=document.cookie.match(/(?:^|; )rio_lang=([a-z]{2})/);var l=m&&m[1];if(!l){var n=navigator.languages||[navigator.language||""];for(var i=0;i<n.length;i++){var c=String(n[i]).slice(0,2).toLowerCase();if(F[c]||c==="es"){l=c;break}}}if(l&&F[l])document.write('<script src="'+F[l]+'"><\\/script>')}catch(e){}})();`;

// estilo Volt (elegido por David 2026-10-24): Inter para el texto y Anton, condensada, solo en títulos y cifras grandes
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const heading = Anton({ subsets: ["latin"], weight: "400", variable: "--font-heading", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Zancavolt", template: "%s · Zancavolt" },
  description: "Planes de entrenamiento adaptados a ti y a tu carrera, con estadísticas avanzadas y Strava.",
  applicationName: "Zancavolt",
  appleWebApp: { capable: true, title: "Zancavolt", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  // el color de las barras (no el del fondo): el iPhone lo usa para lo que queda fuera de la página
  themeColor: "#0f0f0f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // a pantalla completa en iPhone (barra de estado translúcida): los márgenes usan env(safe-area-inset-*)
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // fondo negro ya en la etiqueta: mientras llega la hoja de estilos (cobertura mala) no se ve una pantalla en blanco
    <html lang="es" className={`h-full antialiased ${body.variable} ${heading.variable}`} style={{ backgroundColor: "#0f0f0f", colorScheme: "dark" }}>
      <head>
        {/* tiene que llegar antes de pintar (ver I18N_LOADER) */}
        <script dangerouslySetInnerHTML={{ __html: I18N_LOADER }} />
      </head>
      <body className="flex min-h-full" style={{ backgroundColor: "#000", color: "#fff" }}>
        {children}
        <ServiceWorkerRegister />
        <NativeBridge />
        <RotateHint />
      </body>
    </html>
  );
}
