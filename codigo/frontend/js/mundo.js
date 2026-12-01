import * as arte from "./arte.js";
import * as escenas from "./escenas.js";
import * as datos from "./datos.js";
import * as motor from "./motor.js";
import * as audio from "./audio.js";
import { app, ir, registrar, progreso, vestir, expresion, clasesRopa, ropaPuesta, cambiarRopa } from "./estado.js";
import { $, $$, el, html, esc, espera, soloFecha } from "./util.js";
import { figurita, imagen, confeti, modal, aviso, rutaImagen, NIVEL_FIGURITA, NOMBRE_FIGURITA } from "./ui.js";
import { LUGARES } from "./escenas.js";
import * as titere from "./titere.js";

const NS = "http://www.w3.org/2000/svg";
export const CREDITOS = "Pictogramas: Sergio Palao. Origen: ARASAAC (https://arasaac.org). Licencia: CC BY-NC-SA. Propiedad: Gobierno de Aragón (España).";
const suave = () => document.documentElement.classList.contains("suave");

export function formularioEstudiante(inicial, alGuardar, alCancelar) {
  let avatar = inicial.avatar || "sol";
  const f = html(`<form class="quien-form">
    <label for="f-apodo">Apodo o código (sin apellidos)</label>
    <input id="f-apodo" maxlength="18" autocomplete="off" required>
    <span id="f-av-tit">Dibujo</span>
    <div class="avatares" role="group" aria-labelledby="f-av-tit"></div>
    <div class="acciones"><button type="button" class="btn blanco chico" data-r="no">Cancelar</button><button class="btn chico">Guardar</button></div></form>`);
  $("#f-apodo", f).value = inicial.apodo || "";
  const caja = $(".avatares", f);
  arte.NOMBRES_AVATAR.forEach((n) => {
    const b = html(`<button type="button" aria-label="${n}" aria-pressed="${n === avatar}">${arte.avatar(n)}</button>`);
    b.addEventListener("click", () => {
      avatar = n;
      $$("button", caja).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    });
    caja.appendChild(b);
  });
  $('[data-r="no"]', f).addEventListener("click", alCancelar);
  f.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const apodo = $("#f-apodo", f).value.trim();
    if (apodo) alGuardar(apodo, avatar);
  });
  return f;
}

function saludo(e, pr) {
  const nombre = e.apodo === "Invitado" ? "" : ", " + e.apodo;
  if (!pr.partidas) return "¡Hola" + nombre + "! Él es Yachi. ¿Jugamos a las adivinanzas?";
  if (pr.total >= 24 && pr.oro >= 24) return "¡Hola" + nombre + "! ¡Tu álbum es todo de oro!";
  if (pr.total >= 24) return "¡Hola" + nombre + "! Tu álbum está completo. ¿Vamos por el oro?";
  if (e.aventura && e.aventura.hechas.length && e.aventura.hechas.length < e.aventura.total) return "¡Hola" + nombre + "! Sigamos con la aventura.";
  return "¡Hola" + nombre + "! Ya tienes " + pr.total + (pr.total === 1 ? " figurita" : " figuritas") + ". ¿Jugamos?";
}

let despierto = false;
let alDespertar = null;
let lista = [];
let iConsejo = 0;
let semillaConsejos = 1;
let tYachi = 0;

function montarInicio() {
  $("#p-inicio").innerHTML = `
    <div class="capa">${escenas.paisaje()}</div>
    <div class="velo-noche"></div>
    <div class="estrellas"><i class="luna"></i></div>
    <div class="capa-arbol">${escenas.arbolYachi()}</div>
    <div class="zzz" aria-hidden="true"><span>z</span><span>z</span><span>Z</span></div>
    <div class="mano-despertar" aria-hidden="true" hidden>${arte.icono("mano")}</div>
    <div class="barra-top">
      <button class="btn-icono js-sonido" aria-label="Sonido"></button>
      <button class="btn-icono" id="b-docente" aria-label="Zona del educador" title="Zona del educador">${arte.icono("docente")}</button>
    </div>
    <div class="inicio-ui"><div class="inicio-bloque">
      <h1 class="marca" aria-label="PictoAdivina">${[..."PictoAdivina"].map((l, i) => `<span data-l="${l}" style="--i:${i}" aria-hidden="true">${l}</span>`).join("")}</h1>
      <p class="lema">Adivinanzas con pictogramas</p>
      <div class="inicio-zona">
        <div class="inicio-acciones reservado" id="inicio-acciones" aria-hidden="true">
          <button class="btn enorme" id="b-jugar" tabindex="-1">${arte.icono("jugar")}<span>JUGAR</span></button>
          <div class="inicio-sec">
            <button class="btn blanco" id="b-album" tabindex="-1">${arte.icono("album")}Mi álbum <b id="inicio-cuenta">0/24</b></button>
            <button class="btn blanco" id="b-quien" tabindex="-1" aria-label="¿Quién juega?">${arte.avatar("sol")}<span>Invitado</span></button>
          </div>
        </div>
        <div class="inicio-noche" id="inicio-noche">
          <div class="carga" id="carga" role="status" aria-live="polite"><div class="carga-txt" id="carga-txt">Yachi está durmiendo…</div>
            <div class="carga-barra"><i id="carga-barra"></i></div></div>
          <button class="btn grande despertar" id="b-despertar" hidden>${arte.icono("sol")}Despertar a Yachi</button>
        </div>
      </div>
    </div></div>
    <div class="globo globo-yachi lado" id="inicio-globo" role="status" aria-live="polite" hidden><div class="globo-pictos"></div><p class="globo-texto"></p></div>
    <footer class="creditos">${CREDITOS}</footer>`;
  titere.animar($("#yachi-inicio"), { estado: "duerme", somnoliento: true });
  expresion($("#yachi-inicio"), "duerme");
  vestir($("#yachi-inicio"));
  $("#b-jugar").addEventListener("click", () => {
    audio.sonidos.boton();
    empezarAventura();
  });
  $("#b-album").addEventListener("click", () => {
    audio.sonidos.boton();
    ir("album");
  });
  $("#b-quien").addEventListener("click", abrirQuien);
  $("#b-despertar").addEventListener("click", despertar);
  $("#p-inicio").addEventListener("click", (ev) => {
    if (!despierto && alDespertar && !ev.target.closest(".barra-top")) despertar();
  });
  $("#yachi-inicio").addEventListener("click", tocarYachi);
  $("#inicio-globo").addEventListener("click", () => audio.repetir());
  window.addEventListener("resize", () => {
    colocarGlobo();
    if (!$(".mano-despertar").hidden) colocarMano();
  });
  if (document.fonts) document.fonts.ready.then(() => colocarGlobo());
}

function siguienteConsejo() {
  if (iConsejo >= lista.length) {
    lista = motor.consejos({ historial: datos.activo().historial, semilla: semillaConsejos++ });
    iConsejo = 0;
  }
  return lista[iConsejo++];
}

const REACCIONES = { cabeza: ["guino", "sorpresa", "plumas", "asiente"], panza: ["risa", "toque", "baile", "celebra"], alas: ["saluda", "celebra", "plumas"],
  patas: ["salto", "baile"] };
let ultimaReaccion = "";
let toquesSeguidos = [];

function reaccionYachi(y, ev) {
  const r = y.getBoundingClientRect();
  let zona = "panza";
  if (ev && ev.clientX != null && r.width && r.height) {
    const fx = (ev.clientX - r.left) / r.width;
    const fy = (ev.clientY - r.top) / r.height;
    if (fy < 0.42) zona = "cabeza";
    else if (fy > 0.86) zona = "patas";
    else if (fx < 0.24 || fx > 0.76) zona = "alas";
  }
  const ahora = performance.now();
  toquesSeguidos = toquesSeguidos.filter((t) => ahora - t < 2500).concat(ahora);
  let lista = REACCIONES[zona];
  if (toquesSeguidos.length >= 5) {
    toquesSeguidos = [];
    lista = ["ups"];
  }
  const opciones = lista.length > 1 ? lista.filter((x) => x !== ultimaReaccion) : lista;
  ultimaReaccion = opciones[Math.floor(Math.random() * opciones.length)];
  const t = titere.de(y);
  if (t && zona === "panza" && ev && ev.clientX != null) t.mirarA({ x: ev.clientX, y: ev.clientY }, 1.1);
  return ultimaReaccion;
}

function tocarYachi(ev) {
  if (!despierto) {
    if (alDespertar) despertar();
    return;
  }
  const y = $("#yachi-inicio");
  const c = siguienteConsejo();
  if (!c) return;
  audio.sonidos.toque();
  expresion(y, "reposo " + reaccionYachi(y, ev));
  clearTimeout(tYachi);
  tYachi = setTimeout(() => {
    if (app.pantalla === "inicio") expresion(y, "mira-der");
  }, 2600);
  decirYachi(c.texto, c.pictos);
}

function decirYachi(texto, pictos) {
  const g = $("#inicio-globo");
  $(".globo-texto", g).textContent = texto;
  const fila = $(".globo-pictos", g);
  fila.replaceChildren();
  (pictos || []).forEach((p) => fila.appendChild(imagen(p)));
  fila.hidden = !fila.children.length;
  g.hidden = false;
  g.classList.remove("aparece");
  void g.offsetWidth;
  g.classList.add("aparece");
  colocarGlobo();
  return audio.hablar(texto);
}

function colocarCaja(g, caja, ave, choca) {
  g.classList.remove("lado", "arriba");
  const centro = ave.left + ave.width / 2 - caja.left;
  for (const compacto of [false, true]) {
    g.classList.toggle("compacto", compacto);
    for (let ancho = Math.min(440, caja.width - 24); ancho >= 220; ancho -= 20) {
      g.style.width = ancho + "px";
      const alto = g.offsetHeight;
      const izq = Math.max(12, Math.min(caja.width - ancho - 12, centro - ancho / 2));
      for (const arriba of [ave.bottom - caja.top + 16, ave.top - caja.top - alto - 16]) {
        if (arriba < 8 || arriba + alto > caja.height - 8) continue;
        const r = { left: caja.left + izq, right: caja.left + izq + ancho, top: caja.top + arriba, bottom: caja.top + arriba + alto };
        if (!choca(r)) {
          g.style.left = izq + "px";
          g.style.top = arriba + "px";
          return true;
        }
      }
    }
  }
  return false;
}

function colocarGlobo() {
  const g = $("#inicio-globo");
  if (!g || g.hidden || app.pantalla !== "inicio") return;
  const caja = $("#p-inicio").getBoundingClientRect();
  const pico = $("#yachi-inicio .y-pico").getBoundingClientRect();
  const ave = $("#yachi-inicio .y-borde").getBoundingClientRect();
  const obstaculos = $$(".inicio-ui .marca, .inicio-ui .lema, #b-jugar, .inicio-sec, .barra-top, #b-despertar, .creditos")
    .filter((n) => n.offsetParent !== null && !n.hidden).map((n) => n.getBoundingClientRect());
  const choca = (r) => obstaculos.some((o) => r.left < o.right + 12 && r.right > o.left - 12 && r.top < o.bottom + 10 && r.bottom > o.top - 10);
  if (document.documentElement.classList.contains("narrador") && colocarCaja(g, caja, ave, choca)) return;
  const izquierda = Math.max(pico.right, ave.right - ave.width * 0.08) - caja.left + 22;
  const altura = pico.top + pico.height * 0.45 - caja.top;
  const maximo = Math.min(460, caja.width - izquierda - 14);
  g.classList.add("lado");
  g.classList.remove("arriba");
  g.style.left = izquierda + "px";
  for (const compacto of [false, true]) {
    g.classList.toggle("compacto", compacto);
    for (let ancho = maximo; ancho >= (compacto ? 200 : 290); ancho -= 15) {
      g.style.width = ancho + "px";
      const alto = g.offsetHeight;
      for (const t of [0.42, 0.3, 0.55, 0.2, 0.68, 0.8]) {
        const arriba = Math.max(10, Math.min(caja.height - alto - 10, altura - alto * t));
        const r = { left: caja.left + izquierda, right: caja.left + izquierda + ancho, top: caja.top + arriba, bottom: caja.top + arriba + alto };
        if (!choca(r) && altura > arriba + 18 && altura < arriba + alto - 18) {
          g.style.top = arriba + "px";
          g.style.setProperty("--cola", altura - arriba + "px");
          return;
        }
      }
    }
  }
  g.classList.remove("lado", "compacto");
  g.classList.add("arriba");
  const centro = pico.left + pico.width / 2 - caja.left;
  let mejor = null;
  for (let ancho = Math.min(400, caja.width - 24); ancho >= 200 && !mejor; ancho -= 20) {
    g.style.width = ancho + "px";
    const alto = g.offsetHeight;
    const arriba = Math.max(10, ave.top - caja.top - alto - 24);
    for (let izq = Math.min(caja.width - ancho - 12, centro - 30); izq >= Math.max(12, centro - ancho + 30); izq -= 20) {
      const r = { left: caja.left + izq, right: caja.left + izq + ancho, top: caja.top + arriba, bottom: caja.top + arriba + alto };
      if (!choca(r)) {
        mejor = { ancho, izq, arriba };
        break;
      }
    }
  }
  if (!mejor) {
    const ancho = Math.min(360, caja.width - 24);
    g.style.width = ancho + "px";
    mejor = { ancho, izq: Math.max(12, Math.min(caja.width - ancho - 12, centro - ancho * 0.35)), arriba: Math.max(10, ave.top - caja.top - g.offsetHeight - 24) };
  }
  g.style.width = mejor.ancho + "px";
  g.style.left = mejor.izq + "px";
  g.style.top = mejor.arriba + "px";
  g.style.setProperty("--cola", Math.max(26, Math.min(mejor.ancho - 26, centro - mejor.izq)) + "px");
}

function mostrarInicio() {
  if (!motor.listo()) return;
  const e = datos.activo();
  const pr = progreso(true);
  lista = [];
  iConsejo = 0;
  $("#inicio-cuenta").textContent = pr.total + "/24";
  $("#b-quien").innerHTML = arte.avatar(e.avatar) + "<span>" + esc(e.apodo) + "</span>";
  const sigue = e.aventura && e.aventura.hechas.length > 0 && e.aventura.hechas.length < e.aventura.total;
  $("#b-jugar span").textContent = sigue ? "SEGUIR" : "JUGAR";
  const y = $("#yachi-inicio");
  vestir(y);
  if (!despierto) return;
  expresion(y, "saluda");
  clearTimeout(tYachi);
  tYachi = setTimeout(() => {
    if (app.pantalla === "inicio") expresion(y, "mira-der");
  }, 3200);
  decirYachi(saludo(e, pr));
}

export function avanceCarga(texto, porcentaje) {
  $("#carga-txt").textContent = texto;
  $("#carga-barra").style.width = porcentaje + "%";
}

export function errorCarga(e) {
  $("#carga-barra").style.width = "0";
  const txt = $("#carga-txt");
  if (e.message === "archivo") {
    txt.innerHTML = "Para jugar, abre el proyecto con el servidor local: doble clic en <code>jugar.bat</code> (Windows) o <code>python servidor.py</code>.";
  } else txt.textContent = "No se pudo cargar el juego: " + e.message;
}

function despertar() {
  if (despierto || !alDespertar) return;
  audio.desbloquear();
  const fin = alDespertar;
  alDespertar = null;
  fin();
}

function colocarMano() {
  const mano = $(".mano-despertar");
  const r = $("#yachi-inicio .y-borde").getBoundingClientRect();
  const caja = $("#p-inicio").getBoundingClientRect();
  mano.style.left = r.left - caja.left + r.width * 0.62 + "px";
  mano.style.top = r.top - caja.top + r.height * 0.62 + "px";
}

export async function amanecer() {
  const p = $("#p-inicio");
  const y = $("#yachi-inicio");
  const dormido = new URLSearchParams(location.search).has("dormido");
  const activo = !dormido && navigator.userActivation ? navigator.userActivation.hasBeenActive : false;
  $("#carga-txt").textContent = "¡Yachi está dormido!";
  $(".carga-barra").hidden = true;
  if (!activo) {
    $("#b-despertar").hidden = false;
    $(".mano-despertar").hidden = false;
    colocarMano();
    await new Promise((r) => {
      alDespertar = r;
    });
  }
  $(".mano-despertar").hidden = true;
  $("#inicio-noche").hidden = true;
  mostrarInicio();
  const acciones = $("#inicio-acciones");
  acciones.classList.remove("reservado");
  acciones.classList.add("ver");
  acciones.removeAttribute("aria-hidden");
  $$("button", acciones).forEach((b) => b.removeAttribute("tabindex"));
  p.classList.remove("noche");
  audio.sonidos.amanecer();
  expresion(y, "despierta");
  if (!suave()) await espera(2300);
  despierto = true;
  mostrarInicio();
}

function abrirQuien() {
  audio.sonidos.boton();
  const t = html(`<div class="tarjeta quien" role="dialog" aria-modal="true" aria-label="¿Quién juega?"><h2>¿Quién juega?</h2><div class="quien-cuerpo"></div></div>`);
  const cuerpo = $(".quien-cuerpo", t);
  const m = modal(t);
  const lista = () => {
    const caja = el("div", "quien-lista");
    const actual = datos.activo().id;
    datos.estudiantes().forEach((e) => {
      const n = motor.progreso(e.historial).total;
      const b = html(`<button class="quien-item${e.id === actual ? " activo" : ""}">${arte.avatar(e.avatar)}<span>${esc(e.apodo)}</span>
        <small>${n} de 24 figuritas</small></button>`);
      b.addEventListener("click", () => {
        datos.activar(e.id);
        app.progreso = null;
        m.cerrar();
        mostrarInicio();
      });
      caja.appendChild(b);
    });
    const nuevo = html(`<button class="quien-item nuevo"><span class="mas">${arte.icono("mas")}</span><span>Nuevo</span></button>`);
    nuevo.addEventListener("click", () => cuerpo.replaceChildren(formularioEstudiante({}, (apodo, avatar) => {
      const e = datos.crearEstudiante(apodo, avatar);
      datos.activar(e.id);
      app.progreso = null;
      m.cerrar();
      mostrarInicio();
    }, () => cuerpo.replaceChildren(lista()))));
    caja.appendChild(nuevo);
    return caja;
  };
  cuerpo.replaceChildren(lista());
}

function ganadas(pr) {
  return pr.medallas.filter((x) => x.ganada).map((x) => x.id);
}

function nivelAnterior(historial) {
  const r = [...historial].reverse().find((x) => x.aventura && !x.lugar_elegido);
  return r ? Number(r.nivel) || 1 : null;
}

function maximoJugado(historial) {
  return historial.filter((x) => x.aventura).reduce((m, x) => Math.max(m, Number(x.nivel) || 1), 0);
}

const nivelFijo = () => ["1", "2", "3"].includes(String(datos.ajustes().nivel));

function nivelAventura(e) {
  if (nivelFijo()) return Number(datos.ajustes().nivel);
  return progreso(true).nivel.nivel;
}

function lugaresAbiertos() {
  const l = progreso(true).lugares;
  return l ? l.abiertos : 1;
}

const enCurso = (av) => !!av && av.hechas.length > 0 && av.hechas.length < av.total;
const MEDALLA_NIVEL = { 3: "oro", 2: "plata", 1: "bronce" };

export function medallasNivel(historial) {
  const aventuras = new Map();
  (historial || []).forEach((r) => {
    if (!r.aventura || r.mejorar) return;
    const a = aventuras.get(r.aventura) || { nivel: Math.min(3, Math.max(1, Number(r.nivel) || 1)), min: 3, fin: false };
    a.min = Math.min(a.min, Number(r.estrellas) || 1);
    if (r.fin_aventura) a.fin = true;
    aventuras.set(r.aventura, a);
  });
  const res = { 1: { mejor: 0, veces: 0 }, 2: { mejor: 0, veces: 0 }, 3: { mejor: 0, veces: 0 } };
  aventuras.forEach((a) => {
    if (!a.fin) return;
    res[a.nivel].veces++;
    res[a.nivel].mejor = Math.max(res[a.nivel].mejor, a.min);
  });
  return res;
}

const discoMedalla = (n, clase = "") => `<span class="nivel-medalla ${MEDALLA_NIVEL[n]} ${clase}" aria-hidden="true">${arte.icono("estrella")}</span>`;

export function empezarAventura(op = {}) {
  const e = datos.activo();
  if (op.mejorar || !e.aventura || e.aventura.hechas.length >= e.aventura.total) {
    const recomendado = nivelAventura(e);
    e.aventura = { id: "a" + Date.now().toString(36), total: datos.ajustes().estaciones, hechas: [], medallas: ganadas(progreso(true)),
      nivel: recomendado, recomendado, anterior: nivelAnterior(e.historial), maximo: maximoJugado(e.historial), abiertos: lugaresAbiertos(), nuevo: true };
    if (op.mejorar) Object.assign(e.aventura, { mejorar: true, elegido: true, solo: op.solo, total: Math.min(3, op.solo.length) });
    datos.guardar();
  }
  if (!e.aventura.nivel) e.aventura.nivel = nivelAventura(e);
  ir("mapa");
}

function elegirLugar() {
  const e = datos.activo();
  const av = e.aventura;
  if (!av || av.hechas.length) return;
  audio.sonidos.boton();
  const abiertos = lugaresAbiertos();
  const niveles = medallasNivel(e.historial);
  const t = html(`<div class="tarjeta lugares" role="dialog" aria-modal="true" aria-label="Elegir nivel"><h2>Elige un nivel</h2>
    <p class="lugares-sub">Cada nivel tiene su medalla: termina una aventura con todas las figuritas de oro y ganas la de oro. Yachi te recomienda uno.</p>
    <div class="lugares-lista"></div></div>`);
  const lista = $(".lugares-lista", t);
  const m = modal(t);
  [1, 2, 3].forEach((n) => {
    const l = LUGARES[n];
    const abierto = n <= abiertos;
    const mejor = niveles[n].mejor;
    const b = html(`<button class="lugar-op${n === av.nivel ? " actual" : ""}" ${abierto ? "" : "disabled"} aria-pressed="${n === av.nivel}">
      <img alt="" src="${escenas.vistaLugar(n)}"><span class="lugar-nivel">Nivel ${n}</span><span class="lugar-nombre"></span><small></small></button>`);
    $(".lugar-nombre", b).textContent = l.nombre + " (" + l.detalle + ")";
    let estado = "Se abre cuando juegues muy bien en " + LUGARES[n - 1 || 1].con + ".";
    if (abierto) estado = mejor === 3 ? "¡Terminado con medalla de oro!" : mejor === 2 ? "Medalla de plata. Juégalo otra vez para ganar la de oro."
      : mejor === 1 ? "Medalla de bronce. Juégalo otra vez para mejorarla." : "Todavía sin terminar.";
    $("small", b).textContent = estado;
    if (abierto && mejor) $(".lugar-nivel", b).insertAdjacentHTML("beforeend", discoMedalla(mejor));
    if (n === av.recomendado && !av.mejorar) b.insertAdjacentHTML("afterbegin", `<span class="lugar-marca">Yachi recomienda</span>`);
    if (!abierto) b.insertAdjacentHTML("beforeend", `<span class="candado">${arte.icono("candado")}</span>`);
    b.setAttribute("aria-label", "Nivel " + n + ", " + l.nombre + ". " + estado);
    b.addEventListener("click", () => {
      if (!abierto) return;
      av.nivel = n;
      av.elegido = !!av.mejorar || n !== av.recomendado;
      datos.guardar();
      m.cerrar();
      audio.sonidos.toque();
      mostrarMapa({ cambio: true });
    });
    lista.appendChild(b);
  });
}

function montarMapa() {
  $("#p-mapa").innerHTML = `
    <header class="barra">
      <button class="btn-icono" id="m-casa" aria-label="Volver al inicio">${arte.icono("casa")}</button>
      <div class="mapa-barra-lugar"><h1 id="m-titulo">La aventura de hoy</h1><button class="lugar" id="m-lugar" type="button" disabled></button></div>
      <button class="btn-icono js-sonido" aria-label="Sonido"></button>
    </header>
    <div class="mapa-desliza"><div class="mapa-marco" id="m-marco"></div></div>
    <div class="mapa-pie"><div class="globo" id="m-globo" aria-live="polite"></div>
      <button class="btn grande" id="m-vamos">${arte.icono("jugar")}¡Vamos!</button></div>`;
  $("#m-casa").addEventListener("click", () => ir("inicio"));
  $("#m-lugar").addEventListener("click", elegirLugar);
  $("#m-vamos").addEventListener("click", () => {
    audio.sonidos.boton();
    ir("juego", { modo: "aventura" });
  });
  $("#m-marco").addEventListener("click", (ev) => {
    if (ev.target.closest(".estacion.actual") && !$("#m-vamos").hidden) $("#m-vamos").click();
  });
}

function terreno(nivel) {
  const marco = $("#m-marco");
  if (marco.dataset.nivel === String(nivel)) return;
  marco.innerHTML = escenas.escenaMapa(nivel);
  marco.dataset.nivel = String(nivel);
}

function puntos(total) {
  const camino = $("#camino");
  const largo = camino.getTotalLength();
  const en = (f) => {
    const p = camino.getPointAtLength(largo * f);
    return { x: p.x, y: p.y, f };
  };
  const lista = [];
  for (let i = 0; i < total; i++) lista.push(en(total === 1 ? 0.45 : 0.05 + (0.8 * i) / (total - 1)));
  return { lista, meta: en(0.995), en };
}

function dibujarEstacion(i, p, estado, hecha) {
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", "estacion " + estado + (hecha ? " " + NIVEL_FIGURITA[hecha.estrellas] : ""));
  g.setAttribute("transform", `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
  let dentro = estado === "actual" ? `<circle class="est-pulso" r="36"/>` : "";
  dentro += `<circle class="est-aro" r="37"/><circle class="est-disco" r="32"/>`;
  if (hecha) {
    const src = rutaImagen(hecha);
    dentro += `<clipPath id="recorte-${i}"><circle r="26"/></clipPath>`;
    dentro += src ? `<image href="${src}" x="-25" y="-25" width="50" height="50" clip-path="url(#recorte-${i})"/>` : `<text class="est-num" y="1">${hecha.emoji || "★"}</text>`;
    dentro += `<circle class="est-anillo" r="31"/>`;
  } else dentro += `<text class="est-num" y="1">${i + 1}</text>`;
  g.innerHTML = `<g class="est-cuerpo">${dentro}</g>`;
  return g;
}

function colocarYachi(p) {
  $("#ficha-yachi").setAttribute("transform", `translate(${p.x.toFixed(1)},${(p.y - 36).toFixed(1)})`);
}

async function saltarYachi(pts, desde, hasta) {
  if (suave()) {
    colocarYachi(pts.en(hasta));
    return;
  }
  const ficha = $("#ficha-yachi");
  const t = titere.de(ficha);
  const salto = $(".ficha-salto", ficha);
  const duracion = 1100 + Math.abs(hasta - desde) * 900;
  let previo = pts.en(desde);
  if (t) t.accion("salto", { dur: duracion / 1000, dir: pts.en(hasta).x >= previo.x ? 1 : -1 });
  else salto.classList.add("brinca");
  const t0 = performance.now();
  audio.sonidos.salto();
  await new Promise((fin) => {
    const paso = (ahora) => {
      const k = Math.min(1, (ahora - t0) / duracion);
      const suavizado = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const p = pts.en(desde + (hasta - desde) * suavizado);
      colocarYachi(p);
      if (t) t.desplazar((p.x - previo.x) / 0.42, (p.y - previo.y) / 0.42);
      previo = p;
      if (k < 1) requestAnimationFrame(paso);
      else fin();
    };
    requestAnimationFrame(paso);
  });
  salto.classList.remove("brinca");
}

function decir(nodo, texto) {
  nodo.textContent = texto;
  return audio.hablar(texto);
}

function pintarLugar(nivel, cambiable) {
  const l = LUGARES[nivel];
  const b = $("#m-lugar");
  const mejor = medallasNivel(datos.activo().historial)[nivel].mejor;
  b.innerHTML = `<span class="puntos" aria-hidden="true">${[1, 2, 3].map((n) => `<i class="${n <= nivel ? "si" : ""}"></i>`).join("")}</span>Nivel ${nivel} · ${l.nombre}` +
    (mejor ? discoMedalla(mejor, "chica") : "") + (cambiable ? `<span class="lugar-cambiar">${arte.icono("mapa")}<span>Niveles</span></span>` : "");
  b.disabled = !cambiable;
  b.setAttribute("aria-label", "Nivel " + nivel + ": " + l.nombre + ", adivinanzas con " + l.detalle + (mejor ? ", medalla de " + MEDALLA_NIVEL[mejor] : "") +
    (cambiable ? ". Toca para elegir otro nivel" : ""));
}

function cartelLugar(nivel, texto) {
  if (suave()) return;
  const c = html(`<div class="cartel-lugar"><b></b><small></small></div>`);
  $("b", c).textContent = texto;
  $("small", c).textContent = "Nivel " + nivel + ": adivinanzas con " + LUGARES[nivel].detalle;
  $("#m-marco").appendChild(c);
  setTimeout(() => c.remove(), 3700);
}

function bienvenida(av) {
  const lugar = LUGARES[av.nivel];
  const inicio = "Hoy tenemos " + av.total + " adivinanzas. ¡Gana una figurita en cada una!";
  if (av.mejorar) return { texto: "¡Vamos a mejorar tus figuritas " + lugar.en + "! Si adivinas al primer intento, serán de oro." };
  if (av.elegido) return { texto: "¡Volvemos " + lugar.a + "! Aquí puedes ganar las figuritas que te faltan y mejorar las que tienes." };
  if (av.anterior == null) return { texto: "Empezamos " + lugar.en + ". " + inicio };
  const maximo = av.maximo != null ? av.maximo : av.anterior;
  if (av.nivel > maximo) {
    if (av.nuevo) {
      cartelLugar(av.nivel, "¡Nuevo lugar: " + lugar.con + "!");
      audio.sonidos.medalla();
      if (!suave()) confeti(70);
    }
    return { texto: "¡Lo hiciste muy bien! Ahora vamos " + lugar.a + ". ¡Gana una figurita en cada adivinanza!" };
  }
  if (av.nivel < av.anterior) return { texto: "Hoy volvemos " + lugar.a + " para practicar. ¡Gana una figurita en cada adivinanza!" };
  return { texto: inicio };
}

async function mostrarMapa(params) {
  const e = datos.activo();
  const av = e.aventura;
  if (!av) return ir("inicio");
  if (!av.nivel) av.nivel = nivelAventura(e);
  if (!av.recomendado) av.recomendado = av.nivel;
  terreno(av.nivel);
  titere.animar($("#ficha-yachi"));
  pintarLugar(av.nivel, !params.recien && av.hechas.length === 0 && !nivelFijo() && lugaresAbiertos() > 1);
  $("#m-titulo").textContent = av.mejorar ? "Mejorar figuritas" : av.elegido ? "Aventura de repaso" : "La aventura de hoy";
  const total = av.total;
  const hechas = av.hechas.length;
  const recien = params.recien && hechas > 0;
  const visibles = recien ? hechas - 1 : hechas;
  const pts = puntos(total);
  const capa = $("#estaciones");
  const pintar = (n) => {
    capa.replaceChildren();
    pts.lista.forEach((p, i) => capa.appendChild(dibujarEstacion(i, p, i < n ? "hecha" : i === n ? "actual" : "futura", i < n ? av.hechas[i] : null)));
  };
  const y = $("#ficha-yachi");
  vestir(y);
  expresion(y, "");
  const boton = $("#m-vamos");
  const globo = $("#m-globo");
  pintar(visibles);
  colocarYachi(pts.lista[Math.min(visibles, total - 1)]);
  $(".mapa-svg .meta").classList.remove("llega");
  const centrar = (i) => {
    const marco = $(".mapa-desliza");
    const x = i >= total ? pts.meta.x : pts.lista[i].x;
    if (marco.scrollWidth > marco.clientWidth) marco.scrollTo({ left: (x / 1200) * marco.scrollWidth - marco.clientWidth / 2, behavior: "smooth" });
  };
  centrar(visibles);
  if (!recien) {
    boton.hidden = false;
    if (hechas === 0) {
      const b = bienvenida(av);
      av.nuevo = false;
      datos.guardar();
      decir(globo, b.texto);
    } else decir(globo, "Sigamos con la adivinanza número " + (hechas + 1) + ".");
    return;
  }
  boton.hidden = true;
  globo.textContent = "¡Una figurita más!";
  await espera(suave() ? 0 : 450);
  if (app.pantalla !== "mapa") return;
  pintar(hechas);
  const nueva = capa.children[hechas - 1];
  if (nueva) nueva.classList.add("recien");
  audio.sonidos.figurita();
  await espera(suave() ? 0 : 650);
  if (app.pantalla !== "mapa") return;
  expresion(y, "feliz");
  if (hechas < total) {
    centrar(hechas);
    await saltarYachi(pts, pts.lista[hechas - 1].f, pts.lista[hechas].f);
    if (app.pantalla !== "mapa") return;
    expresion(y, "");
    boton.hidden = false;
    decir(globo, hechas === total - 1 ? "¡Solo falta una! Vamos por la última." : "¡Muy bien! Vamos por la número " + (hechas + 1) + ".");
    return;
  }
  globo.textContent = "¡Vamos a la casa de Yachi!";
  centrar(total);
  await saltarYachi(pts, pts.lista[hechas - 1].f, pts.meta.f);
  if (app.pantalla !== "mapa") return;
  $(".mapa-svg .meta").classList.add("llega");
  expresion(y, "celebra");
  await Promise.all([decir(globo, "¡Llegamos a la casa de Yachi!"), espera(suave() ? 0 : 1300)]);
  if (app.pantalla === "mapa") finAventura();
}

export function alTerminarPartida(vista, registro) {
  const e = datos.activo();
  const antes = progreso();
  const previa = (antes.album.find((f) => f.clave === vista.objetivo.clave) || { mejor: 0 }).mejor;
  const av = e.aventura;
  const enAventura = registro.modo === "aventura" && av && av.hechas.length < av.total;
  if (enAventura) {
    av.hechas.push({ clave: vista.objetivo.clave, label: vista.objetivo.label, arasaac: vista.objetivo.arasaac, emoji: vista.objetivo.emoji, estrellas: vista.estrellas,
      mejoro: previa > 0 && vista.estrellas > previa });
    registro.aventura = av.id;
    if (av.elegido) registro.lugar_elegido = true;
    if (av.mejorar) registro.mejorar = true;
    registro.estacion = av.hechas.length;
    registro.fin_aventura = av.hechas.length >= av.total;
  }
  delete registro.modo;
  datos.agregarPartida(registro);
  const despues = progreso(true);
  const nuevos = despues.accesorios.filter((a) => a.libre && !antes.accesorios.find((x) => x.id === a.id).libre);
  const medallas = despues.medallas.filter((m) => m.ganada && !antes.medallas.find((x) => x.id === m.id).ganada);
  if (nuevos.length) e.ropaNueva = [...new Set((e.ropaNueva || []).concat(nuevos.map((a) => a.id)))];
  datos.guardar();
  premio(vista, previa).then(async () => {
    if (enAventura && medallas.length && !registro.fin_aventura) {
      av.anunciadas = (av.anunciadas || []).concat(medallas.map((m) => m.id));
      datos.guardar();
      if ((await avisoLogro(medallas, despues)) === "ropa") return ir("album", { pestana: "ropero", volver: "mapa" });
    }
    if (enAventura) ir("mapa", { recien: true });
    else ir("docente");
  });
}

const PRENDA = { chullo: ["el", "lo"], mono: ["el", "lo"], bufanda: ["la", "la"], lentes: ["los", "los"], sombrero: ["el", "lo"], birrete: ["el", "lo"],
  corona: ["la", "la"], capa: ["la", "la"] };
const conArticulo = (a) => (PRENDA[a.id] ? PRENDA[a.id][0] + " " : "") + a.nombre.toLocaleLowerCase("es-PE");
const enLista = (l) => (l.length <= 1 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1]);

function avisoLogro(medallas, pr) {
  const prendas = medallas.map((m) => pr.accesorios.find((a) => a.id === m.premio)).filter(Boolean);
  const una = prendas.length === 1 ? prendas[0] : null;
  const texto = prendas.length ? "Ganaste " + enLista(prendas.map(conArticulo)) + " para Yachi." : "Ganaste una medalla nueva.";
  const pregunta = una ? "¿Quieres ponérse" + PRENDA[una.id][1] + "?" : prendas.length ? "¿Quieres verla en Mi álbum?" : "";
  return new Promise((resolver) => {
    const velo = html(`<div class="premio logro-aviso" role="dialog" aria-modal="true" aria-label="Ganaste algo nuevo">${arte.rayos()}
      <div class="premio-caja"><div class="premio-titulo">¡Bravo!</div><div class="logro-dibujos"></div><p class="premio-texto"></p>
      <p class="logro-medalla"></p><div class="acciones"></div></div></div>`);
    $(".premio-texto", velo).textContent = texto;
    $(".logro-medalla", velo).textContent = (medallas.length === 1 ? "Medalla: " : "Medallas: ") + enLista(medallas.map((m) => "«" + m.nombre + "»")) + ".";
    const dibujos = $(".logro-dibujos", velo);
    medallas.forEach((m) => dibujos.insertAdjacentHTML("beforeend", arte.medalla(m.id, true)));
    if (prendas.length) dibujos.insertAdjacentHTML("beforeend", arte.yachi(["feliz"].concat(prendas.map((a) => "con-" + a.id)).join(" ")));
    const acciones = $(".acciones", velo);
    const cerrar = (r) => {
      audio.callar();
      velo.remove();
      resolver(r);
    };
    if (prendas.length) {
      const b = html(`<button class="btn grande">${arte.icono("ropa")}<span></span></button>`);
      $("span", b).textContent = una ? "Ponérse" + PRENDA[una.id][1] + " a Yachi" : "Ver la ropa nueva";
      b.addEventListener("click", () => cerrar("ropa"));
      acciones.appendChild(b);
    }
    const seguir = html(`<button class="btn ${prendas.length ? "blanco" : "grande"}">${prendas.length ? "Ahora no" : "Seguir"}${arte.icono("flecha")}</button>`);
    seguir.addEventListener("click", () => cerrar("seguir"));
    acciones.appendChild(seguir);
    document.getElementById("capas").appendChild(velo);
    const y = $(".logro-dibujos .yachi", velo);
    if (y) {
      const t = titere.animar(y, { estado: "feliz" });
      if (t && !suave()) setTimeout(() => t.accion("celebra"), 450);
    }
    audio.sonidos.medalla();
    if (!suave()) confeti(80);
    audio.hablar("¡Bravo! " + texto + (pregunta ? " " + pregunta : ""));
  });
}

function premio(vista, previa) {
  const n = vista.estrellas;
  const obj = vista.objetivo;
  const tipo = previa === 0 ? "nueva" : n > previa ? "mejora" : "repetida";
  const titulo = { 3: "¡Excelente!", 2: "¡Muy bien!", 1: "¡Lo lograste!" }[n];
  const de = obj.nombre.startsWith("el ") ? "del " + obj.nombre.slice(3) : "de " + obj.nombre;
  let texto = "Ganaste la figurita " + NOMBRE_FIGURITA[n] + " " + de + ".";
  if (tipo === "mejora") texto = "Tu figurita " + de + " ahora es " + NOMBRE_FIGURITA[n] + ".";
  if (tipo === "repetida") texto = "Encontraste otra vez " + obj.nombre + ". Ya tienes su figurita " + NOMBRE_FIGURITA[Math.max(n, previa)] + ".";
  const ayuda = n === 3 ? "" : n === 2 ? " Si la encuentras al primer intento, será de oro." : " Con menos ayuda será de plata o de oro.";
  return new Promise((resolver) => {
    const velo = html(`<div class="premio" role="dialog" aria-modal="true" aria-label="Figurita ganada">${arte.rayos()}
      <div class="premio-caja"><div class="premio-titulo"></div><div class="premio-fig"></div><p class="premio-texto"></p>
      <button class="btn grande">Seguir${arte.icono("flecha")}</button></div></div>`);
    $(".premio-titulo", velo).textContent = titulo;
    $(".premio-texto", velo).textContent = texto + (tipo === "repetida" ? "" : ayuda);
    const caja = $(".premio-fig", velo);
    caja.appendChild(figurita(obj, Math.max(n, tipo === "repetida" ? previa : n), { brilla: true }));
    if (tipo !== "repetida") caja.appendChild(el("span", "sello", tipo === "nueva" ? "¡Nueva!" : "¡Mejoró!"));
    const seguir = $("button", velo);
    seguir.addEventListener("click", () => {
      audio.callar();
      velo.remove();
      resolver();
    });
    document.getElementById("capas").appendChild(velo);
    audio.sonidos.figurita();
    if (n === 3 || tipo === "nueva") confeti(n === 3 ? 90 : 50);
    audio.hablar(titulo + " " + texto);
  });
}

function finAventura() {
  const e = datos.activo();
  const av = e.aventura;
  const pr = progreso(true);
  const todas = pr.medallas.filter((x) => x.ganada && !(av.medallas || []).includes(x.id));
  const completo = todas.some((x) => x.id === "album");
  const nuevas = todas.filter((x) => !(av.anunciadas || []).includes(x.id));
  const ultima = av.hechas.length ? pr.album.find((f) => f.clave === av.hechas[av.hechas.length - 1].clave) : null;
  const mejoradas = av.hechas.filter((h) => h.mejoro).length;
  const titulo = completo ? "¡Álbum completo!" : av.mejorar ? "¡Repaso completo!" : "¡Aventura completa!";
  const ropaNueva = (e.ropaNueva || []).length > 0;
  let texto = completo ? "¡Juntaste las 24 figuritas! Yachi te da un diploma."
    : "Ganaste " + av.hechas.length + (av.hechas.length === 1 ? " figurita" : " figuritas") + ". Ya tienes " + pr.total + " de 24 en tu álbum.";
  if (av.mejorar && !completo) texto = mejoradas ? "Mejoraste " + mejoradas + (mejoradas === 1 ? " figurita" : " figuritas") + ". ¡Muy bien!"
    : "Esta vez no cambiaron de color. ¡La próxima vez lo logras!";
  const velo = html(`<div class="fin" role="dialog" aria-modal="true" aria-label="Fin de la aventura"><div class="fin-caja">
    ${arte.yachi(["celebra"].concat(clasesRopa(e.ropa)).join(" "))}
    <h2 class="fin-titulo"></h2><p class="fin-texto"></p><div class="fin-figs"></div><div class="fin-logros"></div>
    <div class="acciones"></div></div></div>`);
  $(".fin-titulo", velo).textContent = titulo;
  $(".fin-texto", velo).textContent = texto;
  av.hechas.forEach((h, i) => {
    const f = figurita(h, h.estrellas, { brilla: true });
    f.style.setProperty("--i", i);
    $(".fin-figs", velo).appendChild(f);
  });
  const logros = $(".fin-logros", velo);
  let fraseNivel = "";
  if (!av.mejorar && av.hechas.length) {
    const medAv = Math.min(...av.hechas.map((h) => Number(h.estrellas) || 1));
    const antes = medallasNivel(e.historial.filter((r) => r.aventura !== av.id))[av.nivel];
    const l = LUGARES[av.nivel];
    const r = html(`<div class="logro logro-nivel">${discoMedalla(medAv, "grande")}<div><small></small><b></b></div></div>`);
    $("small", r).textContent = "Nivel " + av.nivel + " · " + l.nombre;
    $("b", r).textContent = "Medalla de " + MEDALLA_NIVEL[medAv] + (antes.veces === 0 ? ": ¡nivel completado!" : medAv > antes.mejor ? ": ¡la mejoraste!" : "");
    logros.appendChild(r);
    fraseNivel = " Medalla de " + MEDALLA_NIVEL[medAv] + " " + l.en + "." + (medAv < 3 ? " Si lo juegas otra vez, puedes ganar " + (medAv === 2 ? "la de oro." : "una mejor.") : "");
    const abiertosAhora = lugaresAbiertos();
    if (av.abiertos && abiertosAhora > av.abiertos) {
      const nuevo = LUGARES[abiertosAhora];
      const u = html(`<div class="logro logro-nivel"><span class="nivel-candado" aria-hidden="true">${arte.icono("mapa")}</span><div><small>Nivel nuevo</small><b></b></div></div>`);
      $("b", u).textContent = "¡Se abrió " + nuevo.con + "!";
      logros.appendChild(u);
      fraseNivel += " ¡Y se abrió " + nuevo.con + ", el nivel " + abiertosAhora + "!";
    }
  }
  nuevas.forEach((m) => {
    const l = html(`<div class="logro">${arte.medalla(m.id, true)}<div><small>Nueva medalla</small><b></b></div></div>`);
    $("b", l).textContent = m.nombre;
    logros.appendChild(l);
    if (m.premio) {
      const acc = pr.accesorios.find((a) => a.id === m.premio);
      const r = html(`<div class="logro">${arte.yachi("con-" + m.premio)}<div><small>Ropa nueva para Yachi</small><b></b></div></div>`);
      $("b", r).textContent = acc ? acc.nombre : m.premio;
      logros.appendChild(r);
    }
  });
  const cerrar = (destino, params) => {
    audio.callar();
    velo.remove();
    e.aventura = null;
    datos.guardar();
    if (destino === "otra") empezarAventura();
    else ir(destino, params);
  };
  const acciones = $(".acciones", velo);
  const boton = (clase, etiqueta, fn) => {
    const b = html(`<button class="btn ${clase}"></button>`);
    b.innerHTML = etiqueta;
    b.addEventListener("click", fn);
    acciones.appendChild(b);
    return b;
  };
  if (completo) boton("grande", arte.icono("diploma") + "Ver mi diploma", () => {
    cerrar("album");
    abrirDiploma();
  });
  else if (ropaNueva) boton("grande", arte.icono("ropa") + "Ponerle la ropa nueva a Yachi", () => cerrar("album", { pestana: "ropero" }));
  else boton("grande", arte.icono("album") + "Ver mi álbum", () => cerrar("album", { pestana: ultima ? ultima.categoria : "animal" }));
  boton("blanco", arte.icono("jugar") + "Otra aventura", () => cerrar("otra"));
  boton("blanco", arte.icono("casa") + "Inicio", () => cerrar("inicio"));
  document.getElementById("capas").appendChild(velo);
  const yf = titere.animar($(".fin-caja > .yachi", velo), { estado: "feliz" });
  if (yf) yf.accion("celebra");
  audio.sonidos.medalla();
  confeti(completo ? 160 : 110);
  audio.hablar(titulo + " " + texto + fraseNivel + (nuevas.length && !completo ? " ¡Y ganaste una medalla!" : ""));
}

let pestana = "animal";

function montarAlbum() {
  $("#p-album").innerHTML = `
    <header class="barra">
      <button class="btn-icono" id="a-casa" aria-label="Volver al inicio">${arte.icono("casa")}</button>
      <h1>Mi álbum</h1>
      <button class="btn-icono js-sonido" aria-label="Sonido"></button>
    </header>
    <div class="album">
      <div class="album-cab"><span id="a-avatar"></span><div><h2 id="a-titulo"></h2><p id="a-sub"></p></div>
        <div class="album-avance"><span id="a-cuenta"></span><div class="barra-avance" aria-hidden="true"><i id="a-barra"></i></div></div>
        <button class="btn mejorar" id="a-mejorar" hidden>${arte.icono("estrella")}Mejorar figuritas</button></div>
      <div class="banda"></div>
      <div class="pestanas" role="tablist" id="a-pestanas"></div>
      <div class="album-hoja" id="a-hoja" role="tabpanel"></div>
    </div>`;
  $("#a-casa").addEventListener("click", () => {
    if (volverA === "mapa" && enCurso(datos.activo().aventura)) ir("mapa");
    else ir("inicio");
  });
  $("#a-mejorar").addEventListener("click", () => mejorarFiguritas(progreso().album.filter((f) => f.mejor === 1 || f.mejor === 2)));
  $("#a-pestanas").addEventListener("click", (ev) => {
    const b = ev.target.closest(".pestana");
    if (!b) return;
    pestana = b.dataset.p;
    audio.sonidos.toque();
    pintarAlbum();
  });
}

let volverA = "inicio";

function mostrarAlbum(params) {
  if (params.pestana) pestana = params.pestana;
  volverA = params.volver || "inicio";
  const casa = $("#a-casa");
  const aMapa = volverA === "mapa";
  casa.innerHTML = arte.icono(aMapa ? "mapa" : "casa");
  casa.setAttribute("aria-label", aMapa ? "Volver a la aventura" : "Volver al inicio");
  casa.title = aMapa ? "Volver a la aventura" : "Volver al inicio";
  progreso(true);
  pintarAlbum();
}

function pintarAlbum() {
  const e = datos.activo();
  const pr = progreso();
  $("#a-avatar").innerHTML = arte.avatar(e.avatar);
  $("#a-titulo").textContent = e.apodo === "Invitado" ? "El álbum de Yachi" : "El álbum de " + e.apodo;
  const mejorables = pr.album.filter((f) => f.mejor === 1 || f.mejor === 2).length;
  $("#a-sub").textContent = mejorables ? "Tienes " + mejorables + (mejorables === 1 ? " figurita de plata o de bronce: ¡hazla de oro!" : " figuritas de plata o de bronce: ¡hazlas de oro!")
    : pr.total >= 24 ? "¡Completo! Ahora busca las figuritas de oro." : "Gana una figurita en cada adivinanza.";
  $("#a-mejorar").hidden = !mejorables;
  $("#a-cuenta").textContent = pr.total + " de 24";
  $("#a-barra").style.width = Math.round((100 * pr.total) / 24) + "%";
  const med = pr.medallas.filter((x) => x.ganada).length;
  const tabs = [["animal", "Animales", pr.categorias.animal.tiene + "/12", "estrella"], ["objeto", "Objetos", pr.categorias.objeto.tiene + "/12", "estrella"],
    ["medallas", "Medallas", med + "/" + pr.medallas.length, "medalla"], ["ropero", "Ropa de Yachi", (e.ropaNueva || []).length ? "¡Nueva!" : "", "ropa"]];
  $("#a-pestanas").innerHTML = tabs.map(([p, nombre, cuenta, ic]) =>
    `<button class="pestana" role="tab" data-p="${p}" aria-selected="${p === pestana}">${arte.icono(ic)}${nombre}${cuenta ? ` <small>${cuenta}</small>` : ""}</button>`).join("");
  const hoja = $("#a-hoja");
  hoja.replaceChildren();
  if (pestana === "medallas") return pintarMedallas(hoja, pr);
  if (pestana === "ropero") return pintarRopero(hoja, pr);
  const grilla = el("div", "album-grilla");
  pr.album.filter((f) => f.categoria === pestana).forEach((f) => {
    const b = figurita(f, f.mejor, { boton: true });
    b.addEventListener("click", () => (f.veces ? abrirFicha(f) : sinFigurita(f)));
    grilla.appendChild(b);
  });
  hoja.appendChild(grilla);
  const nota = el("p", "album-nota", "Toca una figurita para ver sus pistas. Oro: al primer intento. Plata: con pistas. Bronce: con ayuda de Yachi.");
  hoja.appendChild(nota);
  if (pr.total >= 24) {
    const d = html(`<div class="acciones"><button class="btn">${arte.icono("diploma")}Ver mi diploma</button></div>`);
    $("button", d).addEventListener("click", () => abrirDiploma());
    hoja.appendChild(d);
  }
}

function mejorarFiguritas(mejorables) {
  const e = datos.activo();
  if (enCurso(e.aventura)) {
    const texto = "Primero termina tu aventura. ¡Yachi te espera en el mapa!";
    aviso(texto);
    audio.hablar(texto);
    return;
  }
  audio.sonidos.boton();
  empezarAventura({ mejorar: true, solo: mejorables.map((f) => f.clave) });
}

function sinFigurita(f) {
  const texto = "Todavía no tienes la figurita de " + f.label.toLowerCase() + ". ¡Juega para ganarla!";
  aviso(texto);
  audio.hablar(texto);
}

function abrirFicha(f) {
  const d = motor.ficha(f.clave);
  const t = html(`<div class="tarjeta ficha" role="dialog" aria-modal="true"><div class="ficha-fig"></div>
    <div><h2></h2><p class="ficha-dato"></p><div class="ficha-pistas"></div></div>
    <div class="acciones"><button class="btn" data-r="oir">${arte.icono("sonido")}Escuchar</button></div></div>`);
  t.setAttribute("aria-label", "Ficha de " + f.label);
  $(".ficha-fig", t).appendChild(figurita(f, f.mejor, { nombre: false, brilla: true }));
  $("h2", t).textContent = f.label;
  $(".ficha-dato", t).textContent = "La encontraste " + f.veces + (f.veces === 1 ? " vez" : " veces") + ", " + f.primer_intento + " al primer intento. Figurita " +
    NOMBRE_FIGURITA[f.mejor] + "." + (f.mejor < 3 ? " Puedes hacerla de oro con «Mejorar figuritas»." : "");
  const pistas = d.pistas.slice(0, 6);
  pistas.forEach((p) => {
    const fila = el("div", "ficha-pista");
    const mini = el("div", "mini");
    p.pictos.slice(0, 3).forEach((x) => mini.appendChild(imagen(x)));
    fila.append(mini, el("span", null, p.texto));
    $(".ficha-pistas", t).appendChild(fila);
  });
  const voz = d.nombre[0].toUpperCase() + d.nombre.slice(1) + ". " + pistas.map((p) => p.texto).join(". ") + ".";
  $('[data-r="oir"]', t).addEventListener("click", () => audio.hablar(voz));
  modal(t, { alCerrar: () => audio.callar() });
  audio.sonidos.toque();
  audio.hablar(voz);
}

function pintarMedallas(hoja, pr) {
  const caja = el("div", "medallas");
  pr.medallas.forEach((m) => {
    const item = html(`<div class="medalla-item${m.ganada ? "" : " falta"}">${arte.medalla(m.id, m.ganada)}<div style="flex:1"><b></b><p></p></div></div>`);
    $("b", item).textContent = m.nombre;
    $("p", item).textContent = m.descripcion + (m.ganada ? "" : " (" + m.avance + " de " + m.meta + ")") + ".";
    if (!m.ganada) {
      const barra = html(`<div class="mini-barra"><i></i></div>`);
      $("i", barra).style.width = Math.round((100 * m.avance) / m.meta) + "%";
      $("div", item).appendChild(barra);
    }
    caja.appendChild(item);
  });
  hoja.appendChild(caja);
}

function pintarRopero(hoja, pr) {
  const e = datos.activo();
  const nuevas = new Set(e.ropaNueva || []);
  if (nuevas.size) {
    const aviso = el("p", "ropero-aviso", nuevas.size === 1 ? "¡Tienes ropa nueva! Tócala para ponérsela a Yachi." : "¡Tienes ropa nueva! Toca cada prenda para ponérsela a Yachi.");
    hoja.appendChild(aviso);
    audio.hablar(aviso.textContent);
    e.ropaNueva = [];
    datos.guardar();
  }
  const caja = html(`<div class="ropero"><div class="ropero-yachi">${arte.yachi("feliz")}</div><div class="ropero-lista"></div></div>`);
  const y = $(".yachi", caja);
  const lista = $(".ropero-lista", caja);
  const puesta = (id) => ropaPuesta(e.ropa, id);
  const refrescar = () => {
    vestir(y);
    $$(".prenda", lista).forEach((b) => b.setAttribute("aria-pressed", String(puesta(b.dataset.id))));
  };
  pr.accesorios.forEach((a) => {
    const b = html(`<button class="prenda" data-id="${a.id}" ${a.libre ? "" : "disabled"}>${arte.yachi("con-" + a.id)}<span><b></b><small></small></span>
      ${a.libre ? "" : `<span class="candado">${arte.icono("candado")}</span>`}</button>`);
    $("b", b).textContent = a.nombre;
    $("small", b).textContent = a.libre ? "Toca para ponerlo o quitarlo" : "Para ganarlo: " + a.requisito.toLowerCase();
    if (nuevas.has(a.id)) {
      b.classList.add("nueva");
      b.insertAdjacentHTML("beforeend", `<span class="prenda-nueva">¡Nueva!</span>`);
    }
    b.addEventListener("click", () => {
      cambiarRopa(e.ropa, a.id);
      datos.guardar();
      audio.sonidos.toque();
      refrescar();
      const t = titere.de(y);
      if (t) t.accion("toque");
    });
    lista.appendChild(b);
  });
  hoja.appendChild(caja);
  titere.animar(y, { estado: "feliz" });
  refrescar();
}

export function abrirDiploma(estudiante) {
  const e = estudiante || datos.activo();
  const pr = estudiante ? motor.progreso(e.historial) : progreso(true);
  const completo = pr.total >= 24;
  const motivo = completo ? "por completar el álbum de Yachi con las 24 figuritas de animales y objetos."
    : "por ganar " + pr.total + (pr.total === 1 ? " figurita" : " figuritas") + " en el álbum de Yachi adivinando con pictogramas.";
  const t = html(`<div class="diploma-caja"><div class="diploma">
      <h2>${completo ? "DIPLOMA" : "CONSTANCIA"}</h2>
      <div><div class="para">Yachi, el búho de PictoAdivina, felicita a</div><div class="nombre"></div></div>
      <div class="motivo"></div>
      <div class="diploma-figs"></div>
      <div class="diploma-fila"><div class="fecha"></div>${arte.yachi(["feliz"].concat(clasesRopa(e.ropa, pr.accesorios.filter((a) => a.libre).map((a) => a.id))).join(" "))}
        <div class="firma">Firma del educador</div></div>
    </div>
    <div class="acciones diploma-acciones"><button class="btn" data-r="imprimir">${arte.icono("imprimir")}Imprimir</button>
      <button class="btn blanco" data-r="cerrar">Cerrar</button></div></div>`);
  $(".nombre", t).textContent = e.apodo;
  $(".motivo", t).textContent = motivo;
  $(".fecha", t).textContent = soloFecha();
  $(".diploma-figs", t).innerHTML = pr.medallas.filter((m) => m.ganada).map((m) => arte.medalla(m.id, true)).join("");
  const m = modal(t, { claseVelo: "diploma-velo", cerrable: false });
  const tecla = (ev) => {
    if (ev.key === "Escape") cerrar();
  };
  const cerrar = () => {
    document.removeEventListener("keydown", tecla);
    document.body.classList.remove("imprime-diploma");
    m.cerrar();
  };
  document.addEventListener("keydown", tecla);
  $('[data-r="cerrar"]', t).addEventListener("click", cerrar);
  $('[data-r="imprimir"]', t).addEventListener("click", () => {
    document.body.classList.add("imprime-diploma");
    window.print();
    setTimeout(() => document.body.classList.remove("imprime-diploma"), 500);
  });
  m.velo.addEventListener("click", (ev) => {
    if (ev.target === m.velo) cerrar();
  });
  if (completo) confeti(120);
}

export function montar() {
  montarInicio();
  montarMapa();
  montarAlbum();
  registrar("mapa", { mostrar: mostrarMapa });
  registrar("inicio", { mostrar: mostrarInicio, salir: () => clearTimeout(tYachi) });
  registrar("album", { mostrar: mostrarAlbum });
}
