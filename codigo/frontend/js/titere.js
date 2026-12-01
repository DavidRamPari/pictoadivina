import { parpadoSup, parpadoInf, bocaInterior, formaAla, formaChullo, anclaChullo, OJOS } from "./arte.js";
import * as labios from "./labios.js";

const H = 1 / 120;
const RAD = Math.PI / 180;
const vivos = new Set();
const actividad = { t: -1e9 };
let raf = 0;
let previo = 0;
let manual = false;
let oyendo = false;

const PADRE = {
  sombra: null, raiz: null, cola: "raiz", "pata-i": "raiz", "pata-d": "raiz", cuerpo: "raiz",
  "bufanda-punta": "cuerpo", mono: "cuerpo", "capa-i": "cuerpo", "capa-d": "cuerpo", cabeza: "cuerpo",
  "oreja-i": "cabeza", "oreja-d": "cabeza", corona: "cabeza", sombrero: "cabeza", "borla-b": "cabeza", gorro: "cabeza",
  "solapa-i": "gorro", "solapa-d": "gorro", "cuerda-i": "solapa-i", "cuerda-d": "solapa-d", punta: "gorro", borla: "gorro",
  cara: "cabeza", mejillas: "cara", "ojos-feliz": "cara", mandibula: "cara", pico: "cara", "ojo-i": "cara", "ojo-d": "cara",
  "iris-i": "ojo-i", "iris-d": "ojo-d", "pupila-i": "iris-i", "pupila-d": "iris-d", "brillo-i": "ojo-i", "brillo-d": "ojo-d",
  "inferior-i": "ojo-i", "inferior-d": "ojo-d", "parpado-i": "ojo-i", "parpado-d": "ojo-d",
};
const ORDEN = Object.keys(PADRE);

const FISICA = {
  cola: { d: [0, 29], g: 0, k: 0.05, c: 0.08, lim: 18 },
  "bufanda-punta": { d: [1, 48], g: 1600, k: 0.03, c: 0.05, lim: 30 },
  mono: { d: [0, 12], g: 0, k: 0.1, c: 0.16, lim: 9 },
  "capa-i": { d: [-46, 100], g: 900, k: 0.05, c: 0.07, lim: 12 },
  "capa-d": { d: [46, 100], g: 900, k: 0.05, c: 0.07, lim: 12 },
  sombrero: { d: [0, -44], g: 0, k: 0.12, c: 0.2, lim: 6 },
  "borla-b": { d: [3, 32], g: 2600, k: 0.004, c: 0.03, lim: 55 },
  "oreja-i": { d: [-34, -54], g: 0, k: 0.045, c: 0.1, lim: 16 },
  "oreja-d": { d: [34, -54], g: 0, k: 0.045, c: 0.1, lim: 16 },
  corona: { d: [0, -49], g: 0, k: 0.12, c: 0.2, lim: 7 },
  "solapa-i": { d: [0, 76], g: 1000, k: 0.06, c: 0.12, lim: 7 },
  "solapa-d": { d: [0, 76], g: 1000, k: 0.06, c: 0.12, lim: 7 },
  "cuerda-i": { d: [0, 30], g: 2600, k: 0.004, c: 0.03, lim: 50 },
  "cuerda-d": { d: [0, 30], g: 2600, k: 0.004, c: 0.03, lim: 50 },
  punta: { d: [0, -34], g: 0, k: 0.09, c: 0.14, lim: 16 },
  borla: { d: [0, -14], g: 0, k: 0.12, c: 0.16, lim: 14 },
};

export const CANALES = {
  x: [0, 2.6, 0.75], y: [0, 3, 0.7], inclina: [0, 2.2, 0.55], estira: [0, 3.2, 0.45], tronco: [0, 1.8, 0.6],
  cabeza: [0, 2.1, 0.52], cabezaX: [0, 2.4, 0.6], cabezaY: [0, 2.6, 0.55], giro: [0, 2.2, 0.72], cabeceo: [0, 2.6, 0.6],
  alaI: [0, 2.3, 0.42], alaD: [0, 2.3, 0.42], alaIc: [0, 3.5, 0.55], alaDc: [0, 3.5, 0.55], alaIl: [1, 3, 0.7], alaDl: [1, 3, 0.7], alaIa: [1, 3, 0.7], alaDa: [1, 3, 0.7], cola: [0, 2, 0.4],
  pataI: [0, 5, 0.7], pataD: [0, 5, 0.7], orejas: [0, 2.5, 0.5],
  ojos: [1, 4.5, 0.42], pupila: [1, 2.5, 0.8], parpado: [0, 5, 0.85], parpadoI: [0, 5, 0.85], parpadoD: [0, 5, 0.85],
  inferior: [0, 3.5, 0.85], ceja: [0, 3.5, 0.8], cejaD: [0, 3.5, 0.8], mejillas: [0, 1.2, 1], boca: [0, 13, 0.78], bocaAncho: [1, 10, 0.8],
  miradaX: [0, 2.5, 1], miradaY: [0, 2.5, 1],
};

export const POSES = {
  reposo: {},
  mira: { miradaX: 0.45, miradaY: 0.05, giro: 0.12, cabeza: 2 },
  feliz: { inferior: 0.48, mejillas: 1, cabeza: 4, alaI: 6, alaD: 6, pupila: 1.08, orejas: 0.3 },
  piensa: { cabeza: -9, giro: -0.15, cejaD: -0.35, parpadoD: 0.2, miradaX: -0.6, miradaY: -0.75, alaI: 2, alaD: 1, bocaAncho: 0.85 },
  anima: { cabeza: 7, ceja: 0.1, alaI: 18, alaD: 18, inferior: 0.3, mejillas: 0.6, orejas: -0.1, pupila: 1.1 },
  escucha: { cabeza: 11, giro: 0.1, ojos: 1.03, orejas: 0.5, pupila: 1.08 },
  sorpresa: { ojos: 1.12, pupila: 0.74, estira: 0.04, cabezaY: -3, alaI: 14, alaD: 14, boca: 0.3, bocaAncho: 0.8, orejas: 1 },
  duerme: { parpado: 1, inferior: 0.22, cabeza: 9, cabezaY: 5, cabeceo: 0.45, tronco: -1.5, orejas: -1, giro: 0.05, alaI: -2, alaD: -2 },
};

const CONDUCTA = {
  reposo: { cabeza: ["mirarLado", "ladear", "parpadeoLento", "mirarArriba"], cuerpo: ["pasito", "cola", "plumas", "estirar"] },
  mira: { cabeza: ["parpadeoLento", "ladear"], cuerpo: ["pasito", "cola"] },
  feliz: { cabeza: ["mirarLado", "ladear", "parpadeoLento"], cuerpo: ["pasito", "saltito", "cola", "plumas"] },
  piensa: { cabeza: ["hmm", "parpadeoLento"], cuerpo: ["cola"], mirada: "casa" },
  anima: { cabeza: ["ladear", "parpadeoLento"], cuerpo: ["pasito"] },
  escucha: { cabeza: ["ladear", "parpadeoLento", "mirarLado"], cuerpo: ["pasito", "cola"] },
  sorpresa: { cabeza: [], cuerpo: [] },
  duerme: { cabeza: [], cuerpo: [], parpadeo: false, mirada: "nada", respira: 2.1 },
};

const GRANDES = new Set(["x", "inclina", "estira", "alaI", "alaD", "cabeza", "giro", "tronco", "cabezaY", "cabeceo", "cola"]);

const CURVAS = {
  lin: (u) => u,
  seno: (u) => (1 - Math.cos(Math.PI * u)) / 2,
  sal: (u) => 1 - (1 - u) ** 3,
  ent: (u) => u ** 3,
  sube: (u) => 1 - (1 - u) * (1 - u),
  cae: (u) => u * u,
};

function generador(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Resorte {
  constructor(f, z, y) {
    this.k1 = z / (Math.PI * f);
    this.k2 = 1 / (2 * Math.PI * f) ** 2;
    this.fijar(y);
  }
  fijar(y) {
    this.y = y;
    this.yd = 0;
  }
  paso(h, x) {
    const k2 = Math.max(this.k2, (h * h) / 2 + (h * this.k1) / 2, h * this.k1);
    this.y += h * this.yd;
    this.yd += (h * (x - this.y - this.k1 * this.yd)) / k2;
    return this.y;
  }
}

function matriz(px, py, l) {
  const c = Math.cos(l[2] * RAD);
  const s = Math.sin(l[2] * RAD);
  const a = c * l[3];
  const b = s * l[3];
  const cc = -s * l[4];
  const d = c * l[4];
  return [a, b, cc, d, px + l[0] - a * px - cc * py, py + l[1] - b * px - d * py];
}

function por(m, n) {
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
}

function texto(m) {
  return `matrix(${m[0].toFixed(4)} ${m[1].toFixed(4)} ${m[2].toFixed(4)} ${m[3].toFixed(4)} ${m[4].toFixed(2)} ${m[5].toFixed(2)})`;
}

function evaluar(p, t) {
  if (t <= p[0][0]) return p[0][1];
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i + 1];
    if (t < b[0]) {
      const a = p[i];
      return a[1] + (b[1] - a[1]) * CURVAS[a[2] || "seno"]((t - a[0]) / (b[0] - a[0]));
    }
  }
  return p[p.length - 1][1];
}

function osc(t0, t1, periodo, a, b, decae = 0) {
  const k = [[t0, 0]];
  let t = t0 + periodo / 4;
  let i = 0;
  while (t < t1 - periodo / 4) {
    const f = decae ? Math.exp(-decae * (t - t0)) : 1;
    k.push([t, (i % 2 ? b : a) * f]);
    t += periodo / 2;
    i++;
  }
  k.push([Math.max(t, t1), 0]);
  return k;
}

function aleteo(t0, t1, periodo, alto, bajo) {
  const k = [[t0, 0]];
  let t = t0 + periodo / 2;
  let arriba = true;
  while (t < t1) {
    k.push([t, arriba ? alto : bajo]);
    arriba = !arriba;
    t += periodo / 2;
  }
  k.push([t + periodo / 2, 0]);
  return k;
}

const espejo = (p, f) => p.map(([t, v, e]) => [t, v * f, e]);

export const ACCIONES = {
  celebra: () => {
    const alas = aleteo(0.13, 1.28, 0.17, 76, 16);
    const patas = [[0, 0], [0.16, 0], [0.26, 5], [0.5, 5], [0.6, 0], [1.02, 0], [1.1, 4], [1.3, 4], [1.36, 0]];
    return {
      dur: 1.75, grupo: "cuerpo",
      suma: {
        y: [[0, 0, "sal"], [0.12, 4, "sube"], [0.37, -52, "cae"], [0.6, 0, "sal"], [0.68, 2], [0.86, 0, "sal"], [0.98, 2, "sube"], [1.17, -26, "cae"], [1.36, 0, "sal"], [1.43, 1.5], [1.6, 0]],
        estira: [[0, 0, "sal"], [0.12, -0.13, "sal"], [0.2, 0.12], [0.37, 0.01], [0.58, 0.06, "sal"], [0.68, -0.14, "sal"], [0.84, 0.05], [0.98, -0.07, "sal"], [1.05, 0.07], [1.17, 0.01], [1.34, 0.04, "sal"], [1.43, -0.1, "sal"], [1.56, 0.025], [1.7, 0]],
        alaI: alas, alaD: alas,
        cabeceo: [[0, 0], [0.12, 0.14], [0.32, -0.2], [0.6, 0.05], [0.76, 0], [0.98, 0.06], [1.15, -0.12], [1.4, 0.04], [1.6, 0]],
        cabeza: [[0, 0], [0.3, -5], [0.62, 4], [0.95, -3], [1.3, 3], [1.62, 0]],
        inclina: [[0, 0], [0.3, -3], [0.62, 0], [0.95, 3], [1.35, 0]],
        pataI: patas, pataD: patas,
        cola: [[0, 0], [0.3, 8], [0.5, -8], [0.7, 6], [0.9, -4], [1.1, 0]],
      },
      eventos: [[0, "estado", "feliz"], [0.05, "ojos", "feliz"], [1.6, "ojos", "normal"]],
    };
  },
  saluda: () => ({
    dur: 1.95, grupo: "alas",
    suma: {
      alaI: [[0, 0, "sal"], [0.26, 70], [0.6, 74], [1.0, 69], [1.4, 72], [1.85, 0]],
      alaIc: [[0, 0, "sal"], [0.26, 40], [0.42, 18], [0.58, 52], [0.74, 18], [0.9, 52], [1.06, 20], [1.22, 46], [1.5, 22], [1.85, 0]],
      alaD: [[0, 0], [0.3, 8], [1.5, 8], [1.9, 0]],
      cabeza: [[0, 0], [0.32, -6], [1.48, -6], [1.9, 0]],
      inclina: [[0, 0], [0.32, 2.2], [1.48, 2.2], [1.9, 0]],
      y: [[0, 0, "sube"], [0.08, 2, "sube"], [0.2, -8, "cae"], [0.32, 0, "sal"], [0.38, 1], [0.48, 0]],
      estira: [[0, 0], [0.08, -0.05], [0.16, 0.05], [0.32, -0.04], [0.44, 0]],
      inferior: [[0, 0], [0.3, 0.3], [1.55, 0.3], [1.9, 0]],
      mejillas: [[0, 0], [0.3, 0.7], [1.55, 0.7], [1.95, 0]],
      pupila: [[0, 0], [0.3, 0.08], [1.5, 0.08], [1.9, 0]],
    },
  }),
  despierta: () => ({
    dur: 2.4, grupo: "cuerpo",
    fija: {
      parpado: [[0, 1], [0.15, 1, "sal"], [0.45, 0.5], [0.62, 0.55, "ent"], [0.76, 1], [0.84, 1, "sal"], [1.02, 0.32], [1.12, 0.36, "ent"], [1.2, 1], [1.64, 1, "sal"], [1.8, 0], [2.4, 0]],
      inferior: [[0, 0.22], [1, 0.12], [1.2, 0.45], [1.64, 0.45, "sal"], [1.8, 0], [2.4, 0]],
    },
    suma: {
      boca: [[0, 0], [1.14, 0, "sal"], [1.36, 1.1], [1.56, 1.18], [1.72, 0]],
      bocaAncho: [[0, 0], [1.14, 0], [1.36, -0.12], [1.56, -0.12], [1.72, 0]],
      cabeceo: [[0, 0], [1.1, 0, "sal"], [1.36, -0.42], [1.6, -0.4], [1.78, 0]],
      alaI: [[0, 0], [1.1, 0, "sal"], [1.42, 52], [1.62, 56], [1.82, 0]],
      alaD: [[0, 0], [1.1, 0, "sal"], [1.42, 52], [1.62, 56], [1.82, 0]],
      estira: [[0, 0], [1.1, 0, "sal"], [1.4, 0.09], [1.62, 0.1, "ent"], [1.74, -0.06], [1.86, 0.02], [1.96, 0]],
      giro: osc(1.8, 2.3, 0.16, 0.3, -0.3, 2.5),
      cabeza: osc(1.8, 2.3, 0.16, 6, -6, 2.5),
      ojos: [[0, 0], [1.78, 0, "sal"], [1.86, 0.12], [2.4, 0]],
      pupila: [[0, 0], [1.78, 0], [1.86, 0.16], [2.4, 0]],
    },
    eventos: [[0.9, "estado", "reposo"]],
  }),
  ups: () => ({
    dur: 1.05, grupo: "cuerpo",
    suma: {
      ojos: [[0, 0, "sal"], [0.1, 0.07], [0.45, 0.02], [1, 0]],
      estira: [[0, 0, "sal"], [0.08, 0.03], [0.3, -0.015], [0.5, 0]],
      cabezaY: [[0, 0, "sal"], [0.1, -2.5], [0.5, -0.5], [1, 0]],
      cabeza: [[0, 0], [0.4, 6], [0.8, 6], [1.05, 0]],
      cabeceo: [[0, 0, "sal"], [0.12, -0.1], [0.5, -0.04], [0.66, 0.14], [0.84, -0.02], [1, 0]],
      alaI: [[0, 0, "sal"], [0.16, 16], [0.6, 10], [1, 0]],
      alaD: [[0, 0, "sal"], [0.16, 16], [0.6, 10], [1, 0]],
    },
    eventos: [[0.02, "parpadeo"]],
  }),
  salto: (r, op = {}) => {
    const total = Math.max(0.45, op.dur || 1.2);
    const n = Math.max(1, Math.round(total / 0.46));
    const P = total / n;
    const dir = op.dir || 1;
    const y = [[0, 0, "sal"]];
    const est = [[0, 0, "sal"]];
    const alas = [[0, 0]];
    const patas = [[0, 0]];
    for (let i = 0; i < n; i++) {
      const t = i * P;
      y.push([t + P * 0.12, 3, "sube"], [t + P * 0.52, -60, "cae"], [t + P * 0.92, 0, "sal"]);
      est.push([t + P * 0.12, -0.11, "sal"], [t + P * 0.26, 0.1], [t + P * 0.52, 0.02], [t + P * 0.86, 0.06, "sal"], [t + P * 0.98, -0.12, "sal"]);
      alas.push([t + P * 0.3, 66], [t + P * 0.5, 16], [t + P * 0.7, 62], [t + P * 0.9, 8]);
      patas.push([t + P * 0.2, 0], [t + P * 0.3, 4], [t + P * 0.78, 4], [t + P * 0.9, 0]);
    }
    y.push([total + 0.08, 1.5], [total + 0.2, 0]);
    est.push([total + 0.12, 0.03], [total + 0.26, -0.015], [total + 0.38, 0]);
    alas.push([total + 0.2, 0]);
    return {
      dur: total + 0.42, grupo: "cuerpo",
      suma: {
        y, estira: est, alaI: alas, alaD: alas, pataI: patas, pataD: patas,
        inclina: [[0, 0], [0.14, 5 * dir], [total, 5 * dir], [total + 0.3, 0]],
        giro: [[0, 0], [0.16, 0.3 * dir], [total, 0.3 * dir], [total + 0.35, 0]],
        cabeceo: [[0, 0], [0.16, -0.12], [total, -0.12], [total + 0.3, 0]],
      },
      eventos: [[0.02, "parpadeo"]],
    };
  },
  sorpresa: () => ({
    dur: 0.9, grupo: "cuerpo",
    suma: {
      estira: [[0, 0, "sal"], [0.08, 0.07], [0.3, -0.02], [0.5, 0]],
      ojos: [[0, 0, "sal"], [0.08, 0.15], [0.6, 0.06], [0.9, 0]],
      pupila: [[0, 0, "sal"], [0.08, -0.28], [0.9, 0]],
      cabezaY: [[0, 0, "sal"], [0.08, -4], [0.5, -1], [0.9, 0]],
      alaI: [[0, 0, "sal"], [0.1, 24], [0.5, 8], [0.9, 0]],
      alaD: [[0, 0, "sal"], [0.1, 24], [0.5, 8], [0.9, 0]],
      boca: [[0, 0, "sal"], [0.08, 0.4], [0.5, 0.12], [0.9, 0]],
    },
  }),
  asiente: () => ({
    dur: 0.85, grupo: "cabeza",
    suma: {
      cabeceo: [[0, 0], [0.14, 0.3], [0.3, -0.08], [0.46, 0.24], [0.62, -0.04], [0.82, 0]],
      cabezaY: [[0, 0], [0.14, 2], [0.3, -0.5], [0.46, 1.6], [0.62, 0], [0.82, 0]],
    },
  }),
  niega: () => ({
    dur: 0.9, grupo: "cabeza",
    suma: {
      giro: [[0, 0], [0.15, 0.4], [0.32, -0.4], [0.5, 0.3], [0.66, -0.15], [0.86, 0]],
      cabeza: [[0, 0], [0.15, 3], [0.32, -3], [0.5, 2], [0.66, -1], [0.86, 0]],
    },
  }),
  toque: () => ({
    dur: 0.85, grupo: "cuerpo",
    suma: {
      estira: [[0, 0, "sal"], [0.06, -0.08], [0.16, 0.07], [0.3, -0.03], [0.45, 0]],
      y: [[0, 0, "sube"], [0.12, -6, "cae"], [0.26, 0]],
      inclina: osc(0.05, 0.8, 0.17, 4, -4, 2.5),
      alaI: [[0, 0, "sal"], [0.08, 26], [0.3, 10], [0.6, 0]],
      alaD: [[0, 0, "sal"], [0.08, 26], [0.3, 10], [0.6, 0]],
      mejillas: [[0, 0], [0.1, 0.8], [0.6, 0.8], [0.85, 0]],
    },
    eventos: [[0, "ojos", "feliz"], [0.7, "ojos", "normal"]],
  }),
  bostezo: () => ({
    dur: 1.5, grupo: "cuerpo",
    fija: {
      parpado: [[0, 0, "ent"], [0.25, 1], [1.05, 1, "sal"], [1.25, 0], [1.5, 0]],
      inferior: [[0, 0], [0.25, 0.42], [1.05, 0.42], [1.25, 0], [1.5, 0]],
    },
    suma: {
      boca: [[0, 0, "sal"], [0.3, 1.1], [0.9, 1.18], [1.12, 0]],
      bocaAncho: [[0, 0], [0.3, -0.12], [0.9, -0.12], [1.12, 0]],
      cabeceo: [[0, 0, "sal"], [0.3, -0.38], [0.95, -0.36], [1.2, 0]],
      alaI: [[0, 0, "sal"], [0.35, 46], [0.95, 50], [1.25, 0]],
      alaD: [[0, 0, "sal"], [0.35, 46], [0.95, 50], [1.25, 0]],
      estira: [[0, 0, "sal"], [0.35, 0.08], [0.95, 0.09, "ent"], [1.1, -0.05], [1.25, 0.015], [1.4, 0]],
    },
  }),
  plumas: () => ({
    dur: 0.62, grupo: "cuerpo",
    suma: {
      inclina: osc(0, 0.62, 0.13, 3.5, -3.5, 3.5),
      cabeza: osc(0, 0.62, 0.13, -4.5, 4.5, 3.5),
      giro: osc(0, 0.62, 0.13, 0.16, -0.16, 3.5),
      estira: [[0, 0, "sal"], [0.05, 0.03], [0.6, 0]],
      alaI: [[0, 0, "sal"], [0.06, 16], [0.3, 6], [0.6, 0]],
      alaD: [[0, 0, "sal"], [0.06, 16], [0.3, 6], [0.6, 0]],
    },
    eventos: [[0.03, "parpadeo"]],
  }),
  guino: () => ({
    dur: 1.25, grupo: "cuerpo",
    fija: {
      parpadoD: [[0, 0, "ent"], [0.14, 1], [0.66, 1, "sal"], [0.82, 0], [1.25, 0]],
    },
    suma: {
      cabeza: [[0, 0], [0.18, 7], [0.78, 7], [1.12, 0]],
      inclina: [[0, 0], [0.18, 2.5], [0.78, 2.5], [1.12, 0]],
      mejillas: [[0, 0], [0.14, 0.9], [0.9, 0.9], [1.25, 0]],
      inferior: [[0, 0], [0.14, 0.25], [0.9, 0.25], [1.25, 0]],
      alaD: [[0, 0, "sal"], [0.16, 34], [0.4, 26], [0.62, 34], [0.98, 0]],
      y: [[0, 0, "sube"], [0.1, -4, "cae"], [0.24, 0]],
    },
  }),
  risa: () => ({
    dur: 1.35, grupo: "cuerpo",
    suma: {
      y: osc(0, 1.12, 0.17, -5, 0),
      estira: osc(0, 1.12, 0.17, 0.05, -0.03),
      inclina: osc(0, 1.25, 0.34, 3.5, -3.5),
      boca: osc(0.04, 1.12, 0.17, 0.55, 0.15),
      mejillas: [[0, 0], [0.1, 1], [1.05, 1], [1.35, 0]],
      alaI: [[0, 0, "sal"], [0.12, 20], [1.02, 14], [1.32, 0]],
      alaD: [[0, 0, "sal"], [0.12, 20], [1.02, 14], [1.32, 0]],
    },
    eventos: [[0, "ojos", "feliz"], [1.2, "ojos", "normal"]],
  }),
  baile: () => {
    const P = 0.42;
    const n = 4;
    const y = [[0, 0, "sube"]];
    const inclina = [[0, 0]];
    const cabeza = [[0, 0]];
    const alas = [[0, 0]];
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? -1 : 1;
      y.push([i * P + P / 2, -14, "cae"], [(i + 1) * P, 0, "sube"]);
      inclina.push([i * P + P / 2, 7 * s], [(i + 1) * P, 0]);
      cabeza.push([i * P + P / 2, -6 * s], [(i + 1) * P, 0]);
      alas.push([i * P + P / 2, 40], [(i + 1) * P, 10]);
    }
    const fin = n * P;
    y.push([fin + 0.15, 0]);
    alas.push([fin + 0.2, 0]);
    return {
      dur: fin + 0.3, grupo: "cuerpo",
      suma: { y, inclina, cabeza, alaI: alas, alaD: alas.map(([t, v]) => [t + 0.05, v]), cola: osc(0, fin, P, 9, -9) },
      eventos: [[0, "ojos", "feliz"], [fin + 0.1, "ojos", "normal"]],
    };
  },
};

const OCIO = {
  mirarLado: (r) => {
    const s = r() < 0.5 ? -1 : 1;
    const quieto = 0.9 + r() * 1.1;
    return { dur: quieto + 0.6, blanda: { cabeza: [[0, 0], [0.4, 3 * s], [quieto + 0.1, 3 * s], [quieto + 0.6, 0]] }, eventos: [[0, "mirar", [0.85 * s, (r() - 0.6) * 0.5, quieto]]] };
  },
  ladear: (r) => {
    const s = r() < 0.5 ? -1 : 1;
    const q = 1 + r();
    const p = (v) => [[0, 0], [0.35, v], [0.35 + q, v], [0.8 + q, 0]];
    return { dur: q + 0.8, blanda: { cabeza: p(12 * s), giro: p(0.08 * s), ojos: p(0.03), orejas: p(0.4) } };
  },
  parpadeoLento: () => ({ dur: 1.1, blanda: { cabeceo: [[0, 0], [0.3, 0.1], [0.75, 0.1], [1.1, 0]] }, eventos: [[0.05, "parpadeo", "lento"]] }),
  mirarArriba: (r) => ({ dur: 1.6, eventos: [[0, "mirar", [(r() - 0.5) * 0.6, -0.8, 1.2]]] }),
  hmm: (r) => ({ dur: 1.6, blanda: { cabeza: [[0, 0], [0.45, -4], [1.1, -4], [1.6, 0]], cabeceo: [[0, 0], [0.45, -0.06], [1.1, -0.06], [1.6, 0]] }, eventos: [[0.1, "mirar", [(r() - 0.5) * 0.5, -0.1 - r() * 0.3, 1.1]]] }),
  pasito: (r) => {
    const s = r() < 0.5 ? -1 : 1;
    const q = 1.2 + r() * 1.5;
    const p = (v) => [[0, 0], [0.45, v], [0.45 + q, v], [0.9 + q, 0]];
    const primero = s > 0 ? "pataD" : "pataI";
    const segundo = s > 0 ? "pataI" : "pataD";
    return {
      dur: q + 0.9,
      blanda: { x: p(3 * s), inclina: p(-2 * s) },
      suma: { [primero]: [[0, 0], [0.1, 4], [0.26, 0]], [segundo]: [[0, 0], [0.45 + q, 0], [0.55 + q, 4], [0.7 + q, 0]] },
    };
  },
  cola: () => ({ dur: 1, suma: { cola: osc(0, 0.95, 0.28, 10, -10, 1.5) } }),
  estirar: () => {
    const p = (v) => [[0, 0], [0.5, v], [1.1, v * 1.06], [1.7, 0]];
    return { dur: 1.7, blanda: { alaI: p(38), alaD: p(38), estira: p(0.03), cabeceo: p(-0.12) } };
  },
  saltito: () => ({
    dur: 0.6,
    suma: {
      y: [[0, 0, "sal"], [0.08, 2, "sube"], [0.24, -14, "cae"], [0.4, 0, "sal"], [0.46, 1], [0.56, 0]],
      estira: [[0, 0, "sal"], [0.08, -0.06], [0.16, 0.06], [0.36, 0.02, "sal"], [0.42, -0.07], [0.56, 0]],
    },
  }),
  plumas: () => ACCIONES.plumas(),
};

function escucharActividad() {
  if (oyendo || typeof window === "undefined") return;
  oyendo = true;
  const marcar = () => (actividad.t = performance.now());
  for (const ev of ["pointermove", "pointerdown", "keydown"]) window.addEventListener(ev, marcar, { passive: true });
}

function arrancar() {
  escucharActividad();
  if (raf || manual) return;
  previo = performance.now();
  const cuadro = (ahora) => {
    const dt = Math.min(0.1, Math.max(0, (ahora - previo) / 1000));
    previo = ahora;
    if (!vivos.size) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(cuadro);
    if (document.hidden) return;
    vivos.forEach((t) => t.avanzar(dt));
  };
  raf = requestAnimationFrame(cuadro);
}

export function relojManual() {
  manual = true;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

export function avanzar(ms) {
  let resta = ms / 1000;
  while (resta > 1e-9) {
    const d = Math.min(1 / 60, resta);
    vivos.forEach((t) => t.avanzar(d));
    resta -= d;
  }
}

class Titere {
  constructor(nodo, op = {}) {
    this.nodo = nodo;
    this.op = op;
    this.r = generador(op.semilla != null ? op.semilla : Math.floor(Math.random() * 4294967295));
    this.huesos = {};
    nodo.querySelectorAll("[data-h]").forEach((n) => {
      const nombre = n.getAttribute("data-h");
      if (!(nombre in PADRE)) return;
      if (!this.huesos[nombre]) this.huesos[nombre] = { nodos: [], p: n.getAttribute("data-p").split(/[ ,]+/).map(Number), ultimo: "" };
      this.huesos[nombre].nodos.push(n);
    });
    const q = (s) => nodo.querySelector(s);
    this.dom = {
      ancla: q(".y-salto"), ojos: q(".y-ojos"), feliz: q(".y-ojos-feliz"), sueno: q(".y-ojos-sueno"),
      bocaIn: q(".y-boca-in"), lengua: q(".y-lengua"), sombra: q(".y-sombra"),
      mejillas: [...nodo.querySelectorAll('[data-h="mejillas"] circle')],
      lados: ["i", "d"].map((l) => ({
        c: OJOS[l], ps: q(`[data-h="parpado-${l}"] .y-ps`), pse: q(`[data-h="parpado-${l}"] .y-pse`),
        pi: q(`[data-h="inferior-${l}"] .y-pi`), pie: q(`[data-h="inferior-${l}"] .y-pie`), ultimo: "",
      })),
      ultimaBoca: "", ultimoModo: "", ultimaMejilla: "", ultimaSombra: "",
      alas: ["i", "d"].map((l, k) => ({
        l, f: q(`.y-ala-${l} .y-ala-f`), p: q(`.y-ala-${l} .y-ala-p`), b: q(`.y-ala-${l} .y-ala-b`),
        s: q(`.y-borde .y-ala-${l} .y-ala-s`), g: nodo.querySelectorAll("linearGradient.y-ala-g")[k], ultimo: "",
      })),
      chullo: { f: q(".y-chullo-f"), b: q(".y-chullo-b"), s: q(".y-chullo-s"), l: q(".y-chullo-l"), ultimo: "0" },
    };
    this.dobla = 0;
    this.estadoNombre = POSES[op.estado] ? op.estado : "reposo";
    const pose = POSES[this.estadoNombre];
    this.res = {};
    this.v = {};
    for (const [c, [base, f, z]] of Object.entries(CANALES)) {
      this.res[c] = new Resorte(f, z, c in pose ? pose[c] : base);
      this.v[c] = this.res[c].y;
    }
    this.loc = {};
    ORDEN.forEach((n) => (this.loc[n] = [0, 0, 0, 1, 1]));
    this.mundo = {};
    this.fis = {};
    this.ext = [0, 0];
    this.t = 0;
    this.acum = 0;
    this.clips = [];
    this.parp = { t: -1, c: 0.07, p: 0.035, a: 0.12, doble: false, prox: 0.8 + this.r() * 2.5 };
    this.forzado = 0;
    this.mir = { x: 0, y: 0, ax: 0, ay: 0, bx: 0, by: 0, t0: -1, dur: 0.05, prox: 0.4 + this.r(), fuera: false, sx: 0, sy: 0, forzar: null };
    this.atencion = null;
    this.resp = { fase: this.r(), T: 3.4, v: 0 };
    this.ocio = { cabeza: 2.5 + this.r() * 3, cuerpo: 3.5 + this.r() * 4, ultimo: "" };
    this.ala = { i: { a: 0, b: 0, abre: 0, phi: new Resorte(4.2, 0.38, 0) }, d: { a: 0, b: 0, abre: 0, phi: new Resorte(4.2, 0.38, 0) } };
    this.ojosModo = "normal";
    this.cambio = null;
    this.pop = new Resorte(5, 0.35, 1);
    this.habla = null;
    this.hablaPeso = 0;
    this.golpes = 0;
    this.visible = true;
    this.suave = false;
    this.suaveT = -1;
    this.centroT = -1;
    this.centro = null;
    this.fuera = 0;
    this.ultimaVoz = performance.now();
    this.bostezoT = performance.now();
    ["feliz", "celebra", "duerme", "piensa", "anima", "saluda", "despierta", "mira-der", "habla"].forEach((c) => nodo.classList.remove(c));
    nodo.classList.add("titere");
    nodo.__titere = this;
    try {
      this.io = new IntersectionObserver((e) => (this.visible = e[e.length - 1].isIntersecting));
      this.io.observe(nodo);
    } catch (e) {
      this.io = null;
    }
    this.alasPaso(0);
    this.rig();
    this.fisica(0, true);
    this.pintar();
    vivos.add(this);
    arrancar();
  }

  destruir() {
    vivos.delete(this);
    if (this.io) this.io.disconnect();
    this.clips.forEach((k) => k.resolver());
    this.clips = [];
    if (this.nodo.__titere === this) this.nodo.__titere = null;
  }

  estado(nombre) {
    if (!POSES[nombre] || nombre === this.estadoNombre) return;
    this.estadoNombre = nombre;
    this.clips.forEach((k) => {
      if (k.cat === "ocio" && k.sale == null) k.sale = 0.15;
    });
    const t = this.t;
    this.ocio.cabeza = Math.max(this.ocio.cabeza, t + 1.2 + this.r() * 1.5);
    this.ocio.cuerpo = Math.max(this.ocio.cuerpo, t + 1.8 + this.r() * 2);
    this.mir.prox = t + 0.15;
    this.mir.forzar = null;
  }

  accion(nombre, op) {
    const f = ACCIONES[nombre];
    if (!f) return Promise.resolve();
    this.bostezoT = performance.now();
    return this.iniciar(f(this.r, op), "accion");
  }

  expresar(texto) {
    const partes = (texto || "").split(/\s+/).filter(Boolean);
    if (!partes.length) partes.push("reposo");
    let p = Promise.resolve();
    partes.forEach((x) => {
      if (x === "mira-der") this.estado("mira");
      else if (POSES[x]) this.estado(x);
      else if (ACCIONES[x]) {
        if (x === "celebra") this.estado("feliz");
        p = this.accion(x);
      }
    });
    return p;
  }

  iniciar(def, cat) {
    if (cat === "accion") {
      this.clips.forEach((k) => {
        if (k.sale == null && (k.cat === "ocio" || (def.grupo && k.def.grupo === def.grupo))) k.sale = 0.15;
      });
    }
    if (def.eventos) def.eventos.sort((a, b) => a[0] - b[0]);
    return new Promise((resolver) => this.clips.push({ def, cat, t: 0, hechos: 0, sale: null, resolver }));
  }

  mirarA(objetivo, segundos = 1.2) {
    if (!objetivo) {
      this.atencion = null;
      return;
    }
    this.atencion = objetivo.getBoundingClientRect ? { el: objetivo, hasta: this.t + segundos } : { x: objetivo.x, y: objetivo.y, hasta: this.t + segundos };
  }

  desplazar(dx, dy) {
    this.ext[0] += dx;
    this.ext[1] += dy;
  }

  voz(ev) {
    if (ev.tipo === "inicio") this.hablar(ev.texto);
    else if (ev.tipo === "palabra") this.palabra(ev.i);
    else if (ev.tipo === "fin") this.callar();
  }

  hablar(texto) {
    const p = labios.pista(texto || "");
    this.habla = { p, t0: this.t, ancla: null, vel: 1, ig: 0, ifr: 0, limites: false, palabra: null, espera: 0 };
    this.ultimaVoz = performance.now();
    if (this.estadoNombre === "duerme") return;
    this.mir.prox = Math.min(this.mir.prox, this.t + 0.1);
    this.mir.fuera = true;
  }

  palabra(i) {
    const h = this.habla;
    if (!h) return;
    const w = labios.palabraEn(h.p, i);
    if (!w || w === h.palabra) return;
    if (h.palabra && h.ancla) {
      const real = (this.t - h.ancla[0]) * 1000;
      const k = h.p.palabras.indexOf(h.palabra);
      const seguida = !h.p.frases.some((f) => f.palabra === k) && h.p.palabras[k + 1] === w;
      const est = h.palabra.fin - h.palabra.t;
      if (seguida && real > 50 && est > 40) h.vel = Math.max(0.55, Math.min(1.8, h.vel * 0.6 + (est / real) * 0.4));
    }
    h.limites = true;
    h.palabra = w;
    h.espera = 0;
    h.ancla = [this.t, w.t];
  }

  callar() {
    if (!this.habla) return;
    this.habla = null;
    this.ultimaVoz = performance.now();
    this.iniciar({ dur: 0.5, suma: { cabeceo: [[0, 0], [0.16, 0.06], [0.5, 0]] } }, "voz");
  }

  avanzar(dt) {
    if (!this.nodo.isConnected) {
      this.fuera += dt;
      if (this.fuera > 1) this.destruir();
      return;
    }
    this.fuera = 0;
    if (!this.visible) return;
    this.acum += Math.min(dt, 0.1);
    let n = 0;
    while (this.acum >= H && n < 12) {
      this.paso(H);
      this.acum -= H;
      n++;
    }
    if (n) this.pintar();
  }

  evento(tipo, arg) {
    if (tipo === "estado") this.estado(arg);
    else if (tipo === "ojos") this.ponerOjos(arg);
    else if (tipo === "parpadeo") this.parpadear(arg === "lento");
    else if (tipo === "mirar") {
      this.mir.forzar = { x: arg[0], y: arg[1], hasta: this.t + arg[2] };
      this.mir.prox = this.t;
    }
  }

  ponerOjos(modo) {
    if (modo === this.ojosModo && !this.cambio) return;
    this.cambio = { modo, t: 0, hecho: false };
  }

  parpadear(lento) {
    const p = this.parp;
    if (p.t >= 0 && !lento) return;
    p.t = 0;
    if (lento) Object.assign(p, { c: 0.22, p: 0.16, a: 0.3, doble: false });
    else Object.assign(p, { c: 0.065 + this.r() * 0.02, p: 0.03 + this.r() * 0.02, a: 0.11 + this.r() * 0.04, doble: this.r() < 0.12 });
  }

  cierre() {
    const p = this.parp;
    if (p.t < 0) return 0;
    if (p.t < p.c) return (p.t / p.c) ** 2;
    if (p.t < p.c + p.p) return 1;
    const u = Math.min(1, (p.t - p.c - p.p) / p.a);
    return (1 - u) * (1 - u);
  }

  atender() {
    let p = null;
    if (this.atencion && this.t < this.atencion.hasta) {
      if (this.atencion.el) {
        if (!this.atencion.el.isConnected) return null;
        const r = this.atencion.el.getBoundingClientRect();
        p = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      } else p = this.atencion;
    }
    if (!p) return null;
    if (this.t - this.centroT > 0.25 || !this.centro) {
      this.centroT = this.t;
      const M = this.dom.ancla && this.dom.ancla.getScreenCTM ? this.dom.ancla.getScreenCTM() : null;
      this.centro = M ? { x: M.a * 120 + M.c * 120 + M.e, y: M.b * 120 + M.d * 120 + M.f, tam: 240 * Math.hypot(M.a, M.b) } : null;
    }
    const c = this.centro;
    if (!c || !c.tam) return null;
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const d = Math.hypot(dx, dy) || 1;
    const m = Math.min(1, d / (c.tam * 0.8));
    return [(dx / d) * m, (dy / d) * m * 0.85];
  }

  sacada(x, y) {
    const m = this.mir;
    const A = Math.hypot(x - m.x, y - m.y) * 22;
    Object.assign(m, { ax: m.x, ay: m.y, bx: x, by: y, t0: this.t, dur: (25 + 2.4 * A) / 1000 });
    if (A > 14 && this.r() < 0.35) this.parpadear();
  }

  mirar(h, cond) {
    const m = this.mir;
    const t = this.t;
    const quieto = m.t0 < 0 || t > m.t0 + m.dur;
    if (cond.mirada === "nada") {
      m.x *= 0.9;
      m.y *= 0.9;
    } else {
      const a = this.atender();
      if (a) {
        const rx = a[0] - this.v.miradaX;
        const ry = a[1] - this.v.miradaY;
        if (quieto) {
          if (Math.hypot(rx - m.x, ry - m.y) > 0.35) this.sacada(rx, ry);
          else {
            const k = 1 - Math.exp(-h / 0.06);
            m.x += (rx - m.x) * k;
            m.y += (ry - m.y) * k;
          }
        }
        m.prox = t + 0.5 + this.r() * 0.6;
        m.fuera = true;
      } else if (quieto && t >= m.prox) {
        let x;
        let y;
        let espera;
        if (m.forzar && t < m.forzar.hasta) {
          x = m.forzar.x;
          y = m.forzar.y;
          espera = m.forzar.hasta - t;
          m.forzar = null;
          m.fuera = true;
        } else if (cond.mirada === "casa") {
          x = (this.r() - 0.5) * 0.24;
          y = (this.r() - 0.5) * 0.24;
          espera = 0.8 + this.r() * 1.4;
        } else if (m.fuera) {
          x = (this.r() - 0.5) * 0.06;
          y = (this.r() - 0.5) * 0.06;
          espera = Math.min(7, 0.9 - (this.habla ? 2.4 : 3.2) * Math.log(1 - this.r() * 0.999));
          m.fuera = false;
        } else {
          const A = Math.min(26, -6.9 * Math.log(1 - this.r() * 0.97)) + 3;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
          const d = dirs[Math.floor(this.r() * dirs.length)];
          x = (d[0] * A) / 22;
          y = ((d[1] * A) / 22) * 0.8;
          espera = Math.min(2.2, 0.3 - (this.habla ? 0.5 : 0.6) * Math.log(1 - this.r() * 0.999));
          m.fuera = true;
        }
        this.sacada(x, y);
        m.prox = t + m.dur + espera;
      }
    }
    if (m.t0 >= 0 && t <= m.t0 + m.dur + h) {
      const u = Math.min(1, (t - m.t0) / m.dur);
      const e = u * u * (3 - 2 * u);
      m.x = m.ax + (m.bx - m.ax) * e;
      m.y = m.ay + (m.by - m.ay) * e;
    }
    const k = 1 - Math.exp(-h / 0.3);
    m.sx += (this.v.miradaX + m.x - m.sx) * k;
    m.sy += (this.v.miradaY + m.y - m.sy) * k;
  }

  paso(h) {
    this.t += h;
    const t = this.t;
    if (t - this.suaveT > 0.5) {
      this.suaveT = t;
      this.suave = document.documentElement.classList.contains("suave");
    }
    const pose = POSES[this.estadoNombre];
    const cond = CONDUCTA[this.estadoNombre] || CONDUCTA.reposo;
    const blanda = {};
    const suma = {};
    const fija = {};
    const peso = {};
    const escala = (c) => (this.suave ? (c === "y" ? 0.1 : GRANDES.has(c) ? 0.3 : 1) : 1);
    let ocupado = false;
    for (const k of this.clips) {
      k.t += h;
      const ev = k.def.eventos;
      while (ev && k.hechos < ev.length && ev[k.hechos][0] <= k.t) {
        const [, tipo, arg] = ev[k.hechos++];
        if (k.sale == null) this.evento(tipo, arg);
      }
      let w = 1;
      if (k.sale != null) {
        k.sale -= h;
        w = Math.max(0, k.sale / 0.15);
      }
      const tt = Math.min(k.t, k.def.dur);
      for (const c in k.def.suma || {}) suma[c] = (suma[c] || 0) + evaluar(k.def.suma[c], tt) * w * escala(c);
      for (const c in k.def.blanda || {}) blanda[c] = (blanda[c] || 0) + evaluar(k.def.blanda[c], tt) * w * escala(c);
      for (const c in k.def.fija || {}) {
        fija[c] = evaluar(k.def.fija[c], tt);
        peso[c] = w * Math.min(1, Math.max(0, (k.def.dur - tt) / 0.15));
      }
      if (k.cat === "accion" && k.sale == null) ocupado = true;
    }
    this.clips = this.clips.filter((k) => {
      const fin = k.t >= k.def.dur || (k.sale != null && k.sale <= 0);
      if (fin) k.resolver();
      return !fin;
    });
    if (this.cambio) {
      const c = this.cambio;
      c.t += h;
      if (c.modo === "feliz") {
        this.forzado = Math.min(1, c.t / 0.06) ** 2;
        if (c.t >= 0.06) {
          this.ojosModo = "feliz";
          this.pop.fijar(0.55);
          this.forzado = 0;
          this.cambio = null;
          this.parp.prox = t + 1.4 + this.r() * 2;
        }
      } else {
        if (!c.hecho) {
          this.ojosModo = "normal";
          c.hecho = true;
        }
        const u = Math.min(1, c.t / 0.14);
        this.forzado = (1 - u) * (1 - u);
        if (u >= 1) {
          this.forzado = 0;
          this.cambio = null;
          this.parp.prox = t + 1.4 + this.r() * 2;
        }
      }
    }
    this.pop.paso(h, 1);
    const p = this.parp;
    if (p.t < 0 && t >= p.prox && cond.parpadeo !== false && this.ojosModo === "normal" && !this.cambio) this.parpadear();
    if (p.t >= 0) {
      p.t += h;
      if (p.t > p.c + p.p + p.a) {
        p.t = -1;
        if (p.doble) {
          p.doble = false;
          p.prox = t + 0.06;
        } else p.prox = t + Math.min(9, 1.2 - (this.habla ? 1.5 : 2.4) * Math.log(1 - this.r() * 0.999));
      }
    }
    this.mirar(h, cond);
    let jv = null;
    let wv = 1;
    const hv = this.habla;
    if (hv) {
      if (!hv.ancla && t - hv.t0 > 0.35) hv.ancla = [t, 0];
      let tau = hv.ancla ? hv.ancla[1] + (t - hv.ancla[0]) * 1000 * hv.vel : -1;
      let cierra = 1;
      if (hv.limites && hv.palabra && tau > hv.palabra.fin) {
        hv.espera += h;
        if (hv.espera < 1.4) {
          tau = hv.palabra.fin;
          cierra = Math.max(0, 1 - hv.espera / 0.09);
        } else {
          hv.limites = false;
          hv.ancla = [t, hv.palabra.fin];
        }
      }
      if (tau < 0) jv = 0;
      else if (tau + 45 < hv.p.dur) {
        [jv, wv] = labios.boca(hv.p, Math.min(tau + 45, hv.limites && hv.palabra ? hv.palabra.fin + 20 : Infinity));
        jv *= cierra;
      } else if (hv.limites) jv = 0;
      else {
        jv = 0.14 + 0.16 * Math.abs(Math.sin(t * 17));
        wv = 1;
      }
      const g = hv.p.golpes;
      while (hv.ig < g.length && g[hv.ig].t <= tau) this.golpe(g[hv.ig++].fuerza);
      const fr = hv.p.frases;
      while (hv.ifr < fr.length) {
        const f = fr[hv.ifr];
        const inicio = f.signo === "?" && hv.p.palabras[f.palabra] ? hv.p.palabras[f.palabra].t : f.t;
        if (inicio > tau) break;
        hv.ifr++;
        this.frase(f.signo, Math.max(0.6, (hv.p.dur - tau) / 1000 / hv.vel));
      }
    }
    this.hablaPeso += ((hv ? 1 : 0) - this.hablaPeso) * (1 - Math.exp(-h / 0.25));
    const m = this.mir;
    blanda.giro = (blanda.giro || 0) + 0.42 * m.sx;
    blanda.cabeza = (blanda.cabeza || 0) + 2.5 * m.sx + 1.3 * Math.sin(t * 2.7 + 1) * this.hablaPeso;
    blanda.cabeceo = (blanda.cabeceo || 0) + 0.28 * m.sy;
    blanda.tronco = (blanda.tronco || 0) + 0.9 * Math.sin(t * 3.46) * this.hablaPeso;
    if (this.estadoNombre === "duerme") {
      const fase = 2 * Math.PI * this.resp.fase;
      blanda.cabeceo += 0.05 * Math.sin(fase - 0.6);
      blanda.boca = (blanda.boca || 0) + 0.07 * Math.max(0, -Math.sin(fase - 0.3));
    }
    for (const c in this.res) {
      let x = (c in pose ? pose[c] : CANALES[c][0]) + (blanda[c] || 0);
      if (jv != null && c === "boca") x += jv * 0.78;
      if (jv != null && c === "bocaAncho") x *= wv;
      let val = this.res[c].paso(h, x) + (suma[c] || 0);
      if (c in fija) val += (fija[c] - val) * peso[c];
      this.v[c] = val;
    }
    const rp = this.resp;
    rp.fase += h / rp.T;
    if (rp.fase >= 1) {
      rp.fase -= 1;
      rp.T = this.estadoNombre === "duerme" ? 4.4 + this.r() * 0.6 : 3.1 + this.r() * 0.7;
    }
    rp.v = 0.011 * (cond.respira || 1) * Math.sin(2 * Math.PI * rp.fase);
    if (!ocupado && !hv && !this.cambio) {
      for (const lugar of ["cabeza", "cuerpo"]) {
        if (t < this.ocio[lugar]) continue;
        const lista = (cond[lugar] || []).filter((n) => n !== this.ocio.ultimo);
        let dur = 0;
        if (lista.length) {
          const nombre = lista[Math.floor(this.r() * lista.length)];
          const def = OCIO[nombre](this.r);
          dur = def.dur;
          this.ocio.ultimo = nombre;
          this.iniciar(def, "ocio");
        }
        this.ocio[lugar] = t + dur + 3.5 + this.r() * 5;
      }
      if (this.op.somnoliento && ["reposo", "mira", "feliz"].includes(this.estadoNombre)) {
        const ahora = performance.now();
        if (ahora - Math.max(actividad.t, this.ultimaVoz, this.bostezoT) > 45000) {
          this.bostezoT = ahora;
          this.accion("bostezo");
        }
      }
    } else {
      this.ocio.cabeza = Math.max(this.ocio.cabeza, t + 1.2);
      this.ocio.cuerpo = Math.max(this.ocio.cuerpo, t + 1.6);
    }
    this.alasPaso(h);
    this.rig();
    this.fisica(h, false);
  }

  alasPaso(h) {
    const v = this.v;
    const R = this.resp.v;
    for (const l of ["i", "d"]) {
      const w = this.ala[l];
      const a = (l === "i" ? v.alaI : v.alaD) + R * 60;
      const meta = a + (l === "i" ? v.alaIc : v.alaDc);
      let phi = meta;
      if (h > 0) phi = w.phi.paso(h, meta);
      else w.phi.fijar(meta);
      w.a = a;
      w.b = Math.max(-60, Math.min(60, phi - a));
      const k = Math.min(1, Math.max(0, (a - 8) / 60));
      w.abre = Math.min(1, k * k * (3 - 2 * k) + Math.min(0.35, Math.abs(w.phi.yd) / 900));
      w.ancho = l === "i" ? v.alaIa : v.alaDa;
      w.largo = l === "i" ? v.alaIl : v.alaDl;
    }
  }

  golpe(fuerza) {
    const s = this.golpes++ % 2 ? 1 : -1;
    const f = fuerza * (this.estadoNombre === "duerme" ? 0 : 1);
    this.iniciar({
      dur: 0.42,
      suma: {
        cabeceo: [[0, 0, "sal"], [0.1, 0.09 * f], [0.42, 0]],
        cabezaY: [[0, 0, "sal"], [0.1, 1 * f], [0.42, 0]],
        cabeza: [[0, 0], [0.13, 1.6 * f * s], [0.42, 0]],
      },
    }, "voz");
  }

  frase(signo, resto) {
    if (signo === "?") {
      const d = Math.min(3, resto + 0.6);
      const p = (v) => [[0, 0], [0.35, v], [Math.max(0.36, d - 0.4), v], [d, 0]];
      this.iniciar({ dur: d, blanda: { cabeza: p(7), giro: p(0.08), ojos: p(0.04) } }, "voz");
    } else if (signo === "!") {
      this.iniciar({ dur: 0.45, suma: { alaI: [[0, 0, "sal"], [0.12, 12], [0.45, 0]], alaD: [[0, 0, "sal"], [0.12, 12], [0.45, 0]], estira: [[0, 0, "sal"], [0.1, 0.025], [0.35, 0]] } }, "voz");
    } else if (signo === "." || signo === "…") {
      if (this.r() < 0.55) this.parpadear();
      this.iniciar({ dur: 0.45, suma: { cabeceo: [[0, 0], [0.15, 0.07], [0.45, 0]] } }, "voz");
      if (this.r() < 0.3) {
        this.mir.forzar = { x: (this.r() - 0.5) * 1.2, y: -0.3 - this.r() * 0.4, hasta: this.t + 0.45 };
        this.mir.prox = this.t;
      }
    }
  }

  rig() {
    const v = this.v;
    const L = this.loc;
    const R = this.resp.v;
    const pon = (n, tx, ty, rot, sx, sy) => {
      const l = L[n];
      l[0] = tx;
      l[1] = ty;
      l[2] = rot;
      l[3] = sx;
      l[4] = sy;
    };
    const e = v.estira;
    pon("raiz", v.x, v.y, v.inclina, 1 - 0.75 * e, 1 + e);
    const k = 1 - Math.min(0.55, Math.max(0, -v.y) / 110);
    pon("sombra", v.x, 0, 0, k * (1 - 0.75 * e), k);
    this.sombra = 0.13 * (0.35 + 0.65 * k);
    pon("cuerpo", 0, 0, v.tronco, 1 + R * 0.4, 1 + R);
    pon("cabeza", v.cabezaX, v.cabezaY, v.cabeza, 1, 1);
    const g = v.giro;
    const c = v.cabeceo;
    pon("cara", 6 * g, 5 * c, 0, 1 - 0.05 * Math.abs(g), 1 - 0.04 * Math.abs(c));
    const j = Math.max(0, v.boca);
    pon("pico", 3 * g, 2 * c - 1.3 * j, 0, 1, 1);
    pon("mandibula", 3 * g, 2 * c + 22 * j, 0, v.bocaAncho, 1);
    const fi = 1 - 0.1 * Math.max(0, -g) + 0.03 * Math.max(0, g);
    const fd = 1 - 0.1 * Math.max(0, g) + 0.03 * Math.max(0, -g);
    pon("ojo-i", 0, 0, 0, v.ojos * fi, v.ojos);
    pon("ojo-d", 0, 0, 0, v.ojos * fd, v.ojos);
    const m = this.mir;
    let gx = v.miradaX + m.x - 0.35 * m.sx;
    let gy = v.miradaY + m.y - 0.35 * m.sy;
    const largo = Math.hypot(gx, gy);
    if (largo > 1) {
      gx /= largo;
      gy /= largo;
    }
    this.gy = gy;
    const ix = gx * 9;
    const iy = gy * 8;
    for (const l of ["i", "d"]) {
      pon("iris-" + l, ix, iy, 0, 1, 1);
      pon("pupila-" + l, 0, 0, 0, v.pupila, v.pupila);
      pon("brillo-" + l, ix * 0.35, iy * 0.35, 0, 1, 1);
    }
    pon("parpado-i", 0, 0, -12 * v.ceja, 1, 1);
    pon("parpado-d", 0, 0, 12 * v.ceja + 14 * v.cejaD, 1, 1);
    pon("inferior-i", 0, 0, 5 * v.ceja, 1, 1);
    pon("inferior-d", 0, 0, -5 * v.ceja, 1, 1);
    pon("oreja-i", 2.5 * g, 1.5 * c, 10 * v.orejas, 1, 1);
    pon("oreja-d", 2.5 * g, 1.5 * c, -10 * v.orejas, 1, 1);
    pon("corona", 4 * g, 2 * c, 0, 1, 1);
    pon("gorro", 3 * g, 2 * c, 0, 1, 1);
    for (const n of ["solapa-i", "solapa-d", "cuerda-i", "cuerda-d", "punta", "borla"]) pon(n, 0, 0, 0, 1, 1);
    pon("bufanda-punta", 0, 0, 0, 1, 1);
    pon("mono", 0, 0, 0, 1, 1);
    pon("capa-i", 0, 0, 0, 1, 1);
    pon("capa-d", 0, 0, 0, 1, 1);
    pon("sombrero", 4 * g, 2 * c, 0, 1, 1);
    pon("borla-b", 0, 0, 0, 1, 1);
    pon("cola", 0, 0, v.cola, 1, 1);
    pon("pata-i", 0, -v.pataI, 0, 1, 1);
    pon("pata-d", 0, -v.pataD, 0, 1, 1);
    const s = this.pop.y;
    pon("ojos-feliz", 0, 0, 0, s, s);
    const W = this.mundo;
    const H2 = (n) => (this.huesos[n] ? this.huesos[n].p : [0, 0]);
    W.raiz = matriz(...H2("raiz"), L.raiz);
    W.cuerpo = por(W.raiz, matriz(...H2("cuerpo"), L.cuerpo));
    W.cabeza = por(W.cuerpo, matriz(...H2("cabeza"), L.cabeza));
    W.gorro = por(W.cabeza, matriz(...H2("gorro"), L.gorro));
  }

  fisica(h, reiniciar) {
    for (const nombre in FISICA) {
      const hu = this.huesos[nombre];
      if (!hu) continue;
      const F = FISICA[nombre];
      const L = this.loc[nombre];
      const Wp = this.mundo[PADRE[nombre]];
      if (!Wp) continue;
      const x0 = hu.p[0] + L[0];
      const y0 = hu.p[1] + L[1];
      const px = Wp[0] * x0 + Wp[2] * y0 + Wp[4] + this.ext[0];
      const py = Wp[1] * x0 + Wp[3] * y0 + Wp[5] + this.ext[1];
      const ang = Math.atan2(Wp[1], Wp[0]) + L[2] * RAD;
      const co = Math.cos(ang);
      const si = Math.sin(ang);
      const rx = F.d[0] * co - F.d[1] * si;
      const ry = F.d[0] * si + F.d[1] * co;
      const largo = Math.hypot(F.d[0], F.d[1]);
      let s = this.fis[nombre];
      if (!s || reiniciar || Math.hypot(s.x - px - rx, s.y - py - ry) > 150) {
        s = this.fis[nombre] = { x: px + rx, y: py + ry, px: px + rx, py: py + ry, rel: 0 };
      }
      if (h > 0) {
        const vx = (s.x - s.px) * (1 - F.c);
        const vy = (s.y - s.py) * (1 - F.c);
        s.px = s.x;
        s.py = s.y;
        let x = s.x + vx;
        let y = s.y + vy + F.g * h * h;
        x += (px + rx - x) * F.k;
        y += (py + ry - y) * F.k;
        let rel = Math.atan2(y - py, x - px) - Math.atan2(ry, rx);
        rel = ((((rel + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
        const lim = F.lim * RAD * (this.suave ? 0.5 : 1);
        const paso = 4.5 * RAD;
        rel = Math.max(-lim, Math.min(lim, Math.max(s.rel - paso, Math.min(s.rel + paso, rel))));
        const a2 = Math.atan2(ry, rx) + rel;
        s.x = px + Math.cos(a2) * largo;
        s.y = py + Math.sin(a2) * largo;
        s.rel = rel;
      }
      L[2] += s.rel / RAD;
      this.mundo[nombre] = por(Wp, matriz(hu.p[0], hu.p[1], L));
      if (nombre === "punta") this.doblarPunta(L[2], h);
    }
  }

  doblarPunta(rel, h) {
    const meta = 24 * Math.tanh(rel / 12);
    this.dobla = h > 0 ? this.dobla + (meta - this.dobla) * (1 - Math.exp(-h / 0.03)) : meta;
    const hu = this.huesos.borla;
    if (!hu) return;
    const a = anclaChullo(this.dobla);
    const L = this.loc.borla;
    L[0] = a.x - hu.p[0];
    L[1] = a.y - hu.p[1];
    L[2] = a.giro;
  }

  pintar() {
    for (const n of ORDEN) {
      const hu = this.huesos[n];
      if (!hu) continue;
      const s = texto(matriz(hu.p[0], hu.p[1], this.loc[n]));
      if (s === hu.ultimo) continue;
      hu.ultimo = s;
      for (const nodo of hu.nodos) nodo.setAttribute("transform", s);
    }
    const v = this.v;
    const d = this.dom;
    const parpadeo = Math.max(this.cierre(), this.forzado);
    const baja = Math.max(0, this.gy || 0);
    const sube = Math.max(0, -(this.gy || 0));
    for (const lado of d.lados) {
      if (!lado.ps) continue;
      const extra = lado === d.lados[0] ? v.parpadoI : v.parpadoD;
      const base = Math.min(1, Math.max(0, v.parpado + extra + 0.22 * baja));
      const sup = base + (1 - base) * parpadeo;
      const inf = Math.min(1, Math.max(0, v.inferior + 0.12 * parpadeo + 0.1 * sube));
      const clave = sup.toFixed(3) + "|" + inf.toFixed(3);
      if (clave === lado.ultimo) continue;
      lado.ultimo = clave;
      const [ps, pe] = parpadoSup(lado.c[0], lado.c[1], sup);
      const [pi, pie] = parpadoInf(lado.c[0], lado.c[1], inf);
      lado.ps.setAttribute("d", ps);
      lado.pse.setAttribute("d", pe);
      lado.pi.setAttribute("d", pi);
      lado.pie.setAttribute("d", pie);
    }
    const j = Math.max(0, v.boca);
    const w = Math.max(0.5, v.bocaAncho);
    const cb = j.toFixed(3) + "|" + w.toFixed(3);
    if (cb !== d.ultimaBoca && d.bocaIn) {
      d.ultimaBoca = cb;
      d.bocaIn.setAttribute("d", bocaInterior(j, w));
      d.lengua.setAttribute("cy", (150 + 22 * j).toFixed(2));
      d.lengua.setAttribute("rx", (6 * w).toFixed(2));
      d.lengua.setAttribute("ry", Math.max(0, Math.min(5, (j - 0.2) * 6)).toFixed(2));
    }
    if (d.ultimoModo !== this.ojosModo) {
      d.ultimoModo = this.ojosModo;
      if (d.ojos) d.ojos.style.display = this.ojosModo === "normal" ? "inline" : "none";
      if (d.feliz) d.feliz.style.display = this.ojosModo === "feliz" ? "inline" : "none";
      if (d.sueno) d.sueno.style.display = "none";
    }
    const cm = (0.55 + 0.3 * Math.max(0, Math.min(1, v.mejillas))).toFixed(3);
    if (cm !== d.ultimaMejilla) {
      d.ultimaMejilla = cm;
      d.mejillas.forEach((c) => c.setAttribute("opacity", cm));
    }
    for (const x of d.alas) {
      if (!x.f) continue;
      const w = this.ala[x.l];
      const clave = [w.a, w.b, w.abre * 40, w.ancho * 100, w.largo * 100].map((n) => Math.round(n * 4)).join("|");
      if (clave === x.ultimo) continue;
      x.ultimo = clave;
      const f = formaAla(w.a, w.b, w.abre, w.ancho, w.largo, x.l === "d");
      x.f.setAttribute("d", f.d);
      if (x.s) x.s.setAttribute("d", f.d);
      if (x.p) x.p.setAttribute("d", f.plumas);
      if (x.b) x.b.setAttribute("d", f.borde);
      if (x.g) {
        x.g.setAttribute("x1", f.raiz[0].toFixed(1));
        x.g.setAttribute("y1", f.raiz[1].toFixed(1));
        x.g.setAttribute("x2", f.punta[0].toFixed(1));
        x.g.setAttribute("y2", f.punta[1].toFixed(1));
      }
    }
    const ch = d.chullo;
    const cc = String(Math.round(this.dobla * 4));
    if (ch.f && cc !== ch.ultimo && this.nodo.classList.contains("con-chullo")) {
      ch.ultimo = cc;
      const f = formaChullo(Number(cc) / 4);
      ch.f.setAttribute("d", f.d);
      ch.b.setAttribute("d", f.d);
      ch.s.setAttribute("d", f.sombra);
      ch.l.setAttribute("d", f.brillo);
    }
    const so = this.sombra.toFixed(3);
    if (so !== d.ultimaSombra && d.sombra) {
      d.ultimaSombra = so;
      d.sombra.setAttribute("opacity", so);
    }
  }
}

export function animar(nodo, op) {
  if (!nodo) return null;
  if (nodo.__titere) return nodo.__titere;
  return new Titere(nodo, op);
}

export function de(nodo) {
  return nodo ? nodo.__titere || null : null;
}

export function todos() {
  return [...vivos];
}

export const ESTADOS = Object.keys(POSES);
