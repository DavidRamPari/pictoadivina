import { NOMBRES_AVATAR } from "./arte.js";

const CLAVE = "pictoadivina.v2";
const CLAVE_V1 = "pictoadivina.historial.v1";
const CLAVE_V1_ACTIVO = "pictoadivina.estudiante";
export const AJUSTES_BASE = { voz: true, narrador: true, sonido: true, suave: false, estaciones: 5, politica: "q_learning", perfil: "auto", nivel: "auto", botonIA: false, vozNombre: "" };

function leer(clave) {
  try {
    const v = localStorage.getItem(clave);
    return v == null ? null : JSON.parse(v);
  } catch (e) {
    return null;
  }
}

export const RANURA = { chullo: "cabeza", corona: "cabeza", sombrero: "cabeza", birrete: "cabeza", bufanda: "cuello", mono: "cuello", capa: "cuello", lentes: "ojos" };

export function normalizarRopa(r) {
  const ropa = { cabeza: "", cuello: "", ojos: "" };
  if (!r || typeof r !== "object") return ropa;
  if (RANURA[r.cabeza] === "cabeza") ropa.cabeza = r.cabeza;
  if (RANURA[r.cuello] === "cuello") ropa.cuello = r.cuello;
  else if (r.bufanda === true) ropa.cuello = "bufanda";
  if (r.ojos === "lentes" || r.lentes === true) ropa.ojos = "lentes";
  return ropa;
}

function nuevoId() {
  return "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function estudianteNuevo(apodo, avatar, historial) {
  return { id: nuevoId(), apodo, avatar, creado: new Date().toISOString(), historial: historial || [], ropa: normalizarRopa(),
    ropaNueva: [], tutorial: false, aventura: null };
}

function migrarV1(bd) {
  const v1 = leer(CLAVE_V1);
  if (!v1 || typeof v1 !== "object") return;
  const activoV1 = leer(CLAVE_V1_ACTIVO);
  Object.keys(v1).forEach((nombre, i) => {
    if (!Array.isArray(v1[nombre]) || !v1[nombre].length) return;
    const e = estudianteNuevo(nombre, NOMBRES_AVATAR[i % NOMBRES_AVATAR.length], v1[nombre]);
    e.tutorial = true;
    bd.estudiantes[e.id] = e;
    if (nombre === activoV1) bd.activo = e.id;
  });
}

function normalizar(bd) {
  if (!bd || bd.version !== 2 || typeof bd.estudiantes !== "object" || !bd.estudiantes) {
    bd = { version: 2, activo: null, estudiantes: {}, ajustes: {} };
    migrarV1(bd);
  }
  bd.ajustes = Object.assign({}, AJUSTES_BASE, bd.ajustes || {});
  if (!bd.ajustes.migrado16) {
    bd.ajustes.botonIA = false;
    bd.ajustes.migrado16 = true;
  }
  Object.values(bd.estudiantes).forEach((e) => {
    e.historial = Array.isArray(e.historial) ? e.historial : [];
    e.ropa = normalizarRopa(e.ropa);
    e.ropaNueva = Array.isArray(e.ropaNueva) ? e.ropaNueva.filter((id) => RANURA[id]) : [];
    e.avatar = NOMBRES_AVATAR.includes(e.avatar) ? e.avatar : "sol";
  });
  if (!Object.keys(bd.estudiantes).length) {
    const e = estudianteNuevo("Invitado", "sol");
    bd.estudiantes[e.id] = e;
  }
  if (!bd.estudiantes[bd.activo]) bd.activo = Object.keys(bd.estudiantes)[0];
  return bd;
}

let bd = normalizar(leer(CLAVE));

export function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(bd));
    return true;
  } catch (e) {
    return false;
  }
}

export const ajustes = () => bd.ajustes;

export function cambiarAjuste(clave, valor) {
  bd.ajustes[clave] = valor;
  guardar();
}

export const estudiantes = () => Object.values(bd.estudiantes).sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
export const estudiante = (id) => bd.estudiantes[id] || null;
export const activo = () => bd.estudiantes[bd.activo];

export function activar(id) {
  if (bd.estudiantes[id]) {
    bd.activo = id;
    guardar();
  }
  return activo();
}

export function crearEstudiante(apodo, avatar, historial) {
  const e = estudianteNuevo(String(apodo).trim().slice(0, 18) || "Invitado", NOMBRES_AVATAR.includes(avatar) ? avatar : "sol", historial);
  bd.estudiantes[e.id] = e;
  guardar();
  return e;
}

export function editarEstudiante(id, cambios) {
  const e = bd.estudiantes[id];
  if (!e) return null;
  if (cambios.apodo != null) e.apodo = String(cambios.apodo).trim().slice(0, 18) || e.apodo;
  if (cambios.avatar && NOMBRES_AVATAR.includes(cambios.avatar)) e.avatar = cambios.avatar;
  guardar();
  return e;
}

export function borrarEstudiante(id) {
  delete bd.estudiantes[id];
  bd = normalizar(bd);
  guardar();
}

export function borrarHistorial(id) {
  const e = bd.estudiantes[id];
  if (!e) return;
  e.historial = [];
  e.aventura = null;
  e.ropa = normalizarRopa();
  guardar();
}

export function agregarPartida(registro) {
  activo().historial.push(registro);
  guardar();
}

export function copia() {
  return JSON.stringify({ app: "PictoAdivina", exportado: new Date().toISOString(), datos: bd }, null, 1);
}

export function restaurar(texto) {
  const d = JSON.parse(texto);
  const nuevo = d && d.datos ? d.datos : d;
  if (!nuevo || nuevo.version !== 2 || typeof nuevo.estudiantes !== "object") throw new Error("El archivo no es una copia de PictoAdivina.");
  bd = normalizar(nuevo);
  guardar();
}

export function borrarTodo() {
  bd = normalizar({ version: 2, activo: null, estudiantes: {}, ajustes: bd.ajustes });
  guardar();
}

export function csv(e) {
  const cols = ["fecha", "objetivo", "escenario", "nivel", "intentos", "errores", "resultado", "estrellas", "acciones", "costo", "primer_intento", "perfil", "politica",
    "aventura", "estacion", "duracion"];
  const celda = (v) => '"' + String(v == null ? "" : Array.isArray(v) ? v.join(" > ") : v).replace(/"/g, '""') + '"';
  const filas = [["estudiante"].concat(cols).join(",")];
  e.historial.forEach((r) => filas.push([celda(e.apodo)].concat(cols.map((c) => celda(r[c]))).join(",")));
  return "﻿" + filas.join("\n");
}
