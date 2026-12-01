import { icono } from "./arte.js";
import { el, html } from "./util.js";

export const RAIZ = "../../";
export const NIVEL_FIGURITA = { 3: "oro", 2: "plata", 1: "bronce", 0: "vacia" };
export const NOMBRE_FIGURITA = { 3: "de oro", 2: "de plata", 1: "de bronce" };

export function rutaImagen(p) {
  return p && p.arasaac ? RAIZ + "datos/pictogramas/" + p.arasaac + ".png" : null;
}

export function imagen(p, clase = "img") {
  const caja = el("div", clase);
  const src = rutaImagen(p);
  const emoji = () => el("span", "emoji", (p && p.emoji) || "❔");
  if (src) {
    const im = new Image();
    im.alt = (p && p.label) || "";
    im.draggable = false;
    im.src = src;
    im.onerror = () => caja.replaceChildren(emoji());
    caja.appendChild(im);
  } else caja.appendChild(emoji());
  return caja;
}

export function picto(p) {
  const d = el("div", "pic");
  d.append(imagen(p), el("div", "lbl", p.label));
  return d;
}

export function estrellas(n) {
  const caja = el("div", "fig-estrellas");
  caja.innerHTML = [1, 2, 3].map((i) => icono("estrella", i <= n ? "" : "no")).join("");
  caja.setAttribute("aria-label", n + " de 3 estrellas");
  return caja;
}

export function figurita(p, n, opciones = {}) {
  const f = el(opciones.boton ? "button" : "div", "figurita " + NIVEL_FIGURITA[n || 0] + (opciones.brilla ? " brilla" : ""));
  f.append(imagen(p, "fig-disco"));
  f.append(estrellas(n || 0));
  if (opciones.nombre !== false) f.append(el("div", "fig-nombre", p.label));
  if (opciones.boton) {
    f.type = "button";
    f.setAttribute("aria-label", p.label + (n ? ", figurita " + NOMBRE_FIGURITA[n] : ", todavía no la tienes"));
  }
  return f;
}

export function confeti(cantidad = 90) {
  if (document.documentElement.classList.contains("suave")) return;
  let c = document.querySelector(".confeti");
  if (!c) {
    c = el("div", "confeti");
    document.body.appendChild(c);
  }
  const alto = window.innerHeight + 60;
  const colores = ["#ffc93c", "#2f9e5b", "#17a6a3", "#e8504f", "#ff8fb1", "#1f2430"];
  const piezas = [];
  for (let k = 0; k < cantidad; k++) {
    const p = el("i");
    p.style.left = Math.random() * 100 + "%";
    p.style.background = colores[k % colores.length];
    p.style.setProperty("--h", alto + "px");
    p.style.setProperty("--x", (Math.random() - 0.5) * 220 + "px");
    p.style.setProperty("--r", (Math.random() - 0.5) * 1080 + "deg");
    p.style.setProperty("--d", 1.7 + Math.random() * 1.7 + "s");
    p.style.setProperty("--w", Math.random() * 0.6 + "s");
    c.appendChild(p);
    piezas.push(p);
  }
  setTimeout(() => piezas.forEach((p) => p.remove()), 4200);
}

let tAviso = null;
export function aviso(texto, tipo = "") {
  document.querySelectorAll(".aviso").forEach((a) => a.remove());
  clearTimeout(tAviso);
  if (!texto) return;
  const a = el("div", "aviso " + tipo, texto);
  a.setAttribute("role", tipo === "error" ? "alert" : "status");
  document.body.appendChild(a);
  tAviso = setTimeout(() => a.remove(), tipo === "error" ? 9000 : 3600);
}

export function capas() {
  return document.getElementById("capas");
}

export function modal(contenido, opciones = {}) {
  const velo = el("div", "velo " + (opciones.claseVelo || ""));
  const tarjeta = typeof contenido === "string" ? html(contenido) : contenido;
  velo.appendChild(tarjeta);
  const previo = document.activeElement;
  const cerrar = () => {
    velo.remove();
    document.removeEventListener("keydown", tecla, true);
    if (opciones.alCerrar) opciones.alCerrar();
    if (previo && previo.focus) previo.focus();
  };
  const tecla = (ev) => {
    if (ev.key === "Escape" && opciones.cerrable !== false) {
      ev.stopPropagation();
      cerrar();
    }
  };
  if (opciones.cerrable !== false) {
    const x = html(`<button class="btn-icono cerrar" aria-label="Cerrar">${icono("cerrar")}</button>`);
    x.addEventListener("click", cerrar);
    tarjeta.appendChild(x);
    velo.addEventListener("click", (ev) => {
      if (ev.target === velo) cerrar();
    });
  }
  document.addEventListener("keydown", tecla, true);
  capas().appendChild(velo);
  const foco = tarjeta.querySelector("[autofocus], .btn, button, input");
  if (foco) foco.focus({ preventScroll: true });
  return { velo, tarjeta, cerrar };
}

export function confirmar(titulo, texto, etiquetaSi = "Sí", etiquetaNo = "No") {
  return new Promise((resolver) => {
    const t = html(`<div class="tarjeta" role="dialog" aria-modal="true"><h2></h2><p style="margin-top:8px"></p>
      <div class="acciones"><button class="btn blanco" data-r="no"></button><button class="btn" data-r="si"></button></div></div>`);
    t.querySelector("h2").textContent = titulo;
    t.querySelector("p").textContent = texto;
    t.querySelector('[data-r="no"]').textContent = etiquetaNo;
    t.querySelector('[data-r="si"]').textContent = etiquetaSi;
    let respuesta = false;
    const m = modal(t, { alCerrar: () => resolver(respuesta) });
    t.querySelectorAll("[data-r]").forEach((b) => b.addEventListener("click", () => {
      respuesta = b.dataset.r === "si";
      m.cerrar();
    }));
  });
}
