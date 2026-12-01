// Textos de cada idioma para el navegador (antes de `next build` y `next dev`):
// - src/lib/i18n/generated/es.json: el español, que va dentro de la app (es la base y el de por defecto).
// - public/i18n/<idioma>.<huella>.js: los demás, uno por idioma; el móvil baja solo el suyo antes de pintar (layout.tsx).
// - src/lib/i18n/generated/files.json: qué archivo es de cada idioma (la huella cambia si cambian sus textos).
// Uso: npx jiti scripts/build-i18n.ts   ·   --comprobar: falla si lo generado no está al día (lo usa la prueba).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { ALL_DICTS } from "../src/lib/i18n/all";
import { LOCALES } from "../src/lib/i18n";

export function i18nFiles() {
  const out: Record<string, string> = {};
  const files: Record<string, string> = {};
  for (const l of LOCALES) {
    const json = JSON.stringify(ALL_DICTS[l]);
    if (l === "es") {
      out["src/lib/i18n/generated/es.json"] = `${json}\n`;
      continue;
    }
    const js = `(self.__I18N__=self.__I18N__||{})[${JSON.stringify(l)}]=${json};\n`;
    const name = `${l}.${createHash("sha256").update(js).digest("hex").slice(0, 10)}.js`;
    out[`public/i18n/${name}`] = js;
    files[l] = `/i18n/${name}`;
  }
  out["src/lib/i18n/generated/files.json"] = `${JSON.stringify(files, null, 2)}\n`;
  return out;
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/build-i18n.ts")) {
  const out = i18nFiles();
  if (process.argv.includes("--comprobar")) {
    const stale = Object.entries(out).filter(([p, c]) => !existsSync(p) || readFileSync(p, "utf8") !== c);
    if (stale.length) {
      console.error(`Textos sin generar: ${stale.map(([p]) => p).join(", ")} (npx jiti scripts/build-i18n.ts)`);
      process.exit(1);
    }
  } else {
    mkdirSync("src/lib/i18n/generated", { recursive: true });
    mkdirSync("public/i18n", { recursive: true });
    // fuera los de antes (otra huella)
    for (const f of readdirSync("public/i18n")) if (!out[`public/i18n/${f}`]) rmSync(`public/i18n/${f}`);
    for (const [p, c] of Object.entries(out)) writeFileSync(p, c);
    console.log(`Textos por idioma: ${Object.keys(out).length} archivos`);
  }
}
