import { describe, expect, it } from "vitest";
import { EXACT, PATTERNS, planText } from "./planText";
import { PLAN_MORE } from "./planTextMore";

describe("textos del plan en catalán, portugués y francés", () => {
  for (const [lang, more] of Object.entries(PLAN_MORE)) {
    it(`${lang}: los mismos textos fijos que en español, ni uno de más`, () => {
      expect(Object.keys(more.exact).sort()).toEqual(Object.keys(EXACT).sort());
    });
    it(`${lang}: un patrón por cada patrón español, con los mismos huecos`, () => {
      expect(more.patterns).toHaveLength(PATTERNS.length);
      PATTERNS.forEach(([, tr], i) => {
        const holes = (t: string) => (t.match(/\$\d/g) ?? []).sort().join();
        expect(holes(more.patterns[i]), `${lang} patrón ${i}`).toBe(holes(tr.en!));
      });
    });
  }

  it("traduce títulos y pasos con números", () => {
    expect(planText("Tirada larga 14 km", "fr")).toBe("Sortie longue 14 km");
    expect(planText("Rodaje suave 6 km", "ca")).toBe("Rodatge suau 6 km");
    expect(planText("5 × 1,6 km a ritmo T (4:50 /km), rec 1′ trote", "pt")).toBe("5 × 1,6 km a ritmo T (4:50 /km), rec. 1′ trote");
    expect(planText("Fuerza general (cuerpo entero)", "fr")).toBe("Renfo général (corps entier)");
  });

  it("lo que no está, en español", () => {
    expect(planText("Algo nuevo", "ca")).toBe("Algo nuevo");
  });
});

describe("decimales de los km del plan", () => {
  it("coma en español y en los demás; punto en inglés", () => {
    expect(planText("Tirada larga 12.5 km", "es")).toBe("Tirada larga 12,5 km");
    expect(planText("Tirada larga 12.5 km", "fr")).toBe("Sortie longue 12,5 km");
    expect(planText("Tirada larga 12.5 km", "en")).toBe("Long run 12.5 km");
  });
  it("los ritmos no cambian", () => {
    expect(planText("8 km a ritmo E (5:43–6:29 /km)", "es")).toBe("8 km a ritmo E (5:43–6:29 /km)");
  });
});

describe("Fuerza del plan con una rutina tuya", () => {
  it("traduce lo añadido con «+» y la descripción, sin tocar el nombre de la rutina", () => {
    expect(planText("+ Core: dead bug 3 × 10 + press Pallof 3 × 10/lado", "en")).toBe("+ Core: dead bug 3 × 10 + Pallof press 3 × 10/side");
    expect(planText("Semana de descarga: la mitad de series, mismo peso.", "fr")).toBe("Semaine de récupération : moitié moins de séries, même charge.");
    const d = "Tu rutina «Pierna fuerte» y, marcado con +, lo que le falta del plan para trabajar toda la pierna. Base aeróbica: volumen suave, técnica y fuerza. Construir el motor.";
    expect(planText(d, "en")).toBe("Your routine “Pierna fuerte” and, marked with +, what the plan adds to work your whole legs. Aerobic base: easy volume, technique and strength. Build the engine.");
    expect(planText("Tu rutina «Torso».", "pt")).toBe("A tua rotina «Torso».");
    expect(planText(d, "es")).toBe(d);
  });
});
