import * as datos from "./datos.js";
import * as motor from "./motor.js";
import * as audio from "./audio.js";

export const app = { pantalla: "inicio", progreso: null, alTerminar: null };
const pantallas = {};

export function registrar(nombre, pantalla) {
  pantallas[nombre] = pantalla;
}

export function ir(nombre, parametros) {
  const actual = pantallas[app.pantalla];
  if (actual && actual.salir && app.pantalla !== nombre) actual.salir();
  audio.callar();
  document.querySelectorAll(".pantalla").forEach((p) => {
    p.hidden = p.id !== "p-" + nombre;
  });
  app.pantalla = nombre;
  const nodo = document.getElementById("p-" + nombre);
  nodo.classList.remove("entra");
  void nodo.offsetWidth;
  nodo.classList.add("entra");
  nodo.scrollTop = 0;
  if (pantallas[nombre] && pantallas[nombre].mostrar) pantallas[nombre].mostrar(parametros || {});
}

export function progreso(refrescar) {
  if (refrescar || !app.progreso) app.progreso = motor.progreso(datos.activo().historial);
  return app.progreso;
}

export function clasesRopa(ropa, libres) {
  const r = datos.normalizarRopa(ropa);
  return [r.cabeza, r.cuello, r.ojos].filter((id) => id && (!libres || libres.includes(id))).map((id) => "con-" + id);
}

export function ropaPuesta(ropa, id) {
  return ropa[datos.RANURA[id]] === id;
}

export function cambiarRopa(ropa, id, poner) {
  const k = datos.RANURA[id];
  if (k) ropa[k] = poner || ropa[k] !== id ? id : "";
}

export function vestir(nodo, extra) {
  if (!nodo) return;
  const e = datos.activo();
  const fijas = [...nodo.classList].filter((c) => !c.startsWith("con-"));
  nodo.setAttribute("class", fijas.concat(clasesRopa(e.ropa)).concat(extra || []).join(" "));
}

export function expresion(nodo, nombre) {
  if (!nodo) return;
  if (nodo.__titere) return nodo.__titere.expresar(nombre);
  const quitar = ["feliz", "piensa", "anima", "saluda", "celebra", "duerme", "despierta", "mira-der"];
  quitar.forEach((c) => nodo.classList.remove(c));
  if (nombre) nombre.split(" ").forEach((c) => nodo.classList.add(c));
}
