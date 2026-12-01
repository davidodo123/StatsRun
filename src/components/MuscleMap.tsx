import Image from "next/image";
import { translator, type Locale } from "@/lib/i18n";
import type { Muscle } from "@/lib/strength/labels";
import type { Sex } from "@/lib/types";
import { PHOTO_BACK, PHOTO_FRONT, PHOTO_H, PHOTO_MIRROR, PHOTO_W, photoPath, type PhotoShape } from "@/lib/strength/bodyPhoto";

// muñeco realista (public/cuerpo): hombre o mujer según el perfil; mismo encuadre, así que los contornos sirven para los dos
const BODY = { male: "hombre", female: "mujer" } as const;

// Un lado del cuerpo: la imagen en gris y encima, en lima, cada músculo según las series que ha recibido.
// El lima se mezcla con la imagen (overlay) para que se vean las fibras y las sombras del músculo, y se recorta
// con la silueta (la imagen no tiene fondo) para que no se salga del cuerpo.
function Figure({ src, shapes, label, sets, full, heightClass = "h-64" }: { src: string; shapes: PhotoShape[]; label: string; sets: Partial<Record<Muscle, number>>; full: number; heightClass?: string }) {
  const lit = shapes.filter((s) => (sets[s.m] ?? 0) > 0);
  const paths = lit.map((s, i) => (
    <path key={i} d={photoPath(s.pts)} fill="var(--accent)" fillOpacity={0.35 + 0.65 * Math.min(1, sets[s.m]! / full)}>
      <title>{`${sets[s.m]!.toLocaleString("es-ES")} series`}</title>
    </path>
  ));
  return (
    <figure className="flex-1 text-center">
      <div className={`relative isolate mx-auto w-fit ${heightClass}`} role="img" aria-label={`Músculos trabajados, vista de ${label.toLowerCase()}`}>
        <Image src={src} alt="" width={PHOTO_W} height={PHOTO_H} unoptimized className="h-full w-auto" />
        <svg
          viewBox={`0 0 ${PHOTO_W} ${PHOTO_H}`}
          className="absolute inset-0 h-full w-full mix-blend-overlay"
          style={{ maskImage: `url(${src})`, maskSize: "100% 100%", WebkitMaskImage: `url(${src})`, WebkitMaskSize: "100% 100%" }}
          aria-hidden
        >
          <defs>
            <filter id="mm-suave">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>
          <g filter="url(#mm-suave)">
            <g>{paths}</g>
            <g transform={PHOTO_MIRROR}>{paths}</g>
          </g>
        </svg>
      </div>
      {label && <figcaption className="text-xs text-muted">{label}</figcaption>}
    </figure>
  );
}

/** Delante y detrás; color pleno a partir de `full` series. */
export function MuscleMap({ sets, full = 10, locale = "es", sex = "male" }: { sets: Partial<Record<Muscle, number>>; full?: number; locale?: Locale; sex?: Sex }) {
  const t = translator(locale);
  const body = BODY[sex] ?? BODY.male;
  return (
    <div className="flex gap-2">
      <Figure src={`/cuerpo/${body}-delante.webp`} shapes={PHOTO_FRONT} label={t("mm.delante")} sets={sets} full={full} />
      <Figure src={`/cuerpo/${body}-detras.webp`} shapes={PHOTO_BACK} label={t("mm.detras")} sets={sets} full={full} />
    </div>
  );
}

// la zona más grande de un músculo en una vista: su área y su centro (en %), para poner su número encima
function biggest(shapes: PhotoShape[], m: Muscle): { area: number; x: number; y: number } | undefined {
  let best: { area: number; x: number; y: number } | undefined;
  for (const sh of shapes.filter((x) => x.m === m)) {
    const p = sh.pts;
    let area = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < p.length; i += 2) {
      const [x0, y0, x1, y1] = [p[i], p[i + 1], p[(i + 2) % p.length], p[(i + 3) % p.length]];
      const cross = x0 * y1 - x1 * y0;
      area += cross;
      cx += (x0 + x1) * cross;
      cy += (y0 + y1) * cross;
    }
    if (!area) continue;
    const c = { area: Math.abs(area / 2), x: (cx / (3 * area) / PHOTO_W) * 100, y: (cy / (3 * area) / PHOTO_H) * 100 };
    if (!best || c.area > best.area) best = c;
  }
  return best;
}

/**
 * Para el resumen del mes o del año: el muñeco grande con los músculos más trabajados en lima pleno y su
 * puesto encima (1, 2, 3); el resto, en gris, para que se vea de un vistazo.
 */
export function MuscleTop({ sets, top, sex = "male", className = "h-[44vh] max-h-96" }: { sets: Partial<Record<Muscle, number>>; top: Muscle[]; sex?: Sex; className?: string }) {
  const body = BODY[sex] ?? BODY.male;
  const shown = Object.fromEntries(top.filter((m) => sets[m]).map((m) => [m, 10])) as Partial<Record<Muscle, number>>;
  const sides = [
    { src: `/cuerpo/${body}-delante.webp`, shapes: PHOTO_FRONT },
    { src: `/cuerpo/${body}-detras.webp`, shapes: PHOTO_BACK },
  ];
  // cada número, en la vista donde su músculo se ve más grande
  const where = new Map(top.map((m) => {
    const [f, b] = sides.map((x) => biggest(x.shapes, m));
    return [m, (b?.area ?? 0) > (f?.area ?? 0) ? 1 : 0];
  }));
  return (
    <div className="flex justify-center gap-1">
      {sides.map(({ src, shapes }, side) => {
        const badges = top.flatMap((m, i) => {
          const c = where.get(m) === side ? biggest(shapes, m) : undefined;
          return c ? [{ m, n: i + 1, x: c.x, y: c.y }] : [];
        });
        return (
          <div key={src} className="relative">
            <Figure src={src} shapes={shapes} label="" sets={shown} full={10} heightClass={className} />
            {badges.map((b) => (
              <span
                key={b.m}
                className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent font-display text-base text-black ring-2 ring-black"
                style={{ left: `${b.x}%`, top: `${b.y}%` }}
                aria-hidden
              >
                {b.n}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
