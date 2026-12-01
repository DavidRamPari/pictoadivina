import * as arte from "./arte.js";
import { el, html } from "./util.js";
import { imagen } from "./ui.js";

export const NOMBRE_AYUDA = { REPETIR: "Repetir", PISTA: "Pista", PISTA_FUERTE: "Pista fuerte", DOS_OPCIONES: "Quedan dos", MODELAR: "Te lo muestro" };
export const ICONO_AYUDA = { REPETIR: "repetir", PISTA: "pista", PISTA_FUERTE: "fuerte", DOS_OPCIONES: "dos", MODELAR: "mostrar" };
export const ORDEN_AYUDAS = ["REPETIR", "PISTA", "PISTA_FUERTE", "DOS_OPCIONES", "MODELAR"];
export const NOMBRE_POLITICA = { q_learning: "Q-learning", escalera_id3: "Escalera ID3", aleatoria: "Aleatoria" };
const ULTIMA = Object.assign({ NINGUNA: "ninguna" }, NOMBRE_AYUDA);

export function chipsEstado(s) {
  const caja = el("div", "ia-chips");
  [["Perfil", s[0]], ["Errores", s[1]], ["Última ayuda", ULTIMA[s[2]] || s[2]], ["Error", s[3]], ["Quedan", s[4]],
    ["Pista común", Number(s[5]) ? "sí" : "no"], ["Pista fuerte", Number(s[6]) ? "sí" : "no"], ["Puede repetir", Number(s[7]) ? "sí" : "no"]].forEach(([k, v]) => {
    const c = el("span");
    c.append(document.createTextNode(k + ": "), el("b", null, String(v)));
    caja.appendChild(c);
  });
  return caja;
}

export function barrasQ(q, validas, elegida) {
  const valores = Object.values(q);
  const min = Math.min(0, ...valores);
  const max = Math.max(...valores, 0.001);
  const caja = el("div", "ia-q");
  validas.forEach((a) => {
    const nombre = el("span", a === elegida ? "elegida" : "", NOMBRE_AYUDA[a]);
    const barra = el("div", "barra");
    const i = el("i");
    i.style.width = (a in q ? Math.max(3, (100 * (q[a] - min)) / (max - min || 1)) : 0) + "%";
    barra.appendChild(i);
    caja.append(nombre, barra, el("span", "num", a in q ? q[a].toFixed(2) : "sin dato"));
  });
  return caja;
}

export function barrasPerfil(prob, usado) {
  const caja = el("div", "ia-q");
  ["bajo", "medio", "alto"].forEach((p) => {
    const barra = el("div", "barra");
    const i = el("i");
    i.style.width = Math.max(2, Math.round(100 * prob[p])) + "%";
    barra.appendChild(i);
    caja.append(el("span", p === usado ? "elegida" : "", p), barra, el("span", "num", Math.round(100 * prob[p]) + " %"));
  });
  return caja;
}

export function listaCandidatos(candidatos) {
  const max = Math.max(...candidatos.map((c) => c.prioridad), 0.001);
  const caja = el("div", "ia-cand");
  candidatos.forEach((c, k) => {
    const fila = el("div", "ia-cand-fila" + (k === 0 ? " primero" : ""));
    const barra = el("div", "barra");
    const i = el("i");
    i.style.width = Math.max(4, (100 * Math.max(0, c.prioridad)) / max) + "%";
    barra.appendChild(i);
    const txt = el("div", "ia-cand-txt");
    txt.append(el("b", null, c.picto ? c.picto.label : c.nombre.toUpperCase()), el("small", null, c.motivo));
    fila.append(c.picto ? imagen(c.picto, "ia-pic") : el("span"), txt, barra, el("span", "num", c.prioridad.toFixed(2)));
    caja.appendChild(fila);
  });
  return caja;
}

function bloque(titulo, nota) {
  const b = html(`<section class="ia-bloque"><h3></h3></section>`);
  b.querySelector("h3").textContent = titulo;
  if (nota) b.appendChild(el("p", "ia-nota", nota));
  return b;
}

export function pintarPanel(nodo, v, decision, alCerrar) {
  nodo.replaceChildren();
  const cab = html(`<div class="ia-cab"><div><h2>Así decide la IA</h2><p>Panel para el educador</p></div>
    <button class="btn-icono" aria-label="Cerrar el panel">${arte.icono("cerrar")}</button></div>`);
  cab.querySelector("button").addEventListener("click", alCerrar);
  nodo.appendChild(cab);
  if (!v) return;
  const a = v.agente;

  const b1 = bloque("1. Director de la aventura", v.director ? "Elige la palabra y el nivel con el historial del estudiante (muestreo de Thompson)." : "Partida libre: el educador eligió la adivinanza.");
  const datos1 = el("div", "ia-datos");
  datos1.append(dato("Nivel", v.nivel + " (" + v.tablero.length + " pictogramas)"));
  if (!v.director) datos1.append(dato("Tablero", v.escenario));
  b1.appendChild(datos1);
  if (v.director) {
    b1.appendChild(el("p", "ia-nota", "Nivel de la aventura (se decide al empezarla y no cambia hasta llegar a la casa): " + v.director.nivel.motivo + "."));
    const secreto = html(`<div class="ia-secreto"><button class="ia-ver">Ver la palabra elegida y las candidatas</button></div>`);
    const lista = el("div");
    lista.append(el("p", "ia-nota", "Tablero del banco: " + v.escenario + ". Prioridad de las cinco primeras palabras:"), listaCandidatos(v.director.candidatos));
    lista.hidden = true;
    secreto.appendChild(lista);
    secreto.querySelector("button").addEventListener("click", (ev) => {
      lista.hidden = !lista.hidden;
      ev.currentTarget.textContent = lista.hidden ? "Ver la palabra elegida y las candidatas" : "Ocultar";
    });
    b1.appendChild(secreto);
  }
  nodo.appendChild(b1);

  const n = a.estimacion.partidas;
  const b2 = bloque("2. Perfil del estudiante", n < 3 ? "Clasificador bayesiano. Con menos de 3 partidas todavía no decide y empieza en «medio»."
    : "Clasificador bayesiano con los aciertos al primer intento de sus últimas " + n + " partidas.");
  b2.appendChild(barrasPerfil(a.estimacion.probabilidades, a.perfil));
  b2.appendChild(el("p", "ia-nota", "El agente usa el perfil «" + a.perfil + "» (" + a.perfil_fuente + ")."));
  nodo.appendChild(b2);

  const b3 = bloque("3. Agente de ayudas: " + (NOMBRE_POLITICA[a.politica] || a.politica));
  if (!decision) b3.appendChild(el("p", "ia-nota", "Todavía no hubo errores. Cuando el estudiante se equivoque, aquí se verá qué ayuda elige el agente y por qué."));
  else {
    b3.appendChild(el("p", "ia-nota", "Estado que observa el agente:"));
    b3.appendChild(chipsEstado(decision.estado));
    const q = (decision.detalle && decision.detalle.q) || {};
    if (Object.keys(q).length) {
      b3.appendChild(el("p", "ia-nota", "Valor Q de cada ayuda válida (elige la mayor):"));
      b3.appendChild(barrasQ(q, decision.validas, decision.accion));
    }
    const motivo = el("p", "ia-decision");
    motivo.append(document.createTextNode("Ayuda elegida: "), el("b", null, decision.nombre), document.createTextNode(". Motivo: " + ((decision.detalle && decision.detalle.motivo) || "") + "."));
    b3.appendChild(motivo);
    const ranking = (decision.detalle && decision.detalle.ranking_ig) || [];
    if (ranking.length) {
      b3.appendChild(el("p", "ia-nota", "Pistas posibles ordenadas por ganancia de información (ID3):"));
      const ol = el("ol", "ia-ig");
      ranking.slice(0, 3).forEach((f) => {
        const li = el("li");
        li.append(el("span", null, f.texto), el("small", null, "quedan " + f.quedan + ", IG " + f.IG.toFixed(2) + " bits"));
        ol.appendChild(li);
      });
      b3.appendChild(ol);
    }
  }
  nodo.appendChild(b3);

  const b4 = bloque("Partida");
  const datos4 = el("div", "ia-datos");
  datos4.append(dato("Intentos", v.intentos + " de " + v.max_intentos), dato("Errores", String(v.errores)),
    dato("Ayudas", (v.ayudas || []).map((x) => x.nombre).join(", ") || "ninguna"));
  b4.appendChild(datos4);
  nodo.appendChild(b4);
}

export function dato(etiqueta, valor) {
  const d = el("div", "ia-dato");
  d.append(el("small", null, etiqueta), el("b", null, valor));
  return d;
}
