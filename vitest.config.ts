import { defineConfig } from "vitest/config";

// las pruebas traducen en los cinco idiomas: como el servidor, cargan todos los textos (lib/i18n/all.ts)
export default defineConfig({
  test: { setupFiles: ["./src/lib/i18n/all.ts"] },
});
