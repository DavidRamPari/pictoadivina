const VERSION = "pictoadivina-v16";
const INMUTABLE = /\/(vendor|datos\/pictogramas)\//;
const F = "codigo/frontend/";
const PY = "codigo/backend/pictoadivina/";
const BASE = ["./", "index.html", F, F + "index.html", F + "icono.svg", F + "manifest.webmanifest",
  ...["base", "mundo", "juego", "docente"].map((n) => F + "css/" + n + ".css"),
  ...["main", "arte", "titere", "labios", "escenas", "audio", "datos", "docente", "estado", "ia", "informe", "juego", "motor", "mundo", "ui", "util"].map((n) => F + "js/" + n + ".js"),
  F + "vendor/jspdf/jspdf.umd.min.js",
  ...["fredoka-latin-500", "fredoka-latin-600", "fredoka-latin-700", "nunito-latin-600", "nunito-latin-700", "nunito-latin-800"].map((n) => F + "vendor/fuentes/" + n + "-normal.woff2"),
  ...["pyodide.js", "pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"].map((n) => F + "vendor/pyodide/" + n),
  ...["__init__", "datos", "catalogo", "lenguaje", "informacion", "juego", "politicas", "perfil", "simulador", "banco", "progreso", "director", "consejos", "sesion"].map((n) => PY + n + ".py"),
  "datos/catalogo.json", "datos/escenarios.json", "datos/banco_escenarios.json", "codigo/ia_models/modelos/q_tabla.json"];

async function guardarPictogramas() {
  try {
    const cache = await caches.open(VERSION);
    const catalogo = await (await fetch("datos/catalogo.json")).json();
    const fichas = Object.values(catalogo.respuestas).concat(Object.values(catalogo.apoyo));
    for (const ficha of fichas) {
      const url = "datos/pictogramas/" + ficha.arasaac + ".png";
      if (ficha.arasaac && !(await cache.match(url))) await cache.add(url).catch(() => {});
    }
  } catch (e) {}
}

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(VERSION).then((cache) => Promise.all(BASE.map((url) => cache.add(url).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
    guardarPictogramas();
  })());
});

async function primeroCache(pedido) {
  const cache = await caches.open(VERSION);
  const guardado = await cache.match(pedido, { ignoreSearch: true });
  if (guardado) return guardado;
  const respuesta = await fetch(pedido);
  if (respuesta.ok) cache.put(pedido, respuesta.clone());
  return respuesta;
}

async function primeroRed(pedido) {
  const cache = await caches.open(VERSION);
  try {
    const respuesta = await fetch(pedido);
    if (respuesta.ok) cache.put(pedido, respuesta.clone());
    return respuesta;
  } catch (e) {
    const guardado = await cache.match(pedido, { ignoreSearch: true });
    if (guardado) return guardado;
    throw e;
  }
}

self.addEventListener("fetch", (ev) => {
  const pedido = ev.request;
  if (pedido.method !== "GET" || new URL(pedido.url).origin !== location.origin) return;
  ev.respondWith(INMUTABLE.test(pedido.url) ? primeroCache(pedido) : primeroRed(pedido));
});
