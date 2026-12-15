/** Dirección pública de la app, sin barra al final. */
export const appUrl = () => (process.env.APP_URL ?? "https://run-in-out.vercel.app").replace(/\/$/, "");
