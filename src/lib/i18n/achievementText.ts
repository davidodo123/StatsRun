// Nombre y explicación de cada logro en el idioma, a partir de su id («streak-7», «plan-25»…).
import type { Achievement } from "../engine/profile";
import type { Key, T } from "./index";

export function logroDetail(a: Achievement, t: T): string {
  const i = a.id.indexOf("-");
  const [kind, n] = [a.id.slice(0, i), a.id.slice(i + 1)];
  if (kind === "dist") return t("lg.d.dist", { km: Number(n) < 21 ? n : Number(n).toFixed(1) });
  if (kind === "pace" || kind === "strength") return t(`lg.d.${kind}`);
  if (a.id === "plan-perfect-week") return t("lg.d.plan-perfect-week");
  if (kind === "total" || kind === "week" || kind === "streak" || kind === "plan") return t(`lg.d.${kind}` as Key, { n });
  return t(`lg.d.${a.id}` as Key);
}

/** Nombre de un logro en el idioma. */
export function logroTitle(a: Achievement, t: T): string {
  const [kind, n] = [a.id.slice(0, a.id.indexOf("-")), a.id.slice(a.id.indexOf("-") + 1)];
  if (kind === "total" || kind === "week" || kind === "streak" || kind === "plan") return n === "perfect-week" ? t("lg.plan-perfect-week") : t(`lg.${kind}` as Key, { n });
  if (kind === "pace") {
    const [d, sec] = n.split("-");
    return t("lg.pace", { d, m: Number(sec) / 60 });
  }
  if (kind === "strength") return n === "1" ? t("lg.strength1") : t("lg.strength", { n });
  return t(`lg.${a.id}` as Key);
}
