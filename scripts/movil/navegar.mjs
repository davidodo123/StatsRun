// Cuánto tarda cambiar de pantalla tocando el menú (como en el móvil, 390 px), con red móvil simulada.
//   node scripts/movil/navegar.mjs <cookie.txt> /inicio /destino1 /destino2 …
// Abre la primera, espera a que se precargue lo que toque y va tocando el enlace de cada destino (vuelve a la
// primera entre uno y otro). Mide del toque a que la dirección cambia y la página nueva está pintada.
// · BASE=http://localhost:3005 · LENTA=0 (sin simular red) · VECES=2 · LAT=1200 (ms de cada petición: servidor frío o lejos)
// Solo para el servidor local.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3005";
const VECES = Number(process.env.VECES ?? 2);
const [cookieFile, start, ...targets] = process.argv.slice(2);
if (!cookieFile || !start || !targets.length) throw new Error("Uso: node scripts/movil/navegar.mjs <cookie.txt> /inicio /destino …");
const profile = mkdtempSync(path.join(tmpdir(), "nav-"));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let list;
for (let i = 0; i < 60 && !list; i++) {
  await wait(250);
  try {
    list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  } catch {}
}
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result ?? m.error);
    pending.delete(m.id);
  }
};
const send = (method, params = {}) => new Promise((r) => (pending.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;

const host = new URL(BASE).hostname;
await send("Network.enable");
await send("Network.setCookie", { name: "sr_session", value: readFileSync(cookieFile, "utf8").trim(), domain: host, path: "/" });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
// móvil normal: 4G regular y un procesador 4 veces más lento que el del ordenador
if (process.env.LENTA !== "0") {
  await send("Network.emulateNetworkConditions", { offline: false, latency: Number(process.env.LAT ?? 120), downloadThroughput: 500000, uploadThroughput: 200000 });
  await send("Emulation.setCPUThrottlingRate", { rate: 4 });
}
await send("Page.enable");
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: 'try { localStorage.setItem("rio-avisos-luego", String(Date.now() + 864e5)); localStorage.setItem("pacelab-install-dismissed", "1"); localStorage.setItem("rio-metricas", "no"); } catch {}',
});

const t0 = Date.now();
await send("Page.navigate", { url: `${BASE}${start}` });
await evaluate(`new Promise((r) => { const ok = () => document.readyState === "complete" ? r() : setTimeout(ok, 50); ok(); })`);
console.log(`abrir ${start}: ${Date.now() - t0} ms`);
await wait(6000); // que se precargue lo que toque

for (let v = 1; v <= VECES; v++)
  for (const to of targets) {
    // toca el enlace del destino y espera a que la dirección cambie y la página haya pintado (dos fotogramas)
    const ms = await evaluate(`new Promise((r) => {
      const a = [...document.querySelectorAll('a[href="${to}"]')].find((x) => x.offsetParent);
      if (!a) return r(-1);
      const t = performance.now();
      const done = () => requestAnimationFrame(() => requestAnimationFrame(() => r(Math.round(performance.now() - t))));
      let moved = 0;
      const check = () => {
        if (!moved && location.pathname === "${to}") moved = Math.round(performance.now() - t);
        return moved && !document.querySelector('[aria-busy="true"], .animate-pulse') ? done() : setTimeout(check, 16);
      };
      const _r = r;
      r = (ms) => _r(moved + " / " + ms);
      a.click();
      check();
    })`);
    console.log(`  ${v}ª vez ${start} → ${to}: ${ms === -1 ? "sin enlace visible" : `${ms} ms (cambia / completa)`}`);
    await wait(1500);
    const back = await evaluate(`new Promise((r) => { const a = [...document.querySelectorAll('a[href="${start}"]')].find((x) => x.offsetParent); if (!a) return r(false); a.click(); const c = () => location.pathname === "${start}" ? r(true) : setTimeout(c, 16); c(); })`);
    if (!back) await send("Page.navigate", { url: `${BASE}${start}` });
    await wait(2500);
  }
ws.close();
chrome.kill();
await wait(500);
rmSync(profile, { recursive: true, force: true });
