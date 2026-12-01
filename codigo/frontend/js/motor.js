const RAIZ = "../../";
const BASE = "/home/pyodide/proyecto/";
const MODULOS = ["__init__", "datos", "catalogo", "lenguaje", "informacion", "juego", "politicas", "perfil", "simulador", "banco", "progreso", "director", "consejos", "sesion"];
const DATOS = ["datos/catalogo.json", "datos/escenarios.json", "datos/banco_escenarios.json", "codigo/ia_models/modelos/q_tabla.json"];

let S = null;
let INFO = null;
let TABLA = null;

export async function cargar(avance) {
  if (location.protocol === "file:") throw new Error("archivo");
  if (typeof loadPyodide !== "function") throw new Error("No se pudo cargar Pyodide (vendor/pyodide/pyodide.js).");
  avance("Yachi se está despertando…", 12);
  const rutas = MODULOS.map((m) => "codigo/backend/pictoadivina/" + m + ".py").concat(DATOS);
  const descargas = Promise.all(rutas.map(async (r) => {
    const resp = await fetch(RAIZ + r, { cache: "no-cache" });
    if (!resp.ok) throw new Error("No se encontró " + r);
    return [r, await resp.text()];
  }));
  const py = await loadPyodide({ indexURL: new URL("vendor/pyodide/", location.href).href });
  avance("Yachi abre los ojos…", 68);
  const archivos = await descargas;
  ["codigo/backend/pictoadivina", "datos", "codigo/ia_models/modelos"].forEach((d) => py.FS.mkdirTree(BASE + d));
  archivos.forEach(([r, t]) => py.FS.writeFile(BASE + r, t));
  TABLA = JSON.parse(archivos[archivos.length - 1][1]);
  py.runPython(["import os, sys", "os.environ['PICTOADIVINA_RAIZ'] = '" + BASE + "'", "sys.path.insert(0, '" + BASE + "codigo/backend')"].join("\n"));
  avance("Yachi estira las alas…", 88);
  S = py.pyimport("pictoadivina.sesion");
  INFO = JSON.parse(S.info_json());
  avance("¡Listo!", 100);
  return INFO;
}

export const listo = () => S !== null;
export const info = () => INFO;
export const tablaQ = () => TABLA;
export const nueva = (config) => JSON.parse(S.nueva_json(JSON.stringify(config)));
export const elegir = (clave) => JSON.parse(S.elegir_json(clave));
export const progreso = (historial) => JSON.parse(S.progreso_json(JSON.stringify(historial || [])));
export const ficha = (clave) => JSON.parse(S.ficha_json(clave));
export const demo = (config) => JSON.parse(S.demo_json(JSON.stringify(config || {})));
export const plan = (config) => JSON.parse(S.plan_json(JSON.stringify(config || {})));
export const consejos = (config) => JSON.parse(S.consejos_json(JSON.stringify(config || {})));
