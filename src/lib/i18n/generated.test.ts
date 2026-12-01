import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { i18nFiles } from "../../../scripts/build-i18n";
import { translator } from "./index";

describe("Textos por idioma para el navegador", () => {
  it("lo generado está al día con los textos (npx jiti scripts/build-i18n.ts)", () => {
    for (const [path, content] of Object.entries(i18nFiles())) {
      expect(existsSync(path), path).toBe(true);
      expect(readFileSync(path, "utf8") === content, `${path} no está al día`).toBe(true);
    }
  });

  it("el español va dentro y los demás llegan registrados", () => {
    expect(translator("es")("nav.inicio")).toBe("Inicio");
    expect(translator("en")("nav.inicio")).not.toBe("Inicio");
  });
});
