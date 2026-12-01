import { yachiGrupo } from "./arte.js";

const T = "#1f2430";
const LINEA = "#2b3142";

export const CAMINO = "M80 540 C100 543 158 557 200 556 C242 555 290 544 330 532 C370 520 402 495 440 482 C478 469 518 454 560 452 C602 450 650 461 690 470 C730 479 763 502 800 506 C837 510 877 504 910 494 C943 484 976 463 1000 448 C1024 433 1042 413 1056 402 C1070 391 1079 387 1084 384";

export const LUGARES = {
  1: { nombre: "El valle", con: "el valle", a: "al valle", en: "en el valle", detalle: "4 dibujos" },
  2: { nombre: "La selva", con: "la selva", a: "a la selva", en: "en la selva", detalle: "6 dibujos" },
  3: { nombre: "El nevado", con: "el nevado", a: "al nevado", en: "en el nevado", detalle: "8 dibujos" },
};

const f1 = (n) => Math.round(n * 10) / 10;

function unido(formas, ancho, color = LINEA) {
  return `<g fill="${color}" stroke="${color}" stroke-width="${ancho}" stroke-linejoin="round" stroke-linecap="round">${formas.map((d) => `<path d="${d}"/>`).join("")}</g>`;
}

function ubicar(x, y, s, cuerpo, espejo = false) {
  return `<g transform="translate(${x},${y}) scale(${espejo ? -s : s},${s})">${cuerpo}</g>`;
}

function cielo(id, colores) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${colores.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
}

function sol(x, y) {
  const rayos = Array.from({ length: 12 }, (_, i) => `<rect x="-6" y="-92" width="12" height="26" rx="6" fill="#ffc93c" transform="rotate(${i * 30})"/>`).join("");
  return `<g transform="translate(${x},${y})"><g class="sol-rayos">${rayos}</g>
    <circle r="56" fill="#f2a900"/><circle r="51" fill="#ffc93c"/><circle r="42" fill="#ffd866"/>
    <circle cx="-16" cy="-8" r="4.5" fill="${T}"/><circle cx="16" cy="-8" r="4.5" fill="${T}"/>
    <path d="M-18 12 Q0 30 18 12" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="-28" cy="8" r="7" fill="#ff9d7a" opacity=".6"/><circle cx="28" cy="8" r="7" fill="#ff9d7a" opacity=".6"/></g>`;
}

function nube(x, y, s, clase, sombra = "#e3f1fb") {
  return `<g class="nube ${clase}"><g transform="translate(${x},${y}) scale(${s})">
    <g fill="${sombra}"><ellipse cx="2" cy="8" rx="60" ry="24"/><ellipse cx="-32" cy="14" rx="38" ry="18"/><ellipse cx="42" cy="15" rx="44" ry="18"/></g>
    <g fill="#fff"><ellipse cx="0" cy="0" rx="60" ry="24"/><ellipse cx="-34" cy="6" rx="36" ry="18"/><ellipse cx="40" cy="7" rx="42" ry="18"/><ellipse cx="6" cy="-18" rx="34" ry="24"/></g></g></g>`;
}

function pajaros(x, y, color = "#5b6b99") {
  return `<g class="pajaros" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M${x} ${y} q9 -10 18 0 q9 -10 18 0"/><path d="M${x + 52} ${y + 26} q7 -8 14 0 q7 -8 14 0"/><path d="M${x - 36} ${y + 36} q6 -7 12 0 q6 -7 12 0"/></g>`;
}

function cordillera(id, picos, base, color, sombra, nieve = "#fff", nieveSombra = "#dbe6fb") {
  const r = 12;
  let defs = "";
  let cuerpo = "";
  picos.forEach((p, i) => {
    const h = base - p.y;
    const lx = p.x - (p.wl * r) / h;
    const rx = p.x + (p.wr * r) / h;
    const forma = `M${p.x - p.wl} ${base} L${f1(lx)} ${p.y + r} Q${p.x} ${p.y - 3} ${f1(rx)} ${p.y + r} L${p.x + p.wr} ${base} Z`;
    defs += `<clipPath id="${id}-${i}"><path d="${forma}"/></clipPath>`;
    let pico = `<path d="${forma}" fill="${color}"/>`;
    pico += `<path d="M${p.x} ${p.y} L${p.x + p.wr} ${base} L${f1(p.x + p.wr * 0.18)} ${base} Z" fill="${sombra}" clip-path="url(#${id}-${i})"/>`;
    if (p.n) {
      const d = h * p.n;
      const xl = p.x - (p.wl * d * 0.86) / h;
      const yl = p.y + d * 0.86;
      const xr = p.x + (p.wr * d) / h;
      const yr = p.y + d;
      const pasos = 4;
      let borde = "";
      for (let k = 1; k <= pasos; k++) {
        const a = (k - 0.5) / pasos;
        const b = k / pasos;
        const cx = xr + (xl - xr) * a;
        const cy = yr + (yl - yr) * a + (k % 2 ? 13 : 3);
        const ex = xr + (xl - xr) * b;
        const ey = yr + (yl - yr) * b + (k === pasos ? 0 : -4);
        borde += ` Q${f1(cx)} ${f1(cy)} ${f1(ex)} ${f1(ey)}`;
      }
      const capa = `M${f1(xl)} ${f1(yl)} L${f1(lx)} ${p.y + r} Q${p.x} ${p.y - 3} ${f1(rx)} ${p.y + r} L${f1(xr)} ${f1(yr)}${borde} Z`;
      defs += `<clipPath id="${id}-n${i}"><path d="${capa}"/></clipPath>`;
      pico += `<path d="${capa}" fill="${nieve}" clip-path="url(#${id}-${i})"/>`;
      pico += `<path d="M${p.x} ${p.y} L${p.x + p.wr} ${base} L${f1(p.x + p.wr * 0.18)} ${base} Z" fill="${nieveSombra}" clip-path="url(#${id}-n${i})"/>`;
    }
    cuerpo += pico;
  });
  return `<defs>${defs}</defs>${cuerpo}`;
}

function llama(x, y, s, espejo = false, colores = {}) {
  const lana = colores.lana || "#fff8ec";
  const atras = colores.atras || "#eadbc2";
  const manta = colores.manta === undefined ? "#e8504f" : colores.manta;
  const patas = [-26, -13, 12, 25];
  const pata = (px) => `M${px} -30 L${px} -3 Q${px} 1 ${px + 4} 1 L${px + 6} 1 Q${px + 9} 1 ${px + 9} -3 L${px + 9} -30 Z`;
  const cuerpo = "M-34 -42 C-36 -58 -22 -66 -6 -64 L20 -64 C36 -64 44 -54 42 -40 C40 -28 30 -24 18 -24 L-20 -24 C-30 -24 -34 -32 -34 -42 Z";
  const cuello = "M22 -58 C20 -78 22 -94 26 -104 L42 -104 C44 -92 42 -76 40 -56 Z";
  const cabeza = "M24 -106 C24 -118 34 -122 42 -120 C52 -118 62 -112 62 -104 C62 -97 56 -95 48 -96 L38 -95 C30 -95 24 -99 24 -106 Z";
  const orejas = "M29 -115 L25 -134 L37 -119 Z M38 -119 L38 -137 L46 -120 Z";
  const cola = "M-33 -50 C-46 -52 -48 -38 -38 -33 C-35 -38 -33 -42 -33 -46 Z";
  let c = unido([pata(patas[0]), pata(patas[1]), pata(patas[2]), pata(patas[3]), cuerpo, cuello, cabeza, orejas, cola], 5);
  c += `<path d="${pata(patas[1])}${pata(patas[2])}" fill="${atras}"/>`;
  c += `<path d="${cola}" fill="${lana}"/><path d="${cuerpo}" fill="${lana}"/><path d="${pata(patas[0])}${pata(patas[3])}" fill="${lana}"/>`;
  c += `<path d="${cuello}" fill="${lana}"/><path d="${cabeza}" fill="${lana}"/><path d="${orejas}" fill="${lana}"/>`;
  c += `<path d="M-30 -30 C-22 -24 22 -24 36 -31 C33 -26 26 -24 18 -24 L-20 -24 C-25 -24 -28 -26 -30 -30 Z" fill="${atras}"/>`;
  c += `<path d="M-24 -56 q4 -5 9 0 M-28 -44 q4 -5 9 0 M27 -84 q4 -4 8 0 M28 -70 q4 -4 8 0" fill="none" stroke="${atras}" stroke-width="2.4" stroke-linecap="round"/>`;
  c += patas.map((px) => `<rect x="${px}" y="-6" width="9" height="7" rx="2" fill="#7d5c43"/>`).join("");
  if (manta) {
    c += `<path d="M-15 -64 L21 -64 L23 -35 L-13 -35 Z" fill="${manta}" stroke="${LINEA}" stroke-width="2" stroke-linejoin="round"/>`;
    c += `<path d="M-14 -55 H21.6 M-13.6 -46 H22.2" stroke="#17a6a3" stroke-width="3.5"/><path d="M-13.8 -50.5 H22" stroke="#ffc93c" stroke-width="2.5" stroke-dasharray="3 3"/>`;
    c += `<path d="M-11 -35 v4 M-4 -35 v4 M3 -35 v4 M10 -35 v4 M17 -35 v4" stroke="${manta}" stroke-width="2.4" stroke-linecap="round"/>`;
    c += `<circle cx="25" cy="-135" r="3.6" fill="#e8504f" stroke="${LINEA}" stroke-width="1.5"/><circle cx="38" cy="-138" r="3.6" fill="#ffc93c" stroke="${LINEA}" stroke-width="1.5"/>`;
  }
  c += `<ellipse cx="46" cy="-110" rx="2.6" ry="3.3" fill="${T}"/><circle cx="60" cy="-105" r="1.4" fill="${T}"/>`;
  c += `<path d="M58 -99 q-3 2 -7 0" fill="none" stroke="${T}" stroke-width="1.6" stroke-linecap="round"/>`;
  return ubicar(x, y, s, c, espejo);
}

function casaAdobe(x, y, s, espejo = false, techo = "#d9573f") {
  const muro = "M2 0 L2 -40 L40 -63 L78 -40 L78 0 Z";
  const teja = "M-9 -38 L40 -71 L89 -38 L81 -33 L40 -60 L-1 -33 Z";
  let c = unido([muro, teja], 5);
  c += `<path d="${muro}" fill="#f3d4a3"/>`;
  c += `<path d="M2 -12 H78 M2 -24 H30 M48 -24 H78 M20 -36 H60" stroke="#e5bd84" stroke-width="2.4"/>`;
  c += `<path d="${teja}" fill="${techo}"/><path d="M8 -42 L14 -38 M20 -50 L26 -46 M32 -58 L38 -54 M48 -58 L54 -54 M60 -50 L66 -46 M72 -42 L78 -38" stroke="#a83d2b" stroke-width="2.4" stroke-linecap="round"/>`;
  c += `<path d="M30 0 L30 -24 Q38 -31 46 -24 L46 0 Z" fill="#8a5a3c" stroke="${LINEA}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="42" cy="-12" r="1.8" fill="#ffc93c"/>`;
  c += `<rect x="55" y="-30" width="15" height="13" rx="2" fill="#bfe6fb" stroke="#17a6a3" stroke-width="3"/><path d="M62.5 -30 V-17" stroke="#17a6a3" stroke-width="2"/>`;
  c += `<rect x="9" y="-30" width="13" height="12" rx="2" fill="#bfe6fb" stroke="#17a6a3" stroke-width="3"/>`;
  return ubicar(x, y, s, c, espejo);
}

function arbol(x, y, s, colores = {}) {
  const hoja = colores.hoja || "#3fae6a";
  const sombra = colores.sombra || "#2f9258";
  const luz = colores.luz || "#69c886";
  const tronco = "M-6 1 L-4 -32 L4 -32 L6 1 Z";
  const copa = "M0 -78 C18 -78 30 -64 28 -48 C40 -44 42 -24 26 -20 C18 -12 -18 -12 -26 -20 C-42 -24 -40 -44 -28 -48 C-30 -64 -18 -78 0 -78 Z";
  let c = unido([tronco, copa], 5);
  c += `<path d="${tronco}" fill="#8a5a3c"/><path d="${copa}" fill="${hoja}"/>`;
  c += `<path d="M-26 -20 C-18 -12 18 -12 26 -20 C30 -22 34 -26 35 -31 C24 -24 -22 -24 -36 -31 C-35 -26 -31 -22 -26 -20 Z" fill="${sombra}"/>`;
  c += `<ellipse cx="-9" cy="-58" rx="10" ry="8" fill="${luz}"/><ellipse cx="12" cy="-44" rx="6" ry="5" fill="${luz}" opacity=".8"/>`;
  return ubicar(x, y, s, c);
}

function mata(x, y, s, colores = {}) {
  const hoja = colores.hoja || "#4fb873";
  const forma = "M-30 0 C-40 0 -40 -16 -28 -18 C-30 -32 -12 -36 -6 -26 C-2 -38 18 -38 20 -24 C32 -28 42 -14 32 -4 C34 0 30 0 26 0 Z";
  let c = unido([forma], 5);
  c += `<path d="${forma}" fill="${hoja}"/>`;
  c += `<path d="M-30 0 C-36 -4 -36 -9 -34 -12 C-20 -6 14 -6 37 -10 C38 -5 36 -2 32 0 Z" fill="${colores.sombra || "#3a9c5c"}"/>`;
  c += `<ellipse cx="-14" cy="-22" rx="6" ry="4.5" fill="${colores.luz || "#7bd394"}"/><ellipse cx="8" cy="-27" rx="5" ry="4" fill="${colores.luz || "#7bd394"}"/>`;
  return ubicar(x, y, s, c);
}

function pasto(x, y, s, color = "#3a9c5c") {
  return `<path transform="translate(${x},${y}) scale(${s})" d="M0 0 Q-2 -10 -8 -16 M0 0 Q1 -12 3 -20 M0 0 Q4 -9 11 -13" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
}

function flor(x, y, color, s = 1) {
  const petalos = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-5.2" rx="3.6" ry="4.6" transform="rotate(${a})"/>`).join("");
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M0 2 V16" stroke="#2f9e5b" stroke-width="3" stroke-linecap="round"/>
    <path d="M0 11 q-6 -2 -8 -7 q6 0 8 4" fill="#3fae6a"/><g fill="${color}">${petalos}</g><circle r="2.8" fill="#ffd866"/></g>`;
}

function flores(lista, s = 1) {
  return lista.map(([x, y, c]) => flor(x, y, c, s)).join("");
}

function camino(colores) {
  const ancho = colores.ancho || 54;
  return `<path d="${CAMINO}" fill="none" stroke="${colores.borde}" stroke-width="${ancho}" stroke-linecap="round"/>
    <path id="camino" d="${CAMINO}" fill="none" stroke="${colores.centro}" stroke-width="${ancho - 12}" stroke-linecap="round"/>
    <path d="${CAMINO}" fill="none" stroke="${colores.marca}" stroke-width="${colores.grosor || 4}" stroke-dasharray="${colores.trazo || "4 18"}" stroke-linecap="round"/>`;
}

function letrero(x, y) {
  return `<g transform="translate(${x},${y})">
    <path d="M-17 -10 C-10 -15 -4 -14 0 -9 C4 -14 10 -15 17 -10 L17 12 C10 8 4 9 0 14 C-4 9 -10 8 -17 12 Z" fill="#ffc93c" stroke="${T}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 -9 V14 M-12 -3 h7 M-12 3 h7 M5 -3 h7 M5 3 h7" stroke="${T}" stroke-width="2.2" stroke-linecap="round"/></g>`;
}

function casaValle() {
  const muro = "M-58 0 L-58 -74 L2 -116 L62 -74 L62 0 Z";
  const techo = "M-74 -70 L2 -124 L78 -70 L66 -62 L2 -107 L-62 -62 Z";
  let c = unido([muro, techo, "M-70 0 L74 0 L74 6 L-70 6 Z"], 8, T);
  c += `<path d="M-70 0 L74 0 L74 6 L-70 6 Z" fill="#c9a77a"/><path d="${muro}" fill="#fbe3bb"/>`;
  c += `<path d="M-58 -20 H62 M-58 -42 H-24 M28 -42 H62 M-40 -62 H44" stroke="#ecc993" stroke-width="3"/>`;
  c += `<path d="${techo}" fill="#dd5d4c"/><path d="M-50 -74 L-42 -70 M-32 -87 L-24 -83 M-14 -100 L-6 -96 M10 -100 L18 -96 M28 -87 L36 -83 M46 -74 L54 -70" stroke="#a83d2b" stroke-width="3" stroke-linecap="round"/>`;
  c += `<path d="M-16 0 L-16 -40 Q2 -54 20 -40 L20 0 Z" fill="#8a5a3c" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><circle cx="12" cy="-20" r="2.6" fill="#ffc93c"/>`;
  c += `<circle cx="2" cy="-80" r="13" fill="#bfe6fb" stroke="#17a6a3" stroke-width="4"/><path d="M2 -93 V-67 M-11 -80 H15" stroke="#17a6a3" stroke-width="2.5"/>`;
  c += `<rect x="30" y="-50" width="22" height="20" rx="3" fill="#bfe6fb" stroke="#17a6a3" stroke-width="4"/>`;
  c += letrero(-36, -42);
  return c;
}

function casaSelva() {
  const pilotes = "M-50 26 L-50 0 L-40 0 L-40 26 Z M42 26 L42 0 L52 0 L52 26 Z M-6 26 L-6 0 L4 0 L4 26 Z";
  const piso = "M-66 0 L68 0 L68 9 L-66 9 Z";
  const muro = "M-56 0 L-56 -66 L58 -66 L58 0 Z";
  const techo = "M-78 -60 L1 -126 L80 -60 L60 -54 L1 -104 L-58 -54 Z";
  let c = unido([pilotes, piso, muro, techo], 8, T);
  c += `<path d="${pilotes}" fill="#8a5a3c"/><path d="${piso}" fill="#a87a50"/><path d="${muro}" fill="#d9a46a"/>`;
  c += `<path d="M-56 -16 H58 M-56 -33 H58 M-56 -50 H58" stroke="#b9844e" stroke-width="3"/>`;
  c += `<path d="${techo}" fill="#7fbf4f"/><path d="M-62 -60 L-50 -52 M-44 -75 L-30 -66 M-26 -90 L-12 -80 M8 -100 L22 -90 M28 -84 L42 -74 M48 -68 L62 -58" stroke="#5b9a35" stroke-width="3.5" stroke-linecap="round"/>`;
  c += `<path d="M-74 -58 l6 12 l6 -10 l6 12 l6 -10 l6 12 l6 -10 M50 -56 l6 12 l6 -10 l6 12 l6 -10" fill="none" stroke="#5b9a35" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  c += `<path d="M-14 0 L-14 -42 L18 -42 L18 0 Z" fill="#6b4129" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><circle cx="12" cy="-20" r="2.6" fill="#ffc93c"/>`;
  c += `<rect x="28" y="-50" width="20" height="18" rx="3" fill="#fff1c2" stroke="#6b4129" stroke-width="4"/>`;
  c += `<path d="M-22 9 L-26 26 M26 9 L30 26 M-26 18 H30" stroke="#6b4129" stroke-width="3.5" stroke-linecap="round"/>`;
  c += letrero(-34, -40);
  return c;
}

function casaNevado() {
  const muro = "M-58 0 L-58 -68 L60 -68 L60 0 Z";
  const techo = "M-72 -62 L1 -118 L74 -62 L62 -56 L1 -102 L-60 -56 Z";
  const chimenea = "M30 -96 L30 -124 L46 -124 L46 -84 Z";
  let c = `<g class="humo" fill="#fff" opacity=".85"><circle cx="38" cy="-136" r="7"/><circle cx="46" cy="-150" r="9"/><circle cx="40" cy="-166" r="11"/></g>`;
  c += unido([chimenea, muro, techo, "M-70 0 L72 0 L72 6 L-70 6 Z"], 8, T);
  c += `<path d="${chimenea}" fill="#9a8f84"/><path d="M-70 0 L72 0 L72 6 L-70 6 Z" fill="#8f8478"/><path d="${muro}" fill="#c8bdb0"/>`;
  c += `<g fill="#b3a798" stroke="#8f8478" stroke-width="2"><rect x="-54" y="-20" width="22" height="14" rx="5"/><rect x="-28" y="-30" width="20" height="13" rx="5"/><rect x="26" y="-22" width="24" height="15" rx="5"/><rect x="-50" y="-52" width="18" height="12" rx="5"/><rect x="34" y="-58" width="18" height="12" rx="5"/></g>`;
  c += `<path d="${techo}" fill="#e2b04a"/><path d="M-60 -60 L-60 -50 M-42 -74 L-42 -60 M-24 -88 L-24 -70 M-6 -100 L-6 -80 M12 -96 L12 -78 M30 -84 L30 -68 M48 -70 L48 -58" stroke="#b9862a" stroke-width="3" stroke-linecap="round"/>`;
  c += `<path d="M-72 -62 L1 -118 L74 -62 L60 -64 L1 -106 L-58 -64 Z" fill="#fff" opacity=".9"/>`;
  c += `<path d="M-12 0 L-12 -40 Q4 -52 20 -40 L20 0 Z" fill="#c0392b" stroke="${T}" stroke-width="4" stroke-linejoin="round"/><circle cx="12" cy="-20" r="2.6" fill="#ffc93c"/>`;
  c += `<rect x="-2" y="-62" width="22" height="16" rx="3" fill="#fff1c2" stroke="#6b4129" stroke-width="4"/>`;
  c += letrero(-38, -40);
  return c;
}

const CASAS = { 1: casaValle, 2: casaSelva, 3: casaNevado };

function palmera(x, y, s, espejo = false) {
  const tronco = "M-8 0 C-6 -60 0 -120 14 -176 L26 -172 C14 -118 10 -60 10 0 Z";
  const hojas = [
    "M20 -176 C-10 -196 -50 -190 -76 -164 C-46 -176 -16 -174 18 -170 Z",
    "M20 -176 C-4 -214 -40 -226 -62 -222 C-30 -210 -8 -196 16 -172 Z",
    "M20 -176 C30 -218 62 -232 88 -226 C58 -214 40 -198 24 -172 Z",
    "M20 -176 C52 -196 92 -192 114 -166 C82 -176 54 -176 24 -170 Z",
    "M20 -176 C34 -170 58 -150 66 -122 C50 -144 38 -156 20 -170 Z",
    "M20 -176 C4 -166 -18 -146 -24 -118 C-10 -140 2 -156 18 -170 Z",
  ];
  let c = unido([tronco].concat(hojas), 6);
  c += `<path d="${tronco}" fill="#a8774a"/><path d="M-6 -30 L10 -34 M-4 -64 L11 -68 M0 -98 L14 -102 M6 -132 L19 -136" stroke="#7d5432" stroke-width="3" stroke-linecap="round"/>`;
  c += hojas.map((d, i) => `<path d="${d}" fill="${i % 2 ? "#3fae6a" : "#2f9258"}"/>`).join("");
  c += `<circle cx="14" cy="-170" r="7" fill="#8a5a3c" stroke="${LINEA}" stroke-width="2.5"/><circle cx="25" cy="-166" r="7" fill="#8a5a3c" stroke="${LINEA}" stroke-width="2.5"/>`;
  return ubicar(x, y, s, c, espejo);
}

function hojaGrande(x, y, s, angulo, color = "#2f9258", vena = "#7fd09a") {
  return `<g transform="translate(${x},${y}) rotate(${angulo}) scale(${s})">
    <path d="M0 0 C-30 -30 -34 -86 0 -120 C34 -86 30 -30 0 0 Z" fill="${color}" stroke="${LINEA}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M0 -6 V-110 M0 -30 L-16 -48 M0 -50 L-18 -70 M0 -72 L-14 -88 M0 -30 L16 -48 M0 -50 L18 -70 M0 -72 L14 -88" stroke="${vena}" stroke-width="3" stroke-linecap="round" fill="none"/></g>`;
}

function mataFlores(x, y, s, color, colores) {
  const puntos = [[-18, -20], [2, -30], [18, -18], [-4, -12], [28, -8], [-26, -6]];
  const flores = puntos.map(([fx, fy]) => `<g transform="translate(${fx},${fy})"><g fill="${color}">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-4.2" rx="3" ry="3.8" transform="rotate(${a})"/>`).join("")}</g><circle r="2.2" fill="#ffd866"/></g>`).join("");
  return mata(x, y, s, colores) + `<g transform="translate(${x},${y}) scale(${s})">${flores}</g>`;
}

function loro(x, y, s) {
  return `<g class="loro" transform="translate(${x},${y}) scale(${s})">
    <path d="M-4 30 L-12 70 L0 64 L6 72 L8 30 Z" fill="#2c6fbf" stroke="${LINEA}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 -26 C16 -26 22 -10 20 6 C18 24 8 34 -2 34 C-14 34 -18 20 -16 4 C-14 -12 -12 -26 0 -26 Z" fill="#e8504f" stroke="${LINEA}" stroke-width="3.5"/>
    <path d="M-12 6 C-4 4 6 14 4 30 C-6 30 -12 22 -12 6 Z" fill="#ffc93c" stroke="${LINEA}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-4 14 C2 14 6 22 4 30" fill="none" stroke="#2c6fbf" stroke-width="4"/>
    <circle cx="6" cy="-12" r="7" fill="#fff" stroke="${LINEA}" stroke-width="2.5"/><circle cx="7" cy="-12" r="3" fill="${T}"/>
    <path d="M16 -14 C26 -14 28 -2 22 4 C20 -2 18 -6 14 -6 Z" fill="#3a3f4f" stroke="${LINEA}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-6 34 l-3 8 M2 34 l2 8" stroke="${LINEA}" stroke-width="3" stroke-linecap="round"/></g>`;
}

function mariposa(x, y, s, color, clase) {
  return `<g class="mariposa ${clase}"><g transform="translate(${x},${y}) scale(${s})">
    <g class="ala-m"><path d="M0 0 C-14 -18 -26 -8 -20 4 C-26 12 -12 20 0 4 Z" fill="${color}" stroke="${LINEA}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M0 0 C14 -18 26 -8 20 4 C26 12 12 20 0 4 Z" fill="${color}" stroke="${LINEA}" stroke-width="2.5" stroke-linejoin="round"/></g>
    <path d="M0 -6 V8" stroke="${LINEA}" stroke-width="3" stroke-linecap="round"/></g></g>`;
}

function condor(x, y, s) {
  return `<g class="condor"><g transform="translate(${x},${y}) scale(${s})">
    <path d="M0 0 C-20 -6 -44 -4 -70 6 C-58 8 -50 12 -42 16 C-50 16 -58 20 -64 26 C-40 18 -20 14 -6 12 Z" fill="${T}"/>
    <path d="M0 0 C20 -6 44 -4 70 6 C58 8 50 12 42 16 C50 16 58 20 64 26 C40 18 20 14 6 12 Z" fill="${T}"/>
    <path d="M-34 10 C-28 4 -18 2 -10 4 M34 10 C28 4 18 2 10 4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="6" rx="10" ry="8" fill="${T}"/><circle cx="0" cy="-4" r="6" fill="#fff"/><circle cx="0" cy="-10" r="5" fill="#e07a6b"/></g></g>`;
}

function piedra(x, y, s, color = "#a99c8c") {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-22 0 C-26 -12 -16 -24 -2 -24 C14 -24 26 -14 24 0 Z" fill="${color}" stroke="${LINEA}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M-10 -16 C-4 -20 4 -20 8 -16" stroke="#cfc4b6" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
}

function apacheta(x, y, s) {
  const piedras = [[0, 0, 30, 14], [0, -18, 24, 12], [2, -33, 18, 10], [0, -45, 12, 8]];
  return `<g transform="translate(${x},${y}) scale(${s})">${piedras.map(([px, py, w, h]) => `<ellipse cx="${px}" cy="${py - h}" rx="${w}" ry="${h}" fill="#b5a999" stroke="${LINEA}" stroke-width="3"/>`).join("")}</g>`;
}

function ichu(x, y, s) {
  return `<path transform="translate(${x},${y}) scale(${s})" d="M0 0 Q-6 -16 -16 -24 M0 0 Q-2 -20 -6 -32 M0 0 Q3 -20 8 -32 M0 0 Q6 -14 16 -22 M0 0 Q-10 -8 -22 -10 M0 0 Q10 -8 22 -10" fill="none" stroke="#d7b45a" stroke-width="3.2" stroke-linecap="round"/>`;
}

function valle() {
  let s = `<defs>${cielo("cielo-valle", [[0, "#8fd6f6"], [0.5, "#d4eefb"], [0.62, "#fff1d0"]])}
    <linearGradient id="suelo-valle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8e3a4"/><stop offset="1" stop-color="#74cf83"/></linearGradient></defs>
    <rect width="1200" height="600" fill="url(#cielo-valle)"/>`;
  s += sol(118, 92) + nube(420, 78, 0.8, "n1") + nube(780, 120, 0.6, "n2") + pajaros(600, 70);
  s += cordillera("cv1", [{ x: 80, y: 190, wl: 150, wr: 140, n: 0.3 }, { x: 330, y: 150, wl: 170, wr: 160, n: 0.32 }, { x: 600, y: 196, wl: 150, wr: 150, n: 0.28 },
    { x: 860, y: 140, wl: 170, wr: 160, n: 0.32 }, { x: 1120, y: 186, wl: 160, wr: 150, n: 0.3 }], 330, "#b2c1f2", "#9aaeea");
  s += cordillera("cv2", [{ x: 210, y: 252, wl: 130, wr: 120 }, { x: 470, y: 238, wl: 140, wr: 130 }, { x: 740, y: 258, wl: 130, wr: 130 }, { x: 1000, y: 244, wl: 140, wr: 140 }], 350, "#97acec", "#859ce3");
  s += `<path d="M0 318 C160 292 330 300 480 314 C640 330 820 296 990 302 C1090 306 1160 316 1200 322 L1200 600 L0 600 Z" fill="#bfe8b3"/>`;
  s += `<path d="M0 352 C200 330 420 338 620 352 C820 366 1020 334 1200 350 L1200 600 L0 600 Z" fill="url(#suelo-valle)"/>`;
  s += `<path d="M640 360 C760 348 880 352 980 366 M110 372 C220 360 330 362 420 372" fill="none" stroke="#8fd897" stroke-width="5" stroke-linecap="round"/>`;
  s += casaAdobe(206, 396, 0.62) + casaAdobe(280, 404, 0.5, true) + arbol(160, 402, 0.75) + arbol(350, 398, 0.62);
  s += arbol(830, 392, 0.78) + arbol(900, 398, 0.6) + mata(760, 410, 0.7);
  s += llama(560, 410, 0.56) + llama(640, 418, 0.46, true, { manta: "#17a6a3" });
  s += pasto(120, 430, 1) + pasto(470, 420, 0.9) + pasto(940, 430, 1) + pasto(1150, 470, 1.1);
  s += camino({ borde: "#e5c48a", centro: "#f8e3b4", marca: "#e2c288" });
  s += mata(40, 596, 1) + mata(1150, 600, 1.1) + mata(470, 600, 0.8);
  s += flores([[150, 590, "#e8504f"], [300, 592, "#ffc93c"], [600, 560, "#fff"], [660, 586, "#e8504f"], [740, 566, "#ffc93c"], [880, 580, "#fff"], [960, 560, "#e8504f"],
    [1040, 590, "#ffc93c"], [1110, 520, "#fff"], [380, 588, "#fff"], [1180, 540, "#e8504f"]]);
  s += pasto(560, 590, 1.1) + pasto(820, 598, 1) + pasto(1000, 520, 1);
  return s;
}

function selva() {
  let s = `<defs>${cielo("cielo-selva", [[0, "#8fd8e0"], [0.45, "#d8f2e6"], [0.6, "#fff4d6"]])}
    <linearGradient id="suelo-selva" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ccf7a"/><stop offset="1" stop-color="#4fb35f"/></linearGradient>
    <linearGradient id="rio-selva" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd3e8"/><stop offset="1" stop-color="#3fb0d0"/></linearGradient></defs>
    <rect width="1200" height="600" fill="url(#cielo-selva)"/>`;
  s += sol(1080, 96) + nube(300, 84, 0.75, "n1") + nube(700, 60, 0.6, "n2");
  const copas = (y, color, paso, alto) => {
    let d = `M0 ${y}`;
    for (let x = 0; x < 1200; x += paso) d += ` q${paso / 4} ${-alto} ${paso / 2} 0 q${paso / 4} ${-alto * 0.7} ${paso / 2} 0`;
    return `<path d="${d} L1200 600 L0 600 Z" fill="${color}"/>`;
  };
  s += copas(250, "#a8dcb0", 120, 44) + copas(292, "#79c690", 96, 40);
  s += `<path d="M0 300 C200 290 400 300 600 296 C800 292 1000 304 1200 298" fill="none" stroke="#e9f7ef" stroke-width="16" opacity=".6"/>`;
  s += copas(324, "#56b06f", 80, 30);
  s += `<path d="M0 352 C220 336 420 344 620 356 C820 368 1020 340 1200 352 L1200 600 L0 600 Z" fill="url(#suelo-selva)"/>`;
  s += `<path d="M939 357 C943 365 955 388 964 405 C974 421 985 437 995 453 C1005 470 1015 486 1024 502 C1032 518 1041 530 1048 550 C1054 569 1060 607 1062 618 L1154 590 C1149 577 1136 536 1124 514 C1112 493 1095 478 1080 462 C1066 446 1053 432 1039 419 C1025 405 1009 392 996 379 C982 367 963 349 957 343 Z" fill="#2f9fbf"/>`;
  s += `<path d="M942 355 C946 362 959 385 969 401 C979 416 991 432 1002 448 C1012 464 1023 480 1032 496 C1042 512 1052 525 1059 544 C1067 564 1073 602 1076 614 L1140 594 C1136 582 1124 541 1113 520 C1101 499 1085 484 1072 468 C1058 452 1046 438 1032 424 C1019 410 1004 396 991 383 C978 370 960 352 954 345 Z" fill="url(#rio-selva)"/>`;
  s += `<path d="M962 384 q8 -4 16 0 M1046 520 q12 -6 24 0 M1080 568 q12 -6 24 0" stroke="#e6fbff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  s += palmera(186, 420, 0.82) + palmera(430, 404, 0.62, true) + palmera(880, 404, 0.66) + arbol(330, 404, 0.9, { hoja: "#2f9258", sombra: "#227a46", luz: "#4fbf75" });
  s += arbol(560, 398, 0.7, { hoja: "#2f9258", sombra: "#227a46", luz: "#4fbf75" }) + mata(620, 420, 0.8, { hoja: "#3a9c5c", sombra: "#2b7d48", luz: "#5fbf7c" });
  s += mataFlores(500, 420, 0.75, "#ff6f61", { hoja: "#3a9c5c", sombra: "#2b7d48", luz: "#5fbf7c" }) + mataFlores(862, 418, 0.7, "#ff9f43", { hoja: "#3a9c5c", sombra: "#2b7d48", luz: "#5fbf7c" });
  s += loro(206, 286, 0.62);
  s += camino({ borde: "#c48e55", centro: "#e3b680", marca: "#c99862" });
  s += `<g transform="translate(1017,436) rotate(-38)"><rect x="-32" y="-29" width="64" height="58" rx="4" fill="#a87a50" stroke="${LINEA}" stroke-width="4"/>
    <path d="M-20 -29 V29 M-8 -29 V29 M4 -29 V29 M16 -29 V29" stroke="#7d5432" stroke-width="3"/>
    <path d="M-36 -33 H36 M-36 33 H36" stroke="#6b4129" stroke-width="6" stroke-linecap="round"/></g>`;
  s += hojaGrande(30, 610, 1.15, 28) + hojaGrande(70, 612, 0.9, -12, "#3fae6a") + hojaGrande(1170, 610, 1.1, -30) + hojaGrande(1130, 616, 0.85, 10, "#3fae6a");
  s += mata(420, 600, 0.9, { hoja: "#3a9c5c", sombra: "#2b7d48", luz: "#5fbf7c" }) + mata(860, 598, 1, { hoja: "#3a9c5c", sombra: "#2b7d48", luz: "#5fbf7c" });
  s += flores([[260, 592, "#e8504f"], [560, 568, "#ffc93c"], [600, 590, "#e8504f"], [700, 580, "#ff8fb1"], [960, 560, "#ffc93c"], [780, 560, "#e8504f"]]);
  s += mariposa(380, 330, 0.9, "#ffc93c", "m1") + mariposa(1000, 360, 0.8, "#4fc3f7", "m2") + mariposa(640, 240, 0.7, "#ff8fb1", "m3");
  return s;
}

function nevado() {
  let s = `<defs>${cielo("cielo-nevado", [[0, "#4f9fe3"], [0.45, "#a6d3f4"], [0.6, "#e9f5fc"]])}
    <linearGradient id="suelo-nevado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9d39a"/><stop offset="1" stop-color="#bfb47a"/></linearGradient>
    <linearGradient id="laguna" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58d0d0"/><stop offset="1" stop-color="#1f9fb0"/></linearGradient></defs>
    <rect width="1200" height="600" fill="url(#cielo-nevado)"/>`;
  s += sol(96, 72) + nube(620, 56, 0.7, "n1") + nube(950, 150, 0.55, "n2") + condor(330, 44, 0.85);
  s += cordillera("cn1", [{ x: 150, y: 186, wl: 190, wr: 180, n: 0.42 }, { x: 420, y: 70, wl: 210, wr: 200, n: 0.48 }, { x: 760, y: 104, wl: 200, wr: 190, n: 0.46 },
    { x: 1080, y: 80, wl: 210, wr: 200, n: 0.48 }], 340, "#c3cff2", "#a9b9ea", "#ffffff", "#d6e2f8");
  s += cordillera("cn2", [{ x: 260, y: 214, wl: 150, wr: 140, n: 0.36 }, { x: 600, y: 196, wl: 160, wr: 150, n: 0.38 }, { x: 930, y: 220, wl: 150, wr: 150, n: 0.34 }], 356, "#a2b3e6", "#8ea1dc", "#f4f8ff", "#d3def6");
  s += `<path d="M0 340 C200 326 420 332 620 344 C820 356 1020 330 1200 340 L1200 600 L0 600 Z" fill="url(#suelo-nevado)"/>`;
  s += `<path d="M260 392 C300 370 420 366 500 380 C540 388 530 404 490 408 C420 416 300 414 270 406 C254 402 250 396 260 392 Z" fill="url(#laguna)" stroke="#c9c08a" stroke-width="5"/>`;
  s += `<path d="M300 390 q14 -5 28 0 M420 386 q12 -5 24 0" stroke="#e6fbff" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M70 372 C110 360 160 362 190 372 C170 380 100 382 70 372 Z M860 360 C900 350 960 352 990 362 C960 370 890 370 860 360 Z M600 368 C630 360 670 362 690 370 C660 376 620 376 600 368 Z" fill="#f4f8ff"/>`;
  s += apacheta(620, 410, 0.9) + llama(196, 420, 0.5, false, { lana: "#d9a066", atras: "#c18a52", manta: null }) + llama(560, 404, 0.42, true, { lana: "#d9a066", atras: "#c18a52", manta: null });
  s += ichu(110, 436, 1) + ichu(370, 430, 0.9) + ichu(860, 410, 1) + ichu(960, 420, 0.9) + ichu(720, 420, 0.8) + piedra(820, 416, 0.8) + piedra(460, 430, 0.7);
  s += camino({ borde: "#b9ae9e", centro: "#ece6dc", marca: "#c9bfb1", trazo: "10 14", grosor: 7 });
  s += piedra(40, 592, 1.2) + piedra(560, 590, 0.9) + piedra(1160, 590, 1.1) + ichu(300, 596, 1.2) + ichu(660, 572, 1) + ichu(900, 590, 1.2) + ichu(1060, 560, 1);
  s += `<path d="M380 600 C410 584 460 584 490 600 Z M960 600 C990 588 1040 586 1070 600 Z" fill="#f4f8ff"/>`;
  return s;
}

const TERRENOS = { 1: valle, 2: selva, 3: nevado };

export function escenaMapa(nivel = 1) {
  const n = TERRENOS[nivel] ? nivel : 1;
  return `<svg class="mapa-svg terreno-${n}" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Camino de la aventura: ${LUGARES[n].con}">
  ${TERRENOS[n]()}
  <g class="meta" transform="translate(1088,392) scale(.82)"><g class="meta-cuerpo">${CASAS[n]()}</g></g>
  <g id="estaciones"></g>
  <g id="ficha-yachi" class="yachi"><g class="ficha-salto"><g transform="translate(-50,-112) scale(.42)">${yachiGrupo()}</g></g></g>
</svg>`;
}

export function vistaLugar(nivel) {
  const n = TERRENOS[nivel] ? nivel : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600">${TERRENOS[n]()}<g transform="translate(1088,392) scale(.82)">${CASAS[n]()}</g></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export function paisaje() {
  let s = `<svg class="paisaje" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>${cielo("cielo-inicio", [[0, "#8fd6f6"], [0.55, "#d4eefb"], [1, "#fff1d0"]])}
    <linearGradient id="suelo-inicio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8e3a4"/><stop offset="1" stop-color="#6fcf82"/></linearGradient></defs>
  <rect width="1200" height="600" fill="url(#cielo-inicio)"/>
  <g class="sol">${sol(436, 96)}</g>
  ${nube(250, 70, 0.9, "n1")}${nube(820, 64, 0.7, "n2")}${nube(1040, 190, 0.85, "n3")}
  ${pajaros(700, 150)}`;
  s += cordillera("ci1", [{ x: 90, y: 280, wl: 130, wr: 120, n: 0.28 }, { x: 300, y: 196, wl: 160, wr: 150, n: 0.3 }, { x: 540, y: 270, wl: 130, wr: 140, n: 0.26 },
    { x: 770, y: 236, wl: 150, wr: 140, n: 0.28 }, { x: 990, y: 206, wl: 160, wr: 150, n: 0.3 }, { x: 1190, y: 270, wl: 130, wr: 120, n: 0.26 }], 430, "#b2c1f2", "#9aaeea");
  s += cordillera("ci2", [{ x: 150, y: 330, wl: 140, wr: 130 }, { x: 420, y: 306, wl: 150, wr: 140 }, { x: 670, y: 340, wl: 140, wr: 140 }, { x: 900, y: 318, wl: 150, wr: 140 }, { x: 1120, y: 336, wl: 140, wr: 130 }], 452, "#97acec", "#859ce3");
  s += `<path d="M0 446 C150 418 320 424 480 440 C640 456 820 420 1000 428 C1100 432 1160 440 1200 444 L1200 600 L0 600 Z" fill="#bfe8b3"/>`;
  s += `<path d="M0 476 C200 450 420 458 620 476 C820 494 1000 460 1200 474 L1200 600 L0 600 Z" fill="url(#suelo-inicio)"/>`;
  s += `<path d="M540 600 C566 580 640 576 666 560 C682 550 676 540 694 534 L712 536 C700 544 704 556 690 568 C664 590 600 590 586 600 Z" fill="#f3d9a5"/>`;
  s += casaAdobe(650, 536, 0.72) + casaAdobe(740, 548, 0.58, true) + arbol(626, 540, 0.62) + arbol(822, 552, 0.7);
  s += llama(890, 552, 0.5) + llama(960, 570, 0.42, true, { manta: "#17a6a3" }) + arbol(1110, 556, 0.8) + mata(1040, 586, 0.8);
  s += mata(420, 596, 0.9) + mata(1190, 604, 1);
  s += pasto(300, 520, 1) + pasto(470, 540, 1.1) + pasto(860, 520, 1) + pasto(1000, 580, 1.2) + pasto(560, 560, 1);
  s += flores([[330, 584, "#e8504f"], [470, 572, "#ffc93c"], [520, 590, "#fff"], [760, 588, "#e8504f"], [830, 576, "#fff"], [940, 590, "#ffc93c"], [1050, 592, "#e8504f"], [1120, 586, "#fff"]]);
  return s + `</svg>`;
}

export function arbolYachi() {
  const copa = "M-40 380 C-84 290 -20 196 60 186 C84 110 210 104 246 176 C326 168 366 258 312 314 C330 372 252 404 196 378 C150 414 62 420 20 384 C0 402 -30 400 -40 380 Z";
  const tronco = "M34 600 C60 590 70 522 58 452 C52 420 46 392 42 360 L122 360 C120 420 116 470 128 522 C136 560 150 592 178 600 Z";
  const rama = "M100 408 C200 396 300 402 392 386 C408 384 412 404 396 408 C300 428 200 428 104 440 Z";
  const hojas = "M392 390 C410 368 438 368 446 382 C430 398 408 402 392 390 Z M368 392 C366 368 384 354 400 358 C402 378 388 392 368 392 Z";
  return `<svg class="arbol-svg" viewBox="0 0 460 600" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
  <defs><clipPath id="copa-recorte"><path d="${copa}"/></clipPath><clipPath id="tronco-recorte"><path d="${tronco}"/></clipPath></defs>
  ${unido([copa, tronco, rama, hojas], 10, T)}
  <path d="${tronco}" fill="#8a5a3c"/>
  <g clip-path="url(#tronco-recorte)"><path d="M120 360 C116 440 120 520 150 600 L190 600 L190 360 Z" fill="#7a4e33"/>
    <path d="M30 360 L140 360 L140 412 C110 404 70 404 30 418 Z" fill="#5f3a24" opacity=".55"/></g>
  <path d="M76 520 q10 30 6 60 M98 446 q6 26 2 52 M66 470 q-4 16 0 30" fill="none" stroke="#6b4129" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="94" cy="500" rx="9" ry="12" fill="#5f3a24"/>
  <path d="${rama}" fill="#8a5a3c"/><path d="M104 432 C200 420 300 420 396 404 C300 428 200 428 104 440 Z" fill="#6b4129" opacity=".6"/>
  <path d="${copa}" fill="#2f9e5b"/>
  <g clip-path="url(#copa-recorte)">
    <path d="M-60 330 C40 360 120 372 196 350 C250 336 300 304 340 300 L360 440 L-80 440 Z" fill="#268a4e"/>
    <circle cx="70" cy="230" r="58" fill="#3fb36d"/><circle cx="170" cy="186" r="52" fill="#3fb36d"/><circle cx="260" cy="228" r="40" fill="#3fb36d"/>
    <path d="M30 236 C60 210 100 204 126 214 M148 168 C170 154 196 154 214 166 M236 214 C256 206 276 210 290 222 M-10 300 C10 286 34 282 54 288" fill="none" stroke="#67cc8a" stroke-width="7" stroke-linecap="round"/>
    <path d="M14 330 q16 10 32 2 M140 300 q16 10 32 2 M230 300 q14 8 28 0 M100 360 q14 8 28 0" fill="none" stroke="#1f7a45" stroke-width="5" stroke-linecap="round"/>
  </g>
  <path d="${hojas}" fill="#3fae6a"/><path d="M398 389 C414 380 428 378 440 382 M372 388 C376 376 384 368 396 364" stroke="#1f7a45" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <g class="yachi" id="yachi-inicio" transform="translate(152,152)">${yachiGrupo()}</g>
</svg>`;
}
