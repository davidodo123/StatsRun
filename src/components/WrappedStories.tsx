"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { translator, type Locale } from "@/lib/i18n";
import { Icon } from "./icons";
import type { WrappedSlide } from "./WrappedSlides";

const SLIDE_MS = 7000;

/**
 * Historias a pantalla completa (como las de Instagram): tocar a la derecha pasa, a la izquierda vuelve,
 * mantener pulsado para. Avanzan solas salvo con «reducir movimiento». En la última, compartir la imagen del resumen.
 */
export function WrappedStories({ slides, locale, closeHref, shareUrl, shareTitle }: { slides: WrappedSlide[]; locale: Locale; closeHref: string; shareUrl: string; shareTitle: string }) {
  const t = translator(locale);
  const router = useRouter();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [auto, setAuto] = useState(true);
  const [sharing, setSharing] = useState(false);
  const held = useRef(0); // cuándo se empezó a pulsar (0 si no): para no pasar al soltar tras mantener
  const last = slides.length - 1;
  const lime = slides[i]?.lime; // sobre lima, barras y X en negro

  const go = useCallback((d: number) => setI((x) => Math.min(last, Math.max(0, x + d))), [last]);
  // al soltar tras mantener pulsado (pausa) no se pasa; un toque, el teclado o un clic sin puntero, sí
  const tap = (d: number) => {
    const long = held.current && Date.now() - held.current >= 400;
    held.current = 0;
    if (!long) go(d);
  };
  const close = useCallback(() => router.push(closeHref), [router, closeHref]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la preferencia solo existe en el navegador
    setAuto(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!auto || paused || i === last) return;
    const id = setTimeout(() => go(1), SLIDE_MS);
    return () => clearTimeout(id);
  }, [i, paused, auto, last, go]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, close]);

  const share = async () => {
    setSharing(true);
    try {
      const blob = await fetch(shareUrl).then((r) => (r.ok ? r.blob() : Promise.reject()));
      const file = new File([blob], "zancavolt-resumen.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: shareTitle });
      else {
        // sin compartir del sistema (ordenador): se descarga
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      // cancelado o sin conexión: no pasa nada
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex justify-center bg-black" role="dialog" aria-modal aria-roledescription="historias" aria-label={shareTitle}>
      <div className="relative h-full w-full max-w-md overflow-hidden">
        {/* la historia: el ancho de la pantalla y su alto; si es muy larga, se desliza */}
        <div key={i} className="h-full overflow-y-auto [animation:fadein_.35s_ease-out]">
          {slides[i].node}
        </div>

        {/* zonas para tocar: un tercio para volver, el resto para pasar; mantener pulsado para */}
        <button
          type="button"
          aria-label={t("wr.anterior")}
          className="absolute inset-y-0 left-0 w-1/3"
          onPointerDown={() => ((held.current = Date.now()), setPaused(true))}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
          onClick={() => tap(-1)}
        />
        {i < last && (
          <button
            type="button"
            aria-label={t("wr.siguiente")}
            className="absolute inset-y-0 right-0 w-2/3"
            onPointerDown={() => ((held.current = Date.now()), setPaused(true))}
            onPointerUp={() => setPaused(false)}
            onPointerLeave={() => setPaused(false)}
            onClick={() => tap(1)}
          />
        )}

        {/* barras de progreso y cerrar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex gap-1">
            {slides.map((_, k) => (
              <span key={k} className={`h-1 min-w-0 flex-1 overflow-hidden rounded-full ${lime ? "bg-black/20" : "bg-white/25"}`}>
                <span
                  className={`block h-full rounded-full ${lime ? "bg-black" : "bg-white"} ${k === i && auto && i < last ? "[animation:wr-progress_linear_forwards]" : ""}`}
                  style={{ width: k < i || (k === i && (!auto || i === last)) ? "100%" : k === i && auto ? undefined : "0%", animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                />
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t("wr.cerrar")}
          className={`absolute right-2 top-[max(1.25rem,calc(env(safe-area-inset-top)+0.5rem))] z-10 grid h-11 w-11 place-items-center rounded-full ${lime ? "text-black" : "text-white"}`}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {i === last && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex gap-2 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={share} disabled={sharing} className="btn flex-1 py-4 text-base tracking-wider uppercase">
              <Icon name="share" className="h-5 w-5" />
              {t("wr.fin.compartir")}
            </button>
            <button type="button" onClick={close} className="btn btn-ghost px-5 py-4">
              {t("wr.cerrar")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
