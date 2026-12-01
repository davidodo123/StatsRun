// Lo que descarga el navegador al abrir una pantalla (como en el móvil, 390 px): peticiones, KB y precargas.
//   node scripts/movil/red.mjs <cookie.txt> /ruta [/otra …]
// · BASE=http://localhost:3005 · ESPERA=8000 (ms tras abrir) · LENTA=1 (red móvil lenta: 1,6 Mb/s, 150 ms)
// Solo para el servidor local.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3005";
const ESPERA = Number(process.env.ESPERA ?? 8000);
const [cookieFile, ...routes] = process.argv.slice(2);
if (!cookieFile || !routes.length) throw new Error("Uso: node scripts/movil/red.mjs <cookie.txt> /ruta …");
const profile = mkdtempSync(path.join(tmpdir(), "red-"));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60 && !targets; i++) {
  await wait(250);
  try {
    targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  } catch {}
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
const reqs = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result ?? m.error);
    pending.delete(m.id);
  }
  if (m.method === "Network.requestWillBeSent") reqs.set(m.params.requestId, { url: m.params.request.url, headers: m.params.request.headers, t0: m.params.timestamp, bytes: 0 });
  if (m.method === "Network.loadingFinished" && reqs.has(m.params.requestId)) Object.assign(reqs.get(m.params.requestId), { bytes: m.params.encodedDataLength, t1: m.params.timestamp });
};
const send = (method, params = {}) => new Promise((r) => (pending.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));

const host = new URL(BASE).hostname;
await send("Network.enable");
await send("Network.setCookie", { name: "sr_session", value: readFileSync(cookieFile, "utf8").trim(), domain: host, path: "/" });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
if (process.env.LENTA === "1") await send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
await send("Page.enable");
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: 'try { localStorage.setItem("rio-avisos-luego", String(Date.now() + 864e5)); localStorage.setItem("pacelab-install-dismissed", "1"); localStorage.setItem("rio-metricas", "no"); } catch {}',
});

for (const route of routes) {
  reqs.clear();
  await send("Page.navigate", { url: `${BASE}${route}` });
  await wait(ESPERA);
  const list = [...reqs.values()].filter((r) => r.t1);
  const kb = (xs) => Math.round(xs.reduce((s, r) => s + r.bytes, 0) / 1024);
  const rsc = list.filter((r) => r.headers?.RSC === "1" || r.headers?.rsc === "1" || /[?&]_rsc=/.test(r.url));
  const js = list.filter((r) => r.url.endsWith(".js"));
  console.log(`${route}: ${list.length} peticiones, ${kb(list)} KB · JS ${kb(js)} KB · precargas/datos ${rsc.length} (${kb(rsc)} KB)`);
  for (const r of rsc.sort((a, b) => b.bytes - a.bytes).slice(0, 12)) console.log(`   ${Math.round(r.bytes / 1024)} KB  ${r.url.replace(BASE, "").replace(/[?&]_rsc=[^&]*/, "")}`);
}
ws.close();
chrome.kill();
await wait(500);
rmSync(profile, { recursive: true, force: true });
