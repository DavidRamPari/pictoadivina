import * as arte from "./arte.js";
import * as datos from "./datos.js";
import * as motor from "./motor.js";
import * as audio from "./audio.js";
import { app, ir } from "./estado.js";
import * as titere from "./titere.js";
import * as mundo from "./mundo.js";
import { montarJuego, tecla, vistaActual } from "./juego.js";
import { montarDocente, abrirPuerta } from "./docente.js";

function aplicarAjustes() {
  const a = datos.ajustes();
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.toggle("suave", !!a.suave || reducido);
  document.documentElement.classList.toggle("narrador", !!a.narrador);
  audio.elegirVoz();
  document.querySelectorAll(".js-sonido").forEach((b) => {
    b.innerHTML = arte.icono(a.sonido ? "sonido" : "silencio");
    b.setAttribute("aria-label", a.sonido ? "Quitar el sonido" : "Activar el sonido");
    b.title = a.sonido ? "Quitar el sonido" : "Activar el sonido";
  });
}

function vigilarInsignia() {
  let marco = null;
  const marcar = () => {
    const f = document.getElementById("nl-badge-frame");
    if (f && f !== marco) {
      marco = f;
      new MutationObserver(marcar).observe(f, { attributes: true });
    }
    const hay = !!f && f.getClientRects().length > 0;
    if (hay === document.documentElement.classList.contains("con-insignia")) return;
    document.documentElement.classList.toggle("con-insignia", hay);
    window.dispatchEvent(new Event("resize"));
  };
  new MutationObserver(marcar).observe(document.body, { childList: true });
  marcar();
}

mundo.montar();
montarJuego();
montarDocente();
app.alTerminar = mundo.alTerminarPartida;
aplicarAjustes();
vigilarInsignia();

document.addEventListener("click", (ev) => {
  if (ev.target.closest(".js-sonido")) {
    datos.cambiarAjuste("sonido", !datos.ajustes().sonido);
    if (!datos.ajustes().sonido) audio.callar();
    aplicarAjustes();
  } else if (ev.target.closest("#b-docente")) abrirPuerta();
});
document.addEventListener("pictoadivina:ajustes", aplicarAjustes);
let ultimoGesto = 0;
function gestoNarrador(t) {
  const ahora = performance.now();
  if (ahora - ultimoGesto < 3500 || t.estadoNombre === "duerme") return;
  if (t.clips && t.clips.some((k) => k.cat === "accion" && k.sale == null)) return;
  ultimoGesto = ahora;
  t.accion("asiente");
}
audio.alVoz((ev) => {
  if (ev.tipo === "fin") return titere.todos().forEach((t) => t.voz(ev));
  const capa = [...document.querySelectorAll("#capas .yachi.titere")];
  const lista = capa.length ? capa.slice(-1) : [...document.querySelectorAll(".pantalla:not([hidden]) .yachi.titere")];
  if (datos.ajustes().narrador) {
    if (ev.tipo === "inicio") lista.forEach((n) => n.__titere && gestoNarrador(n.__titere));
    return;
  }
  lista.forEach((n) => n.__titere && n.__titere.voz(ev));
});
function botonPrincipal() {
  const capa = document.querySelector("#capas > :last-child");
  const zona = capa || document.querySelector(".pantalla:not([hidden])");
  const visible = (b) => !b.hidden && !b.disabled && b.offsetParent !== null && getComputedStyle(b).visibility !== "hidden";
  const b = [...zona.querySelectorAll(".btn.enorme, .btn.grande")].find(visible) || (capa ? [...capa.querySelectorAll(".btn")].find(visible) : null);
  return b || null;
}

document.addEventListener("keydown", (ev) => {
  const t = ev.target.tagName;
  if (t === "SELECT" || t === "INPUT" || t === "TEXTAREA" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === "Enter" && t !== "BUTTON" && t !== "A") {
    const b = botonPrincipal();
    if (b) b.click();
    return;
  }
  if (document.querySelector("#capas > *")) return;
  if (app.pantalla === "juego") tecla(ev);
});

if (new URLSearchParams(location.search).has("prueba")) window.PICTOADIVINA = { app, ir, datos, motor, vista: vistaActual };

const minimo = new Promise((r) => setTimeout(r, document.documentElement.classList.contains("suave") ? 0 : 1600));
motor.cargar(mundo.avanceCarga).then(async () => {
  await minimo;
  await mundo.amanecer();
  window.PICTOADIVINA_LISTO = true;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("../../sw.js").catch(() => {});
}).catch((e) => {
  console.error(e);
  mundo.errorCarga(e);
});
