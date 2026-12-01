import * as arte from "./arte.js";
import * as datos from "./datos.js";
import * as motor from "./motor.js";
import * as audio from "./audio.js";
import { app, ir, registrar, vestir, expresion } from "./estado.js";
import * as titere from "./titere.js";
import { $, el, html, espera } from "./util.js";
import { imagen, picto, aviso, modal, confirmar, NIVEL_FIGURITA } from "./ui.js";
import { pintarPanel, NOMBRE_AYUDA, ICONO_AYUDA, ORDEN_AYUDAS } from "./ia.js";

let estado = null;
let ocupado = false;
let tFin = null;
let turnoFin = 0;
let config = {};
let inicio = 0;
let decision = null;

const yachi = () => $("#j-yachi .yachi");

function montar() {
  $("#p-juego").innerHTML = `
    ${arte.colinas()}
    <header class="barra-juego">
      <button class="btn-icono" id="j-salir" aria-label="Salir de la adivinanza">${arte.icono("volver")}</button>
      <ol class="estaciones-mini" id="j-estaciones" aria-label="Avance de la aventura"></ol>
      <div class="der">
        <button class="btn-icono" id="j-ia" aria-label="Ver cómo decide la inteligencia artificial" title="Así decide la IA" aria-expanded="false">${arte.icono("cerebro")}</button>
        <button class="btn-icono js-sonido" aria-label="Sonido"></button>
      </div>
    </header>
    <div class="juego-cuerpo">
      <div class="juego-lado">
        <div class="juego-yachi">
          <div id="j-yachi">${arte.yachi()}</div>
          <div class="juego-habla">
            <div class="burbuja" id="j-burbuja" aria-live="polite"></div>
            <button class="btn-oir" id="j-oir" aria-label="Escuchar otra vez" title="Escuchar otra vez (R)">${arte.icono("sonido")}</button>
          </div>
        </div>
        <div class="pistas" id="j-pistas" hidden></div>
      </div>
      <div class="juego-tablero"><main class="tablero" id="j-tablero"></main>
        <div class="ayudas"><span class="ayudas-tit">Ayudas de Yachi</span><ol class="escalera" id="j-escalera"></ol>
          <span class="ayuda-nombre" id="j-ayuda" hidden></span><span class="intentos" id="j-intentos"></span></div>
      </div>
    </div>
    <aside class="ia-panel oscuro" id="j-panel" aria-label="Panel de inteligencia artificial"></aside>`;
  titere.animar(yachi());
  $("#j-escalera").innerHTML = ORDEN_AYUDAS.map((a) => `<li data-accion="${a}" title="${NOMBRE_AYUDA[a]}">${arte.icono(ICONO_AYUDA[a])}</li>`).join("");
  $("#j-oir").addEventListener("click", () => audio.repetir());
  $("#j-yachi").addEventListener("click", () => {
    if (!estado || estado.terminado) return;
    audio.repetir();
  });
  $("#j-salir").addEventListener("click", salir);
  $("#j-ia").addEventListener("click", () => panel());
  audio.alHablar((si) => $("#j-oir").classList.toggle("suena", si));
  window.addEventListener("resize", disposicion);
}

function panel(abrir) {
  const p = $("#p-juego");
  const abierto = abrir == null ? !p.classList.contains("con-ia") : abrir;
  p.classList.toggle("con-ia", abierto);
  $("#j-ia").classList.toggle("activo", abierto);
  $("#j-ia").setAttribute("aria-expanded", String(abierto));
  disposicion();
}

async function salir() {
  const aventura = config.modo === "aventura";
  const si = await confirmar("¿Salir de la adivinanza?", aventura ? "Volverás al mapa. Esta adivinanza no cuenta." : "Volverás a la zona del educador.", "Sí, salir", "Seguir jugando");
  if (!si) return;
  clearTimeout(tFin);
  ir(aventura ? "mapa" : "docente");
}

function disposicion() {
  const p = $("#p-juego");
  const panelAbierto = p.classList.contains("con-ia") && window.innerWidth >= 1160;
  const ancho = window.innerWidth - (panelAbierto ? 400 : 0);
  const dos = panelAbierto ? ancho >= window.innerHeight : ancho >= 900 && ancho / window.innerHeight >= 1.15;
  p.classList.toggle("dos-col", dos);
  p.classList.toggle("yachi-arriba", dos && ancho < 1210);
  const n = estado ? estado.tablero.length : 4;
  let cols = n <= 4 ? 4 : n === 6 ? 3 : 4;
  if (dos) cols = n <= 4 ? 2 : n === 6 ? 3 : 4;
  else if (ancho < 560) cols = 2;
  const t = $("#j-tablero");
  const filas = Math.ceil(n / cols);
  t.style.setProperty("--cols", cols);
  t.style.setProperty("--filas", filas);
  ajustar(p, t, dos, filas);
}

function ajustar(p, t, dos, filas) {
  const lado = $(".juego-lado");
  const columna = $(".juego-tablero");
  const cabe = () => p.scrollHeight <= p.clientHeight + 1;
  lado.style.zoom = "";
  t.style.setProperty("--tope", "999px");
  if (!dos || cabe()) return;
  const cuerpo = $(".juego-cuerpo");
  const estilo = getComputedStyle(cuerpo);
  const disponible = p.clientHeight - cuerpo.offsetTop - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
  for (let i = 0; i < 2 && t.firstElementChild; i++) {
    const exceso = columna.offsetHeight - disponible;
    if (exceso <= 0) break;
    t.style.setProperty("--tope", Math.floor(t.firstElementChild.offsetWidth - exceso / filas) + "px");
  }
  if (cabe()) return;
  let menor = 0.7;
  let mayor = 1;
  for (let i = 0; i < 5; i++) {
    const z = (menor + mayor) / 2;
    lado.style.zoom = z;
    if (cabe()) menor = z;
    else mayor = z;
  }
  lado.style.zoom = menor;
}

function pintarEstaciones() {
  const ol = $("#j-estaciones");
  const av = datos.activo().aventura;
  ol.replaceChildren();
  if (config.modo !== "aventura" || !av) {
    ol.classList.remove("muchas");
    ol.appendChild(el("li", "libre", "Juego libre"));
    return;
  }
  ol.classList.toggle("muchas", av.total > 5);
  for (let i = 0; i < av.total; i++) {
    const hecha = av.hechas[i];
    const li = el("li", hecha ? NIVEL_FIGURITA[hecha.estrellas] : i === av.hechas.length ? "actual" : "");
    if (hecha) li.innerHTML = arte.icono("ok");
    else li.textContent = String(i + 1);
    li.setAttribute("aria-label", "Adivinanza " + (i + 1) + (hecha ? ", lista" : i === av.hechas.length ? ", ahora" : ""));
    ol.appendChild(li);
  }
}

function fraseNodo(m) {
  const frase = el("div", "frase");
  m.pictos.forEach((p, k) => {
    if (k) frase.appendChild(el("span", "mas", "+"));
    frase.appendChild(picto(p));
  });
  return frase;
}

function pintarMensajes(msgs) {
  const b = $("#j-burbuja");
  b.replaceChildren();
  let fila = null;
  msgs.forEach((m) => {
    if (m.tipo === "ADIVINANZA" && b.lastChild) {
      if (!fila) {
        fila = el("div", "fila-pistas");
        b.lastChild.appendChild(fila);
      } else fila.appendChild(el("span", "y", "y"));
      const p = el("div", "pista");
      p.append(fraseNodo(m), el("div", "texto", m.texto));
      fila.appendChild(p);
      return;
    }
    const caja = el("div", "msg" + (m.tipo === "ERROR" && msgs.length > 1 ? " sec" : "") + (m.tipo === "VICTORIA" ? " ok" : ""));
    const texto = m.tipo === "PREGUNTA" ? (m.texto.match(/^¡[^!]*!/) || [m.texto])[0] : m.texto;
    caja.append(fraseNodo(m), el("div", "texto", texto));
    b.appendChild(caja);
  });
  b.classList.remove("entra");
  void b.offsetWidth;
  b.classList.add("entra");
}

function pintarPistas(pistas, intentos) {
  const c = $("#j-pistas");
  c.hidden = !pistas || !pistas.length || intentos === 0;
  if (c.hidden) return;
  c.replaceChildren(el("span", "pistas-tit", "Pistas:"));
  pistas.forEach((p) => {
    const chip = el("div", "pchip" + (p.tipo === "fuerte" ? " fuerte" : ""));
    const mini = el("div", "mini");
    p.pictos.forEach((x) => mini.appendChild(imagen(x)));
    chip.append(mini, el("span", null, p.texto));
    c.appendChild(chip);
  });
}

function pintarTablero(d, nueva) {
  const t = $("#j-tablero");
  if (nueva || t.children.length !== d.tablero.length) {
    t.replaceChildren();
    d.tablero.forEach((c, i) => {
      const b = el("button", "carta entra");
      b.dataset.clave = c.clave;
      b.style.animationDelay = i * 70 + "ms";
      b.addEventListener("animationend", (ev) => {
        if (ev.animationName === "carta-entra") b.classList.remove("entra");
      });
      b.setAttribute("aria-label", i + 1 + ". " + c.label);
      b.append(el("span", "num", String(i + 1)), imagen(c), el("div", "lbl", c.label));
      b.insertAdjacentHTML("beforeend", `<span class="visto">${arte.icono("ok")}</span><svg class="dedo" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 4 L38 22 H29 V44 H19 V22 H10 Z" fill="#ffc93c" stroke="#1f2430" stroke-width="4" stroke-linejoin="round"/></svg>`);
      b.addEventListener("click", () => elegir(c.clave));
      t.appendChild(b);
    });
  }
  const activos = d.tablero.filter((c) => c.estado === "activo").length;
  d.tablero.forEach((c, i) => {
    const b = t.children[i];
    b.classList.remove("activo", "error", "oculto", "correcto", "foco", "modelo");
    b.classList.add(c.estado);
    b.disabled = c.estado !== "activo" || d.terminado;
    if (!d.terminado && c.estado === "activo" && d.ayuda_actual === "DOS_OPCIONES") b.classList.add("foco");
    if (!d.terminado && c.estado === "activo" && d.ayuda_actual === "MODELAR" && activos === 1) b.classList.add("modelo");
  });
  t.classList.toggle("terminado", d.terminado);
}

function pintarEscalera(d) {
  const usadas = new Set((d.ayudas || []).map((a) => a.accion));
  [...$("#j-escalera").children].forEach((li) => {
    li.classList.toggle("hecho", usadas.has(li.dataset.accion));
    li.classList.toggle("actual", !d.terminado && d.ayuda_actual === li.dataset.accion);
  });
  const nombre = $("#j-ayuda");
  nombre.hidden = d.terminado || !d.ayuda_actual;
  nombre.textContent = d.ayuda_actual ? NOMBRE_AYUDA[d.ayuda_actual] : "";
  let txt = "Intento " + (d.intentos + 1) + " de " + d.max_intentos;
  if (d.terminado) txt = d.intentos === 1 ? "¡Al primer intento!" : "¡En " + d.intentos + " intentos!";
  $("#j-intentos").textContent = txt;
}

function refrescarPanel() {
  pintarPanel($("#j-panel"), estado, decision, () => panel(false));
}

function aplicar(d, nueva) {
  estado = d;
  if (d.agente.decision) decision = d.agente.decision;
  pintarMensajes(d.mensajes);
  pintarPistas(d.pistas, d.intentos);
  pintarTablero(d, nueva);
  pintarEscalera(d);
  disposicion();
  refrescarPanel();
  const y = yachi();
  if (d.terminado) {
    expresion(y, "celebra");
    audio.sonidos.acierto();
    const turno = ++turnoFin;
    Promise.all([audio.hablar(d.voz), espera(1900)]).then(() => {
      if (turno === turnoFin) tFin = setTimeout(() => terminar(d), 300);
    });
    return;
  } else if (d.ultimo && !d.ultimo.correcto) {
    expresion(y, "anima ups");
    audio.sonidos.error();
  } else expresion(y, "");
  audio.hablar(d.voz).then(() => {
    if (estado !== d || d.terminado || app.pantalla !== "juego") return;
    expresion(y, "escucha");
    const t = titere.de(y);
    if (t) t.mirarA($("#j-tablero"), 1.3);
  });
}

function terminar(d) {
  if (app.pantalla !== "juego") return;
  const r = d.resumen;
  const registro = { fecha: new Date().toISOString(), escenario: r.escenario, nivel: r.nivel, objetivo: r.objetivo, intentos: r.intentos, errores: r.errores,
    resultado: r.resultado, estrellas: r.estrellas, acciones: r.acciones, costo: r.costo, primer_intento: r.primer_intento, perfil: r.perfil, politica: r.politica,
    duracion: Math.round((Date.now() - inicio) / 1000), modo: config.modo || "libre" };
  app.alTerminar(d, registro);
}

function elegir(clave) {
  if (ocupado || !estado || estado.terminado) return;
  const c = estado.tablero.find((x) => x.clave === clave);
  if (!c || c.estado !== "activo") return;
  ocupado = true;
  audio.sonidos.toque();
  const carta = $(`#j-tablero [data-clave="${clave}"]`);
  const t = titere.de(yachi());
  if (t && carta) t.mirarA(carta, 1.1);
  try {
    const d = motor.elegir(clave);
    if (!d.ignorado) aplicar(d, false);
  } catch (e) {
    console.error(e);
    aviso("Algo falló al responder: " + e.message, "error");
  } finally {
    ocupado = false;
  }
}

function tutorial(alCerrar) {
  const P = motor.info().pictos;
  const t = html(`<div class="tarjeta tutorial" role="dialog" aria-modal="true" aria-label="Cómo se juega"><h2>¿Cómo se juega?</h2><ol class="pasos"></ol>
    <div class="acciones"><button class="btn grande">¡Entendido!</button></div></div>`);
  [[P.escuchar, "ESCUCHA", "la adivinanza"], [P.mirar, "MIRA", "los dibujos"], [P.tocar, "TOCA", "la respuesta"]].forEach(([p, titulo, detalle], i) => {
    const li = html(`<li class="paso"><span class="paso-n">${i + 1}</span></li>`);
    li.append(imagen(p), el("div", "paso-tit", titulo), el("div", "paso-det", detalle));
    $(".pasos", t).appendChild(li);
  });
  const m = modal(t, {
    alCerrar: () => {
      datos.activo().tutorial = true;
      datos.guardar();
      alCerrar();
    },
  });
  $("button.grande", t).addEventListener("click", m.cerrar);
  audio.hablar("Escucha la adivinanza, mira los dibujos y toca la respuesta.");
}

function mostrar(params) {
  const e = datos.activo();
  const a = datos.ajustes();
  config = params;
  turnoFin++;
  clearTimeout(tFin);
  estado = null;
  decision = null;
  $("#j-ia").hidden = !a.botonIA;
  if (!a.botonIA) panel(false);
  const y = yachi();
  vestir(y);
  expresion(y, "piensa");
  pintarEstaciones();
  $("#j-burbuja").replaceChildren();
  $("#j-tablero").replaceChildren();
  $("#j-pistas").hidden = true;
  const cfg = { modo: params.modo || "libre", politica: a.politica, perfil: a.perfil, historial: e.historial, nivel: params.nivel != null ? params.nivel : a.nivel };
  if (cfg.modo === "aventura") {
    cfg.excluir = (e.aventura ? e.aventura.hechas : []).map((h) => h.clave);
    cfg.aventura = e.aventura ? e.aventura.id : null;
    if (e.aventura && e.aventura.elegido) Object.assign(cfg, { nivel: e.aventura.nivel, elegido: true });
    if (e.aventura && e.aventura.solo) cfg.solo = e.aventura.solo;
  }
  if (params.objetivo) cfg.objetivo = params.objetivo;
  if (params.escenario) cfg.escenario = params.escenario;
  if (params.semilla != null) cfg.semilla = params.semilla;
  let d;
  try {
    d = motor.nueva(cfg);
  } catch (err) {
    console.error(err);
    aviso("No se pudo crear la adivinanza: " + err.message, "error");
    ir("inicio");
    return;
  }
  const jugar = () => {
    inicio = Date.now();
    aplicar(d, true);
  };
  if (!e.tutorial) tutorial(jugar);
  else jugar();
}

export const vistaActual = () => estado;

export function tecla(ev) {
  const k = ev.key.toLowerCase();
  if (k >= "1" && k <= "8" && estado) {
    const c = estado.tablero[Number(k) - 1];
    if (c) elegir(c.clave);
  } else if (k === "r") audio.repetir();
}

export function montarJuego() {
  montar();
  registrar("juego", {
    mostrar,
    salir: () => {
      turnoFin++;
      clearTimeout(tFin);
      audio.callar();
    },
  });
}
