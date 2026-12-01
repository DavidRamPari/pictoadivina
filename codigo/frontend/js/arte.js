const T = "#1f2430";
const B = `stroke="${T}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

const Y_COLA = "M100 234 L93 258 L110 250 L120 265 L130 250 L147 258 L140 234 Z";
const Y_OREJA_I = "M64 98 Q42 60 50 32 Q80 40 106 70 Z";
const Y_OREJA_D = "M176 98 Q198 60 190 32 Q160 40 134 70 Z";
const Y_CABEZA = "M120 50 C180 50 210 100 210 150 C210 160 202 166 188 168 C162 171 142 158 120 158 C98 158 78 171 52 168 C38 166 30 160 30 150 C30 100 60 50 120 50 Z";
const Y_TRONCO = "M120 112 C176 112 210 140 210 172 C210 218 172 246 120 246 C68 246 30 218 30 172 C30 140 64 112 120 112 Z";
const PARPADO = "#e8bf8f";

export const OJOS = { i: [88, 120], d: [152, 120], r: 30 };

export function parpadoSup(cx, cy, cierre) {
  const e = cy - 41 + 62 * cierre;
  const b = Math.min(e, cy + 11);
  return [`M${cx - 42} ${cy - 100} H${cx + 42} V${e.toFixed(2)} Q${cx} ${(e + 20).toFixed(2)} ${cx - 42} ${e.toFixed(2)} Z`,
    `M${cx - 42} ${b.toFixed(2)} Q${cx} ${(b + 20).toFixed(2)} ${cx + 42} ${b.toFixed(2)}`];
}

export function parpadoInf(cx, cy, cierre) {
  const f = cy + 39 - 30 * cierre;
  const q = f - 16 - 22 * cierre;
  return [`M${cx - 42} ${cy + 100} H${cx + 42} V${f.toFixed(2)} Q${cx} ${q.toFixed(2)} ${cx - 42} ${f.toFixed(2)} Z`,
    `M${cx - 42} ${f.toFixed(2)} Q${cx} ${q.toFixed(2)} ${cx + 42} ${f.toFixed(2)}`];
}

export function bocaInterior(j, w) {
  const a = 9.5 * w;
  const b = (7.5 + 3 * j) * w;
  const abajo = 153 + 22 * j;
  return `M${(120 - a).toFixed(2)} 146.5 Q120 149.5 ${(120 + a).toFixed(2)} 146.5 L${(120 + b).toFixed(2)} ${abajo.toFixed(2)} Q120 ${(abajo + 7).toFixed(2)} ${(120 - b).toFixed(2)} ${abajo.toFixed(2)} Z`;
}

const ALA = { x: 56, y: 152, largo: 68 };
const suave = (k) => {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
};

export function formaAla(a = 0, b = 0, abre = 0, ancho = 1, largo = 1, espejo = false) {
  const N = 40;
  const s = suave(a / 70);
  const L = ALA.largo * largo * (1 + 0.36 * s);
  const curva = -32 * (1 - 0.75 * s);
  const angulo = (u) => ((20 + a + curva * u + b * suave((u - 0.3) / 0.4)) * Math.PI) / 180;
  const c = [];
  let x = ALA.x;
  let y = ALA.y;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    c.push({ u, x, y, t: angulo(u) });
    if (i < N) {
      const tm = angulo(u + 0.5 / N);
      x += (-Math.sin(tm) * L) / N;
      y += (Math.cos(tm) * L) / N;
    }
  }
  const redondo = (u) => (u < 0.6 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - 0.6) / 0.4) ** 2)));
  const delante = (u) => ancho * (11.5 + 5.5 * Math.sin((Math.PI / 2) * Math.min(1, u / 0.42))) * redondo(u) * (1 + 0.16 * abre);
  const detras = (u) => {
    const base = ancho * (11.5 + 6 * Math.sin((Math.PI / 2) * Math.min(1, u / 0.45))) * redondo(u) * (1 + 0.12 * abre);
    if (u < 0.4) return base;
    const v = (u - 0.4) / 0.6;
    const f = (v * 4) % 1;
    return base * (1 + (0.09 + 0.3 * abre) * Math.pow(1 - f, 0.7) * (1 - 0.35 * v));
  };
  const punto = (p, w) => {
    const px = p.x - Math.cos(p.t) * w;
    return [espejo ? 240 - px : px, p.y - Math.sin(p.t) * w];
  };
  const en = (u) => c[Math.max(0, Math.min(N, Math.round(u * N)))];
  const cruz = (u, k) => {
    const p = en(u);
    return punto(p, k >= 0 ? delante(p.u) * k : detras(p.u) * k);
  };
  const txt = (pts) => pts.map(([px, py], i) => (i ? "L" : "M") + px.toFixed(1) + " " + py.toFixed(1)).join(" ");
  const ida = c.map((p) => punto(p, delante(p.u)));
  const vuelta = c.slice().reverse().map((p) => punto(p, -detras(p.u)));
  const tramo = c.filter((p) => p.u >= 0.18);
  const grosor = (u) => 3.6 * suave((u - 0.18) / 0.26) * (u > 0.9 ? Math.max(0.35, (1 - u) / 0.1) : 1);
  const borde = tramo.map((p) => punto(p, -detras(p.u))).concat(tramo.slice().reverse().map((p) => punto(p, -Math.max(0, detras(p.u) - grosor(p.u)))));
  const q = (a1, m, a2) => `M${a1[0].toFixed(1)} ${a1[1].toFixed(1)} Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${a2[0].toFixed(1)} ${a2[1].toFixed(1)}`;
  const escamas = [-0.72, -0.22, 0.28].map((k) => q(cruz(0.42, k), cruz(0.49, k + 0.25), cruz(0.42, k + 0.5)));
  const plumas = [0.55, 0.7, 0.85].map((u, i) => q(cruz(u, -0.98), cruz(u + 0.05, -0.45), cruz(u + 0.11, 0.1 - i * 0.12)));
  return {
    d: txt(ida) + " " + txt(vuelta).replace(/^M/, "L") + " Z",
    borde: txt(borde) + " Z",
    plumas: escamas.concat(plumas).join(" "),
    raiz: punto(c[4], 0),
    punta: punto(c[N], 0),
  };
}

let serieYachi = 0;

function ojo(lado, n) {
  const [cx, cy] = OJOS[lado];
  const r = OJOS.r;
  const ix = cx + (lado === "i" ? 2 : -2);
  const iy = cy + 2;
  const [ps, pe] = parpadoSup(cx, cy, 0);
  const [is, ie] = parpadoInf(cx, cy, 0);
  return `<g class="y-ojo" data-h="ojo-${lado}" data-p="${cx} ${cy}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>
      <g clip-path="url(#yc${n}${lado})">
        <g data-h="iris-${lado}" data-p="${ix} ${iy}">
          <circle cx="${ix}" cy="${iy}" r="19" fill="#ffb627"/>
          <circle cx="${ix}" cy="${iy}" r="15.5" fill="none" stroke="#f59c12" stroke-width="3"/>
          <g data-h="pupila-${lado}" data-p="${ix} ${iy}"><circle cx="${ix}" cy="${iy}" r="12" fill="${T}"/></g>
        </g>
        <g data-h="brillo-${lado}" data-p="${ix} ${iy}">
          <circle cx="${ix + 5}" cy="${iy - 6}" r="4.8" fill="#fff"/><circle cx="${ix - 4}" cy="${iy + 5}" r="2.1" fill="#fff"/>
        </g>
        <g data-h="inferior-${lado}" data-p="${cx} ${cy}"><path class="y-pi" d="${is}" fill="${PARPADO}"/><path class="y-pie" d="${ie}" fill="none" stroke="#b9875a" stroke-width="2.5" stroke-linecap="round"/></g>
        <g data-h="parpado-${lado}" data-p="${cx} ${cy}"><path class="y-ps" d="${ps}" fill="${PARPADO}"/><path class="y-pse" d="${pe}" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/></g>
      </g>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${T}" stroke-width="4"/>
    </g>`;
}

const f1 = (v) => v.toFixed(1);
const qp = (a, b, c, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]];
const qd = (a, b, c, t) => [2 * (1 - t) * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), 2 * (1 - t) * (b[1] - a[1]) + 2 * t * (c[1] - b[1])];

function zigzag([a, b, c], dientes, amp, t0 = 0, t1 = 1) {
  const pts = [];
  for (let i = 0; i <= dientes * 2; i++) {
    const t = t0 + (t1 - t0) * (i / (dientes * 2));
    const [x, y] = qp(a, b, c, t);
    const [dx, dy] = qd(a, b, c, t);
    const l = Math.hypot(dx, dy) || 1;
    const k = i % 2 ? amp : -amp;
    pts.push(`${f1(x - (dy / l) * k)} ${f1(y + (dx / l) * k)}`);
  }
  return "M" + pts.join(" L");
}

function curva([a, b, c]) {
  return `M${f1(a[0])} ${f1(a[1])} Q${f1(b[0])} ${f1(b[1])} ${f1(c[0])} ${f1(c[1])}`;
}

function pompon(cx, cy, r, puntas = 11) {
  let d = `M${f1(cx + r)} ${f1(cy)}`;
  for (let i = 1; i <= puntas; i++) {
    const a = (i / puntas) * Math.PI * 2;
    const m = ((i - 0.5) / puntas) * Math.PI * 2;
    d += ` Q${f1(cx + Math.cos(m) * r * 1.3)} ${f1(cy + Math.sin(m) * r * 1.3)} ${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)}`;
  }
  return d + " Z";
}

function hebras(cx, cy, r, color) {
  const d = [0.3, 1.6, 2.9, 4.2, 5.4].map((a) => `M${f1(cx + Math.cos(a) * r * 0.25)} ${f1(cy + Math.sin(a) * r * 0.25)} Q${f1(cx + Math.cos(a + 0.5) * r * 0.7)} ${f1(cy + Math.sin(a + 0.5) * r * 0.7)} ${f1(cx + Math.cos(a + 0.2) * r * 1.05)} ${f1(cy + Math.sin(a + 0.2) * r * 1.05)}`).join(" ");
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
}

const BRIM = [[42, 104], [120, 64], [198, 104]];
const sube = (k) => BRIM.map(([x, y]) => [x, y - k]);
const ROJO = "#e0453f";
const LANA = { turquesa: "#17a6a3", amarillo: "#ffc93c", crema: "#fff6e5", rosa: "#f2577e", verde: "#43b05c", brillo: "#ff9d93" };
export const CHULLO = { y: 44, largo: 34, ancho: 42, ancla: 0.8 };
const pt = ([x, y]) => `${f1(x)} ${f1(y)}`;

export function ejeChullo(dobla = 0, hasta = 1) {
  const N = 24;
  const fin = Math.round(hasta * N);
  const { y: y0, largo: L, ancho: W } = CHULLO;
  const eje = [];
  let x = 120;
  let y = y0;
  for (let i = 0; i <= fin; i++) {
    if (i) {
      const m = (dobla * ((i - 0.5) / N) ** 2 * Math.PI) / 180;
      x += (Math.sin(m) * L) / N;
      y -= (Math.cos(m) * L) / N;
    }
    const u = i / N;
    eje.push({ x, y, u, a: (dobla * u * u * Math.PI) / 180, w: W * (1 - u) * (1 + 0.55 * u) });
  }
  return eje;
}

export function anclaChullo(dobla = 0) {
  const p = ejeChullo(dobla, CHULLO.ancla).pop();
  return { x: p.x, y: p.y, giro: dobla * CHULLO.ancla * CHULLO.ancla };
}

const lado = (p, k) => [p.x + Math.cos(p.a) * p.w * k, p.y + Math.sin(p.a) * p.w * k];
const costados = () => {
  const x = 1.225 * CHULLO.ancho;
  const y = f1(CHULLO.y + 0.5 * CHULLO.largo);
  return { subida: `M42 104 C38 82 ${f1(120 - x)} ${y}`, bajada: `C${f1(120 + x)} ${y} 202 82 198 104` };
};

export function formaChullo(dobla = 0) {
  const eje = ejeChullo(dobla);
  const N = eje.length - 1;
  const { subida, bajada } = costados();
  const izq = eje.map((p) => lado(p, -1));
  const der = eje.map((p) => lado(p, 1));
  const linea = (pts) => pts.map((p) => " L" + pt(p)).join("");
  const d = `${subida} ${pt(izq[0])}${linea(izq.slice(1))}${linea(der.slice(0, -1).reverse())} ${bajada} Q120 64 42 104 Z`;
  const k = Math.round(0.9 * N);
  const dentro = eje.slice(0, k + 1).map((p) => lado(p, 0.68));
  const i0 = dentro[0];
  const sombra = `M182.4 96.8 C188 80 ${f1(i0[0] + 7)} ${f1(i0[1] + 17)} ${pt(i0)}${linea(dentro.slice(1))}${linea(der.slice(0, k + 1).reverse())} ${bajada} Z`;
  const brillo = "M" + eje.filter((p) => p.u >= 0.05 && p.u <= 0.55).map((p) => pt(lado(p, -0.62))).join(" L");
  return { d, sombra, brillo };
}

function domoChullo() {
  const { subida, bajada } = costados();
  const { y, ancho: W } = CHULLO;
  return `${subida} ${120 - W} ${y} L${120 + W} ${y} ${bajada} Q120 64 42 104 Z`;
}

function figuras([a, b, c], n, forma, t0, t1) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const t = t0 + ((t1 - t0) * i) / Math.max(1, n - 1);
    const [x, y] = qp(a, b, c, t);
    const [dx, dy] = qd(a, b, c, t);
    const l = Math.hypot(dx, dy) || 1;
    const co = dx / l;
    const si = dy / l;
    d += "M" + forma(i).map(([px, py]) => `${f1(x + px * co - py * si)} ${f1(y + px * si + py * co)}`).join(" L") + " Z ";
  }
  return d;
}

const rombo = (r) => [[0, -r], [0.8 * r, 0], [0, r], [-0.8 * r, 0]];
const chakana = (s) => [[-1, -3], [1, -3], [1, -2], [2, -2], [2, -1], [3, -1], [3, 1], [2, 1], [2, 2], [1, 2], [1, 3], [-1, 3], [-1, 2], [-2, 2], [-2, 1], [-3, 1], [-3, -1], [-2, -1], [-2, -2], [-1, -2]].map(([x, y]) => [(x * s) / 3, (y * s) / 3]);

function pomponAndino(cx, cy, r, colores, borde = 3) {
  const n = colores.length - 1;
  const bultos = colores.slice(1).map((color, i) => {
    const a = -Math.PI / 2 + 0.5 + (i * 2 * Math.PI) / n;
    return [cx + Math.cos(a) * r * 0.46, cy + Math.sin(a) * r * 0.46, r * 0.6, color];
  });
  bultos.push([cx - r * 0.08, cy - r * 0.1, r * 0.52, colores[0]]);
  const forma = ([x, y, rr]) => pompon(x, y, rr, 7);
  return bultos.map((b) => `<path d="${forma(b)}" fill="${T}" stroke="${T}" stroke-width="${borde * 2}" stroke-linejoin="round"/>`).join("")
    + bultos.map((b) => `<path d="${forma(b)}" fill="${b[3]}"/>`).join("");
}

function trenza(x, y, l) {
  const colores = [LANA.amarillo, ROJO, LANA.turquesa, LANA.amarillo];
  let d = "";
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1;
    const cx = f1(x + s * 1.3);
    const cy = f1(y + 3.5 + i * 5.6);
    d += `<ellipse cx="${cx}" cy="${cy}" rx="3.7" ry="5" transform="rotate(${s * 30} ${cx} ${cy})" fill="${colores[i]}" stroke="${T}" stroke-width="2.2"/>`;
  }
  return `<g data-h="cuerda-${l}" data-p="${x} ${y}">${d}
        ${pomponAndino(x, y + 30, 7.6, [LANA.amarillo, ROJO, LANA.turquesa, LANA.rosa], 2.4)}</g>`;
}

const LLAMA = [[-7, 2.5], [-7, 1], [-5.5, 1], [2.6, 1], [2.6, -7.2], [3.2, -10.6], [3.9, -7.9], [4.6, -10.6], [5.3, -7.6], [7.4, -7.4], [8.4, -6.2], [7.6, -5], [5.6, -5.1],
  [5.6, 3], [5, 5.8], [3.9, 6.6], [3.9, 10.6], [2.3, 10.6], [2.3, 7], [-3, 7], [-3, 10.6], [-4.6, 10.6], [-4.6, 6.4], [-6.5, 5], [-7, 2.5]];

function llama(cx, cy, k, espejo) {
  return "M" + LLAMA.map(([x, y]) => `${f1(cx + (espejo ? -x : x) * k)} ${f1(cy + y * k)}`).join(" L") + " Z";
}

function solapa(l, n) {
  const m = (x) => (l === "d" ? 240 - x : x);
  const d = `M${m(41)} 96 C${m(31)} 120 ${m(32)} 150 ${m(44)} 172 Q${m(49.5)} 180 ${m(55)} 171 C${m(59)} 149 ${m(58)} 118 ${m(63)} 90 Z`;
  const zig = [28, 32, 36, 40, 44, 48, 52, 56, 60, 64].map((x, i) => `${m(x)} ${i % 2 ? 151 : 155.5}`).join(" L");
  return `<g data-h="solapa-${l}" data-p="${m(50)} 100">
      <defs><clipPath id="yf${n}${l}"><path d="${d}"/></clipPath></defs>
      <path d="${d}" fill="${ROJO}"/>
      <g clip-path="url(#yf${n}${l})">
        <path d="M${m(20)} 141 H${m(70)} V190 H${m(20)} Z" fill="${LANA.turquesa}"/>
        <path d="M${m(20)} 140.5 H${m(70)}" stroke="${LANA.amarillo}" stroke-width="3"/>
        <path d="M${zig}" fill="none" stroke="${LANA.crema}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="${llama(m(45.2), 119.5, 0.95, l === "d")}" fill="${LANA.crema}"/>
      </g>
      <path d="${d}" fill="none" ${B}/>
      ${trenza(m(49.5), 176, l)}
    </g>`;
}

function chullo(n) {
  const f = formaChullo(0);
  const a = anclaChullo(0);
  return `<g class="y-chullo" data-h="gorro" data-p="120 90">
      <defs><clipPath id="yh${n}"><path d="${domoChullo()}"/></clipPath></defs>
      ${solapa("i", n)}${solapa("d", n)}
      <path class="y-chullo-f" d="${f.d}" fill="${ROJO}"/>
      <g clip-path="url(#yh${n})">
        <path d="${curva(BRIM)} L198 91 Q120 51 42 91 Z" fill="${LANA.turquesa}"/>
        <path d="${zigzag(sube(6.5), 17, 2.8)}" fill="none" stroke="${LANA.amarillo}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="${curva(sube(16))} L198 73 Q120 33 42 73 Z" fill="${LANA.crema}"/>
        <path d="${figuras(sube(23.5), 9, (i) => (i % 2 ? chakana(6) : rombo(6.4)), 0.04, 0.96)}" fill="${ROJO}"/>
        <path d="${figuras(sube(23.5), 9, (i) => (i % 2 ? rombo(1.6) : rombo(2.6)), 0.04, 0.96)}" fill="${LANA.turquesa}"/>
        <path d="${figuras(sube(36), 11, () => rombo(2.2), 0.12, 0.88)}" fill="${LANA.crema}"/>
      </g>
      <path class="y-chullo-s" d="${f.sombra}" fill="${T}" opacity=".12"/>
      <path class="y-chullo-l" d="${f.brillo}" fill="none" stroke="${LANA.brillo}" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>
      <path class="y-chullo-b" d="${f.d}" fill="none" ${B}/>
      <g data-h="punta" data-p="120 ${CHULLO.y}"></g>
      <g data-h="borla" data-p="${f1(a.x)} ${f1(a.y)}">${pomponAndino(120, 11, 12, [LANA.amarillo, LANA.turquesa, LANA.rosa, ROJO, LANA.verde], 3)}</g>
    </g>`;
}

function mezcla(p, q, k) {
  return p.map((a, i) => [a[0] + (q[i][0] - a[0]) * k, a[1] + (q[i][1] - a[1]) * k]);
}

function bufanda() {
  const arriba = [[28, 157], [120, 192], [212, 157]];
  const abajo = [[30, 177], [120, 238], [210, 177]];
  const raya = (t, color, ancho) => {
    const [x1, y1] = qp(...arriba, t);
    const [x2, y2] = qp(...abajo, t);
    return `<path d="M${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)}" stroke="${color}" stroke-width="${ancho}"/>`;
  };
  const banda = `${curva(arriba)} Q216 167 210 177 ${curva(abajo.slice().reverse()).replace(/^M[^Q]+/, "")} Q22 167 28 157 Z`;
  return `<g class="y-bufanda">
      <path d="${banda}" fill="#17a6a3"/>
      <path d="${curva(mezcla(arriba, abajo, 0.68))} L210 177 ${curva(abajo.slice().reverse()).replace(/^M[^Q]+/, "")} Z" fill="#0e7c7a" opacity=".5"/>
      <path d="${curva(mezcla(arriba, abajo, 0.34))} M${curva(mezcla(arriba, abajo, 0.66)).slice(1)}" fill="none" stroke="#12908d" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/>
      ${[0.15, 0.29, 0.71, 0.85].map((t) => raya(t, "#ffc93c", 5.5) + raya(t + 0.035, ROJO, 2.6)).join("")}
      <path d="${curva(mezcla(arriba, abajo, 0.1))}" fill="none" stroke="#7fe0db" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
      <path d="${banda}" fill="none" ${B}/>
      <path d="M128 204 C122 218 118 230 116 240 Q124 246 134 240 C137 230 139 218 141 207 Z" fill="#0e9794" ${B}/>
      <g data-h="bufanda-punta" data-p="150 202">
        <path d="M142 204 C140 220 139 234 139 248 Q151 254 165 248 C163 234 161 220 159 204 Z" fill="#17a6a3" ${B}/>
        <path d="M141 235 Q152 239 163 235" fill="none" stroke="#ffc93c" stroke-width="4.5"/>
        <path d="M141 241 Q152 245 164 241" fill="none" stroke="${ROJO}" stroke-width="2.5"/>
        <path d="M143 251 l-1 6 M148 252 l0 6 M153 253 l0 6 M158 252 l1 6 M163 250 l1 6" stroke="#ffc93c" stroke-width="2.6" stroke-linecap="round"/>
      </g>
      <path d="M136 190 C146 181 162 185 164 197 C165 208 151 215 141 209 C133 205 131 196 136 190 Z" fill="#17a6a3" ${B}/>
      <path d="M141 193 Q150 199 157 195 M142 204 Q150 206 156 203" fill="none" stroke="#0e7c7a" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M140 191 Q146 186 153 187" fill="none" stroke="#7fe0db" stroke-width="2.2" stroke-linecap="round"/>
    </g>`;
}

function mono() {
  return `<g class="y-mono" data-h="mono" data-p="120 184"><g transform="translate(120 184) scale(1.18) translate(-120 -184)">
      <path d="M118 182 C106 168 90 170 90 184 C90 198 106 200 118 186 Z" fill="${ROJO}" ${B}/>
      <path d="M122 182 C134 168 150 170 150 184 C150 198 134 200 122 186 Z" fill="${ROJO}" ${B}/>
      <path d="M104 178 Q109 184 104 191 M136 178 Q131 184 136 191" fill="none" stroke="#b8332e" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="98" cy="181" r="2.4" fill="#fff6e5"/><circle cx="101" cy="190" r="2" fill="#fff6e5"/><circle cx="142" cy="181" r="2.4" fill="#fff6e5"/><circle cx="139" cy="190" r="2" fill="#fff6e5"/>
      <rect x="113" y="176" width="14" height="16" rx="4.5" fill="#c73a35" ${B}/>
    </g></g>`;
}

function capaAtras() {
  const panel = (l, s) => {
    const m = (x) => (s < 0 ? 240 - x : x);
    return `<g data-h="capa-${l}" data-p="${m(84)} 152">
        <path d="M${m(86)} 148 C${m(50)} 156 ${m(14)} 204 ${m(-6)} 256 Q${m(24)} 268 ${m(54)} 260 Q${m(80)} 270 ${m(108)} 261 L${m(110)} 160 Z" fill="#c9302c" ${B}/>
        <path d="M${m(-1)} 250 Q${m(26)} 261 ${m(54)} 253 Q${m(80)} 263 ${m(106)} 254" fill="none" stroke="#ffc93c" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M${m(66)} 166 C${m(44)} 190 ${m(26)} 220 ${m(16)} 244" fill="none" stroke="#a32622" stroke-width="3.2" stroke-linecap="round" opacity=".75"/>
        <path d="M${m(84)} 170 C${m(72)} 196 ${m(62)} 224 ${m(58)} 248" fill="none" stroke="#a32622" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      </g>`;
  };
  return `<g class="y-capa"><g data-h="cuerpo" data-p="120 248">${panel("i", 1)}${panel("d", -1)}</g></g>`;
}

function esponjoso([a, b, c], bultos, amp, t0 = 0, t1 = 1) {
  let d = "";
  for (let i = 1; i <= bultos; i++) {
    const tm = t0 + ((t1 - t0) * (i - 0.5)) / bultos;
    const t = t0 + ((t1 - t0) * i) / bultos;
    const [mx, my] = qp(a, b, c, tm);
    const [dx, dy] = qd(a, b, c, tm);
    const l = Math.hypot(dx, dy) || 1;
    const [x, y] = qp(a, b, c, t);
    d += ` Q${f1(mx - (dy / l) * amp)} ${f1(my + (dx / l) * amp)} ${f1(x)} ${f1(y)}`;
  }
  return d;
}

function capaFrente() {
  const arriba = [[28, 157], [120, 190], [212, 157]];
  const abajo = [[210, 178], [120, 224], [30, 178]];
  const piel = `M28 157 Q120 190 212 157 Q220 168 210 178${esponjoso(abajo, 13, 7)} Q20 168 28 157 Z`;
  const motas = [[50, 176], [74, 188], [100, 197], [140, 197], [166, 188], [190, 176], [62, 168], [178, 168]]
    .map(([x, y]) => `M${x} ${y} q-2 5 0 9 M${x - 3} ${y + 1} l-2 3 M${x + 3} ${y + 1} l2 3`).join(" ");
  return `<g class="y-capa">
      <path d="${piel}" fill="#fffaf2"/>
      <path d="${curva(mezcla(arriba, [[30, 178], [120, 224], [210, 178]], 0.62))} L210 178${esponjoso(abajo, 13, 7)} Z" fill="#e9dfcf" opacity=".7"/>
      <path d="${motas}" fill="none" stroke="${T}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${piel}" fill="none" ${B}/>
      <circle cx="120" cy="198" r="9" fill="#ffc93c" stroke="${T}" stroke-width="3"/>
      <path d="M120 192 L124 198 L120 204 L116 198 Z" fill="${ROJO}" stroke="${T}" stroke-width="1.8" stroke-linejoin="round"/>
    </g>`;
}

function corona(n) {
  const cuerpo = "M80 64 L72 28 L97 46 L120 14 L143 46 L168 28 L160 64 Q120 54 80 64 Z";
  return `<g class="y-corona" data-h="corona" data-p="120 62">
      <defs><linearGradient id="yk${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#ffc93c"/><stop offset="1" stop-color="#f0a821"/></linearGradient></defs>
      <path d="${cuerpo}" fill="url(#yk${n})"/>
      <path d="M80 64 Q120 54 160 64 L162 52 Q120 42 78 52 Z" fill="#f0a821"/>
      <path d="M84 36 L96 47 M120 22 L120 40 M156 36 L144 47" stroke="#fff3c4" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      <path d="${cuerpo}" fill="none" ${B}/>
      <path d="M78 52 Q120 42 162 52" fill="none" stroke="${T}" stroke-width="3"/>
      <circle cx="72" cy="27" r="4.8" fill="#ffe08a" stroke="${T}" stroke-width="2.8"/><circle cx="120" cy="13" r="5.2" fill="#ffe08a" stroke="${T}" stroke-width="2.8"/><circle cx="168" cy="27" r="4.8" fill="#ffe08a" stroke="${T}" stroke-width="2.8"/>
      <path d="M120 44 L127 51 L120 58 L113 51 Z" fill="${ROJO}" stroke="${T}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="98" cy="54" r="4" fill="#17a6a3" stroke="${T}" stroke-width="2.4"/><circle cx="142" cy="54" r="4" fill="#17a6a3" stroke="${T}" stroke-width="2.4"/>
      <circle cx="118" cy="49" r="1.6" fill="#fff"/>
    </g>`;
}

const MARCO = "#e8504f";

function arco(cx, cy, r, a0, a1) {
  const p = (a) => `${f1(cx + Math.cos((a * Math.PI) / 180) * r)} ${f1(cy + Math.sin((a * Math.PI) / 180) * r)}`;
  return `M${p(a0)} A${r} ${r} 0 0 1 ${p(a1)}`;
}

function lentes() {
  const aro = (l, capa) => {
    const [cx, cy] = OJOS[l];
    const s = l === "i" ? -1 : 1;
    const brazo = `M${cx + s * 31} ${cy - 7} L${cx + s * 45} ${cy - 15}`;
    const pieza = capa === "borde"
      ? `<circle cx="${cx}" cy="${cy}" r="32" fill="none" stroke="${T}" stroke-width="8"/><path d="${brazo}" stroke="${T}" stroke-width="8" stroke-linecap="round"/>`
      : `<circle cx="${cx}" cy="${cy}" r="32" fill="rgba(255,255,255,.1)" stroke="${MARCO}" stroke-width="5"/>
        <path d="${brazo}" stroke="${MARCO}" stroke-width="4.5" stroke-linecap="round"/>
        <path d="${arco(cx, cy, 32, 196, 244)}" fill="none" stroke="#ffb3ad" stroke-width="1.8" stroke-linecap="round"/>`;
    return pieza;
  };
  return `<g class="y-lentes">${aro("i", "borde")}${aro("d", "borde")}${aro("i", "color")}${aro("d", "color")}</g>`;
}

function sombrero() {
  const copa = "M64 72 C62 44 86 26 120 26 C154 26 178 44 176 72 Z";
  const ala = "M24 74 C34 58 78 54 120 54 C162 54 206 58 216 74 C208 88 164 90 120 88 C76 90 32 88 24 74 Z";
  return `<g class="y-sombrero" data-h="sombrero" data-p="120 70">
      <path d="${ala}" fill="#c9a764" ${B}/>
      <path d="M34 72 C48 62 84 60 120 60 C156 60 192 62 206 72" fill="none" stroke="#a8874a" stroke-width="3" stroke-linecap="round"/>
      <path d="${copa}" fill="#ddbd7e" ${B}/>
      <path d="M86 34 C76 42 72 54 72 66" fill="none" stroke="#f2dcab" stroke-width="5" stroke-linecap="round"/>
      <path d="M120 30 C120 40 118 50 116 60" fill="none" stroke="#b8955a" stroke-width="3" stroke-linecap="round"/>
      <path d="M64 72 L176 72 L175 60 C150 56 90 56 65 60 Z" fill="#6b4129" ${B}/>
      <path d="M148 58 L156 62 L152 70 L144 66 Z" fill="#ffc93c" stroke="${T}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M24 74 C32 88 76 90 120 88 C164 90 208 88 216 74" fill="none" ${B}/>
    </g>`;
}

function birrete() {
  return `<g class="y-birrete">
      <path d="M78 70 C80 50 98 42 120 42 C142 42 160 50 162 70 Q120 60 78 70 Z" fill="#2b2f3d" ${B}/>
      <path d="M120 16 L180 36 L120 56 L60 36 Z" fill="#363c50" ${B}/>
      <path d="M68 36 L120 19 L172 36" fill="none" stroke="#565d76" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M120 36 Q146 37 168 40" fill="none" stroke="#ffc93c" stroke-width="3" stroke-linecap="round"/>
      <circle cx="120" cy="36" r="4.2" fill="#ffc93c" stroke="${T}" stroke-width="2.4"/>
      <g data-h="borla-b" data-p="168 40">
        <path d="M168 40 L170 66" stroke="#ffc93c" stroke-width="3" stroke-linecap="round"/>
        <path d="M164 64 L176 64 L178 80 L162 80 Z" fill="#ffc93c" stroke="${T}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M166 70 L165 79 M170 70 L170 79 M174 70 L175 79" stroke="#e0a21a" stroke-width="1.6" stroke-linecap="round"/>
      </g>
    </g>`;
}

function ala(l, f, n) {
  return `<g class="y-ala y-ala-${l}"><path class="y-ala-f" d="${f.d}" fill="url(#yw${n}${l})"/>
      <path class="y-ala-p" d="${f.plumas}" fill="none" stroke="#4a2c1a" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
      <path class="y-ala-b" d="${f.borde}" fill="#3b2416" stroke="#3b2416" stroke-width=".8" stroke-linejoin="round"/></g>`;
}

export function yachiGrupo() {
  const n = ++serieYachi;
  const ai = formaAla();
  const ad = formaAla(0, 0, 0, 1, 1, true);
  return `
<defs><clipPath id="yc${n}i"><circle cx="88" cy="120" r="28"/></clipPath><clipPath id="yc${n}d"><circle cx="152" cy="120" r="28"/></clipPath>
  ${["i", "d"].map((l) => { const f = l === "i" ? ai : ad; return `<linearGradient id="yw${n}${l}" class="y-ala-g" gradientUnits="userSpaceOnUse" x1="${f.raiz[0].toFixed(1)}" y1="${f.raiz[1].toFixed(1)}" x2="${f.punta[0].toFixed(1)}" y2="${f.punta[1].toFixed(1)}"><stop offset="0" stop-color="#8a5a3c"/><stop offset=".42" stop-color="#7d4e33"/><stop offset="1" stop-color="#5a3521"/></linearGradient>`; }).join("")}</defs>
<g class="y-salto">
  <g data-h="sombra" data-p="120 254"><ellipse class="y-sombra" cx="120" cy="254" rx="62" ry="8" fill="${T}" opacity=".13"/></g>
  <g data-h="raiz" data-p="120 250">
  ${capaAtras()}
  <g class="y-borde" fill="${T}" stroke="${T}" stroke-width="9" stroke-linejoin="round">
    <g data-h="cola" data-p="120 236"><path d="${Y_COLA}"/></g>
    <g data-h="cuerpo" data-p="120 248">
      <path d="${Y_TRONCO}"/>
      <g data-h="cabeza" data-p="120 170">
        <g class="y-orejas"><g data-h="oreja-i" data-p="84 86"><path d="${Y_OREJA_I}"/></g><g data-h="oreja-d" data-p="156 86"><path d="${Y_OREJA_D}"/></g></g>
        <path d="${Y_CABEZA}"/>
      </g>
      <g class="y-ala y-ala-i"><path class="y-ala-s" d="${ai.d}"/></g>
      <g class="y-ala y-ala-d"><path class="y-ala-s" d="${ad.d}"/></g>
    </g>
  </g>
  <g data-h="cola" data-p="120 236">
    <path d="${Y_COLA}" fill="#6b4129"/>
    <path d="M110 250 L120 265 L130 250" fill="none" stroke="#4a2c1a" stroke-width="2.5" stroke-linejoin="round"/>
  </g>
  <g data-h="cuerpo" data-p="120 248">
    <path d="${Y_TRONCO}" fill="#8a5a3c"/>
    <path d="M40 190 C52 230 96 244 120 244 C146 244 190 230 200 190 C184 224 150 234 120 234 C90 234 56 224 40 190 Z" fill="#6b4129" opacity=".5"/>
    <ellipse cx="120" cy="198" rx="50" ry="41" fill="#ffe7c2"/>
    <path d="M91 181 q8 9 16 0 M113 181 q8 9 16 0 M135 181 q8 9 16 0 M80 198 q8 9 16 0 M102 198 q8 9 16 0 M124 198 q8 9 16 0 M146 198 q8 9 16 0 M91 215 q8 9 16 0 M113 215 q8 9 16 0 M135 215 q8 9 16 0" fill="none" stroke="#e9bf85" stroke-width="3.5" stroke-linecap="round"/>
    ${ala("i", ai, n)}${ala("d", ad, n)}
    ${capaFrente()}${bufanda()}${mono()}
    <g data-h="cabeza" data-p="120 170">
      <g class="y-orejas">
        <g data-h="oreja-i" data-p="84 86"><path d="${Y_OREJA_I}" fill="#8a5a3c"/><path d="M68 82 Q58 62 58 46 Q74 52 88 68 Z" fill="#6b4129"/></g>
        <g data-h="oreja-d" data-p="156 86"><path d="${Y_OREJA_D}" fill="#8a5a3c"/><path d="M172 82 Q182 62 182 46 Q166 52 152 68 Z" fill="#6b4129"/></g>
      </g>
      <path d="${Y_CABEZA}" fill="#8a5a3c"/>
      <g data-h="cara" data-p="120 120">
        <path d="M108 64 l6 7 l6 -7 M92 74 l5 6 l5 -6 M128 74 l5 6 l5 -6" fill="none" stroke="#6b4129" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M120 88 C102 68 58 72 46 110 C38 142 60 168 92 166 C106 165 116 158 120 150 C124 158 134 165 148 166 C180 168 202 142 194 110 C182 72 138 68 120 88 Z" fill="#e3b888"/>
        <path d="M120 88 C102 68 58 72 46 110 C44 118 44 126 45 132 C52 100 86 84 120 98 C154 84 188 100 195 132 C196 126 196 118 194 110 C182 72 138 68 120 88 Z" fill="#edc99c"/>
        <g data-h="mejillas" data-p="120 156"><circle cx="64" cy="156" r="8.5" fill="#ff8a80" opacity=".55"/><circle cx="176" cy="156" r="8.5" fill="#ff8a80" opacity=".55"/></g>
        <g class="y-ojos">${ojo("i", n)}${ojo("d", n)}</g>
        <g class="y-ojos-feliz" data-h="ojos-feliz" data-p="120 116" fill="none" stroke="${T}" stroke-width="6" stroke-linecap="round">
          <path d="M62 126 Q88 94 114 126"/><path d="M126 126 Q152 94 178 126"/>
        </g>
        <g class="y-ojos-sueno" fill="none" stroke="${T}" stroke-width="6" stroke-linecap="round">
          <path d="M64 116 Q88 136 112 116"/><path d="M128 116 Q152 136 176 116"/>
        </g>
        <g class="y-boca">
          <path class="y-boca-in" d="${bocaInterior(0, 1)}" fill="#5c2018"/>
          <ellipse class="y-lengua" cx="120" cy="150" rx="5.5" ry="0" fill="#ff7d8c"/>
          <g data-h="mandibula" data-p="120 152"><path class="y-pico-bajo" d="M110 152 Q120 172 130 152 Z" fill="#e58a00" stroke="${T}" stroke-width="3" stroke-linejoin="round"/></g>
          <g data-h="pico" data-p="120 150"><path class="y-pico" d="M106 143 Q120 131 134 143 L120 165 Z" fill="#ffb627" stroke="${T}" stroke-width="3.5" stroke-linejoin="round"/>
            <path d="M113 141 Q120 136 127 141" fill="none" stroke="#fff3c4" stroke-width="2.5" stroke-linecap="round" opacity=".8"/></g>
        </g>
      </g>
    </g>
    <g data-h="cabeza" data-p="120 170">
      <g data-h="cara" data-p="120 120">${lentes()}</g>
      ${corona(n)}${birrete()}${sombrero()}${chullo(n)}
    </g>
  </g>
  <g data-h="pata-i" data-p="95 250"><path d="M78 250 c0 -16 11 -16 11 0 c0 -16 11 -16 11 0 c0 -16 11 -16 11 0 z" fill="#ffb627" stroke="${T}" stroke-width="3.5" stroke-linejoin="round"/></g>
  <g data-h="pata-d" data-p="145 250"><path d="M129 250 c0 -16 11 -16 11 0 c0 -16 11 -16 11 0 c0 -16 11 -16 11 0 z" fill="#ffb627" stroke="${T}" stroke-width="3.5" stroke-linejoin="round"/></g>
  </g>
</g>`;
}

export function yachi(clases = "") {
  return `<span class="yachi ${clases}"><svg viewBox="0 0 240 270" aria-hidden="true">${yachiGrupo()}</svg></span>`;
}

export function colinas() {
  return `<svg class="colinas" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 70 C200 10 420 30 620 66 C820 102 1020 30 1200 60 L1200 160 L0 160 Z" fill="#dff2d4"/>
  <path d="M0 116 C220 70 430 96 640 116 C840 136 1040 96 1200 116 L1200 160 L0 160 Z" fill="#c6e9bd"/></svg>`;
}

const AVATARES = {
  sol: ["#fff1c2", `<path d="M24 3v6M24 39v6M3 24h6M39 24h6M9.2 9.2l4.2 4.2M34.6 34.6l4.2 4.2M9.2 38.8l4.2-4.2M34.6 13.4l4.2-4.2" fill="none"/><circle cx="24" cy="24" r="10.5" fill="#ffc93c"/>`],
  luna: ["#39417c", `<path d="M30 8 A17 17 0 1 0 40 30 A13 13 0 0 1 30 8 Z" fill="#ffe08a"/>`],
  estrella: ["#dff1ff", `<path d="M24 5 L29.6 17 L42.6 18.6 L33 27.6 L35.6 40.6 L24 34.2 L12.4 40.6 L15 27.6 L5.4 18.6 L18.4 17 Z" fill="#ffc93c"/>`],
  flor: ["#ffe1e6", `<g fill="#e8504f"><circle cx="24" cy="12" r="7"/><circle cx="35.4" cy="20.3" r="7"/><circle cx="31" cy="33.7" r="7"/><circle cx="17" cy="33.7" r="7"/><circle cx="12.6" cy="20.3" r="7"/></g><circle cx="24" cy="24" r="6" fill="#ffc93c"/>`],
  montana: ["#d4eefb", `<path d="M4 40 L19 14 L28 28 L33 21 L44 40 Z" fill="#8ea8ec"/><path d="M19 14 L14.4 22 L18 20.4 L20.6 23.6 L23.4 20.8 Z" fill="#fff"/>`],
  hoja: ["#e2f6dc", `<path d="M8 40 C6 20 20 6 42 6 C42 28 28 42 8 40 Z" fill="#3fae6a"/><path d="M8 40 C18 30 26 22 36 12" fill="none"/>`],
  corazon: ["#ffe9d6", `<path d="M24 41 C8 30 4 21 7 14 C10 6 20 6 24 14 C28 6 38 6 41 14 C44 21 40 30 24 41 Z" fill="#e8504f"/>`],
  nube: ["#bfe6fb", `<path d="M13 36 C5 36 4 25 12 24 C11 15 23 11 27 19 C33 14 42 19 39 27 C45 28 44 36 37 36 Z" fill="#fff"/>`],
};
export const NOMBRES_AVATAR = Object.keys(AVATARES);

export function avatar(nombre, clase = "") {
  const [fondoColor, dibujo] = AVATARES[nombre] || AVATARES.sol;
  return `<span class="avatar ${clase}" style="background:${fondoColor}"><svg viewBox="0 0 48 48" aria-hidden="true" stroke="${T}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${dibujo}</svg></span>`;
}

const ICONOS = {
  repetir: `<path d="M19.5 8 A8 8 0 0 0 5 9.5 M4.5 16 A8 8 0 0 0 19 14.5" fill="none"/><path d="M5 4.5 V9.5 H10 M19 19.5 V14.5 H14" fill="none"/>`,
  pista: `<path d="M9 17 H15 V15 C17.6 13.4 19 11.4 19 9 C19 5.4 15.9 3 12 3 C8.1 3 5 5.4 5 9 C5 11.4 6.4 13.4 9 15 Z" fill="#ffc93c"/><path d="M9.5 20.5 H14.5" fill="none"/>`,
  fuerte: `<path d="M9 17 H15 V15 C17.6 13.4 19 11.4 19 9 C19 5.4 15.9 3 12 3 C8.1 3 5 5.4 5 9 C5 11.4 6.4 13.4 9 15 Z" fill="#ffc93c"/><path d="M9.5 20.5 H14.5 M12 6.5 V11 M9.8 8.8 H14.2" fill="none"/>`,
  dos: `<rect x="2.5" y="6" width="8" height="12" rx="2" fill="#fff6e5"/><rect x="13.5" y="6" width="8" height="12" rx="2" fill="#ffc93c"/>`,
  mostrar: `<path d="M2 12 C5 6.5 19 6.5 22 12 C19 17.5 5 17.5 2 12 Z" fill="#fff6e5"/><circle cx="12" cy="12" r="3.2" fill="${T}"/>`,
  ok: `<path d="M4.5 12.5 L10 18 L19.5 6.5" fill="none"/>`,
  sol: `<circle cx="12" cy="12" r="4.6" fill="#ffc93c"/><path d="M12 2.5 V4.6 M12 19.4 V21.5 M2.5 12 H4.6 M19.4 12 H21.5 M5.3 5.3 L6.8 6.8 M17.2 17.2 L18.7 18.7 M5.3 18.7 L6.8 17.2 M17.2 6.8 L18.7 5.3" fill="none"/>`,
  mano: `<path d="M9 21 C7 19 5 16.5 4.2 14.8 C3.6 13.6 4.8 12.6 5.9 13.4 L8 15 V5.2 C8 4 9.9 4 9.9 5.2 V11 V9.6 C9.9 8.4 11.8 8.4 11.8 9.6 V11 V10.2 C11.8 9 13.7 9 13.7 10.2 V11.4 V10.9 C13.7 9.7 15.6 9.7 15.6 10.9 V16 C15.6 18.6 14.6 20 13.6 21 Z" fill="#fff"/>`,
  basura: `<path d="M5 7 H19 M9 7 V4 H15 V7" fill="none"/><path d="M6.5 7 L7.5 20.5 H16.5 L17.5 7 Z" fill="#fff6e5"/>`,
  descargar: `<path d="M12 3.5 V15 M7 10.5 L12 15.5 L17 10.5 M4.5 20 H19.5" fill="none"/>`,
  subir: `<path d="M12 15.5 V4 M7 9 L12 4 L17 9 M4.5 20 H19.5" fill="none"/>`,
  editar: `<path d="M4 20 L5 15.5 L16 4.5 L19.5 8 L8.5 19 Z" fill="#ffc93c"/>`,
  reloj: `<circle cx="12" cy="12" r="9" fill="#fff6e5"/><path d="M12 7 V12 L15.5 14" fill="none"/>`,
  grafico: `<path d="M4 20 V4 M4 20 H20" fill="none"/><rect x="7" y="11" width="3.2" height="6.5" fill="#ffc93c"/><rect x="12" y="7" width="3.2" height="10.5" fill="#17a6a3"/><rect x="17" y="13" width="3.2" height="4.5" fill="#e8504f"/>`,
  ajustes: `<circle cx="12" cy="12" r="3.2" fill="#fff6e5"/><path d="M12 2.5 V5 M12 19 V21.5 M2.5 12 H5 M19 12 H21.5 M5.3 5.3 L7.1 7.1 M16.9 16.9 L18.7 18.7 M5.3 18.7 L7.1 16.9 M16.9 7.1 L18.7 5.3" fill="none"/>`,
  diploma: `<rect x="3" y="4" width="18" height="13" rx="2" fill="#fff6e5"/><path d="M7 8.5 H17 M7 12 H13" fill="none"/><circle cx="16.5" cy="16.5" r="3.2" fill="#ffc93c"/>`,
  flecha: `<path d="M14 5 L21 12 L14 19 M21 12 H3" fill="none"/>`,
  mapa: `<path d="M3 6.5 L8.5 4 L15.5 7 L21 4.5 V17.5 L15.5 20 L8.5 17 L3 19.5 Z" fill="#fff6e5"/><path d="M8.5 4 V17 M15.5 7 V20" fill="none"/>`,
  casa: `<path d="M3 11 L12 3 L21 11" fill="none"/><path d="M5.5 10 V20 H18.5 V10" fill="#fff6e5"/><path d="M10 20 v-6 h4 v6" fill="#ffc93c"/>`,
  album: `<path d="M3 5 C6 3.5 9.5 3.8 12 5.8 C14.5 3.8 18 3.5 21 5 V19 C18 17.6 14.5 17.9 12 19.8 C9.5 17.9 6 17.6 3 19 Z" fill="#ffc93c"/><path d="M12 5.8 V19.8"/>`,
  sonido: `<path d="M4 9 H8 L13 5 V19 L8 15 H4 Z" fill="#fff6e5"/><path d="M16.5 9 C18 10.5 18 13.5 16.5 15 M19 6.5 C22 9.5 22 14.5 19 17.5" fill="none"/>`,
  silencio: `<path d="M4 9 H8 L13 5 V19 L8 15 H4 Z" fill="#fff6e5"/><path d="M17 9.5 L22 14.5 M22 9.5 L17 14.5" fill="none"/>`,
  docente: `<path d="M2 9 L12 4 L22 9 L12 14 Z" fill="#ffc93c"/><path d="M6.5 11.5 V16 C9.5 18.6 14.5 18.6 17.5 16 V11.5" fill="#fff6e5"/><path d="M22 9 V15" fill="none"/>`,
  cerebro: `<path d="M9 4 C6 4 4.5 6.2 5 8.4 C3 9.6 3 12.8 5 14 C4.8 16.6 6.8 18.6 9.4 18 C10 19.6 12 20 12 18 V6 C12 4.6 10.6 4 9 4 Z M15 4 C18 4 19.5 6.2 19 8.4 C21 9.6 21 12.8 19 14 C19.2 16.6 17.2 18.6 14.6 18 C14 19.6 12 20 12 18 V6 C12 4.6 13.4 4 15 4 Z" fill="#ffb7c5"/>`,
  jugar: `<path d="M7 4 L20 12 L7 20 Z" fill="${T}"/>`,
  ayuda: `<circle cx="12" cy="12" r="9" fill="#fff6e5"/><path d="M9.2 9.4 C9.4 7 14.8 6.8 14.8 10 C14.8 12 12 12.2 12 14.4" fill="none"/><circle cx="12" cy="17.4" r=".8" fill="${T}"/>`,
  persona: `<circle cx="12" cy="8" r="4.5" fill="#fff6e5"/><path d="M3.5 21 C4 15.5 20 15.5 20.5 21 Z" fill="#ffc93c"/>`,
  volver: `<path d="M10 5 L3 12 L10 19 M3 12 H21" fill="none"/>`,
  imprimir: `<path d="M7 9 V3 H17 V9" fill="#fff6e5"/><rect x="3" y="9" width="18" height="9" rx="2" fill="#ffc93c"/><rect x="7" y="14" width="10" height="7" fill="#fff6e5"/>`,
  estrella: `<path d="M12 2.5 L14.9 8.6 L21.5 9.5 L16.7 14.1 L17.9 20.7 L12 17.5 L6.1 20.7 L7.3 14.1 L2.5 9.5 L9.1 8.6 Z" fill="#ffc93c"/>`,
  candado: `<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#ffc93c"/><path d="M8 10.5 V7.5 C8 2.8 16 2.8 16 7.5 V10.5" fill="none"/>`,
  ropa: `<path d="M8 3 L3 7 L6 10.5 L8 9 V21 H16 V9 L18 10.5 L21 7 L16 3 C15 5.4 9 5.4 8 3 Z" fill="#17a6a3"/>`,
  medalla: `<path d="M7 2 L10.5 10 M17 2 L13.5 10" fill="none"/><circle cx="12" cy="15" r="6.5" fill="#ffc93c"/><path d="M12 11.6 L13.1 13.9 L15.6 14.2 L13.8 15.9 L14.2 18.4 L12 17.2 L9.8 18.4 L10.2 15.9 L8.4 14.2 L10.9 13.9 Z" fill="#fff6e5" stroke-width="1"/>`,
  mas: `<path d="M12 5 V19 M5 12 H19" fill="none"/>`,
  cerrar: `<path d="M6 6 L18 18 M18 6 L6 18" fill="none"/>`,
};

export function icono(nombre, clase = "") {
  return `<svg class="icono ${clase}" viewBox="0 0 24 24" aria-hidden="true" stroke="${T}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONOS[nombre] || ""}</svg>`;
}

const GLIFOS = {
  primera: `<path d="M0 -15 L4.6 -5.6 L15 -4.2 L7.4 3 L9.2 13.4 L0 8.4 L-9.2 13.4 L-7.4 3 L-15 -4.2 L-4.6 -5.6 Z" fill="#fff6e5"/>`,
  animales: `<circle cx="0" cy="5" r="8" fill="#fff6e5"/><circle cx="-10" cy="-5" r="4" fill="#fff6e5"/><circle cx="-3.5" cy="-11" r="4" fill="#fff6e5"/><circle cx="3.5" cy="-11" r="4" fill="#fff6e5"/><circle cx="10" cy="-5" r="4" fill="#fff6e5"/>`,
  objetos: `<path d="M0 -14 L13 -7 V8 L0 15 L-13 8 V-7 Z" fill="#fff6e5"/><path d="M-13 -7 L0 0 L13 -7 M0 0 V15" fill="none"/>`,
  album: `<path d="M-15 -10 C-9 -13 -3 -12 0 -8 C3 -12 9 -13 15 -10 V11 C9 8 3 9 0 13 C-3 9 -9 8 -15 11 Z" fill="#fff6e5"/><path d="M0 -8 V13" fill="none"/>`,
  oro5: `<path d="M-16 0 C-8 -13 8 -13 16 0 C8 13 -8 13 -16 0 Z" fill="#fff6e5"/><circle r="6" fill="${T}"/><circle cx="2" cy="-2" r="2" fill="#fff"/>`,
  aventuras3: `<path d="M-9 14 V-14" fill="none"/><path d="M-9 -14 L13 -8 L-9 0 Z" fill="#fff6e5"/>`,
  racha3: `<path d="M2 -16 C4 -8 12 -6 10 4 C9 11 4 15 -1 15 C-8 15 -12 9 -10 2 C-9 -2 -6 -3 -6 -7 C-2 -6 0 -10 2 -16 Z" fill="#fff6e5"/>`,
  dorado: `<path d="M-15 10 L-17 -8 L-7 0 L0 -13 L7 0 L17 -8 L15 10 Z" fill="#fff6e5"/>`,
};

export function medalla(id, ganada) {
  const color = ganada ? "#ffc93c" : "#d9d2c3";
  const cinta = ganada ? ["#e8504f", "#17a6a3"] : ["#c9c2b4", "#bdb6a8"];
  return `<svg class="medalla-svg" viewBox="0 0 80 96" aria-hidden="true" stroke="${T}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M22 4 L34 40 L46 40 L34 4 Z" fill="${cinta[0]}"/><path d="M58 4 L46 40 L34 40 L46 4 Z" fill="${cinta[1]}"/>
    <circle cx="40" cy="60" r="30" fill="${color}"/><circle cx="40" cy="60" r="22" fill="none" stroke-width="2" opacity=".35"/>
    <g transform="translate(40,60)" stroke-width="2.5" opacity="${ganada ? 1 : 0.55}">${GLIFOS[id] || GLIFOS.primera}</g></svg>`;
}

export function rayos() {
  const r = Array.from({ length: 16 }, (_, i) => `<path d="M0 0 L-16 -170 L16 -170 Z" transform="rotate(${i * 22.5})"/>`).join("");
  return `<svg class="rayos-svg" viewBox="-180 -180 360 360" aria-hidden="true"><g fill="#ffe08a">${r}</g></svg>`;
}
