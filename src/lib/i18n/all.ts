// Los textos de los cinco idiomas, para el servidor, las pruebas y los scripts. Al importarlo, translator() ya los tiene.
// En el navegador no se importa nunca: el español va dentro (generated/es.json) y el idioma de cada uno llega en su
// propio archivo (public/i18n/, scripts/build-i18n.ts) antes de pintar.
import { es } from "./es";
import { en } from "./en";
import { ca } from "./ca";
import { pt } from "./pt";
import { fr } from "./fr";
import { AREAS } from "./areas";
import { registerDicts, type Dict, type Locale } from "./index";

const merge = (l: Locale, base: Record<string, string>) => Object.assign({}, base, ...AREAS.map((a) => a[l])) as Dict;
export const ALL_DICTS: Record<Locale, Dict> = { es: merge("es", es), en: merge("en", en), ca: merge("ca", ca), pt: merge("pt", pt), fr: merge("fr", fr) };

registerDicts(ALL_DICTS);
