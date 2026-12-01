const FUERTES = "aeoáéó";
const BASE = { a: "a", á: "a", e: "e", é: "e", i: "i", í: "i", o: "o", ó: "o", u: "u", ú: "u", ü: "u" };
const FORMA = { a: [0.95, 1], e: [0.62, 1.06], i: [0.4, 1.12], o: [0.78, 0.8], u: [0.45, 0.7] };
const ATONAS = new Set(["el", "la", "los", "las", "lo", "le", "de", "del", "al", "a", "y", "e", "o", "u", "en", "con", "por", "para", "que", "un", "una", "es", "se", "mi", "tu", "su", "me", "te", "nos", "si", "ya", "ni", "muy", "más"]);
const NUMEROS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince",
  "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro"];
const PAUSA = { ",": 280, ";": 380, ":": 380, ".": 700, "!": 680, "?": 720, "…": 800 };

const esVocal = (c) => c in BASE;

function sonidos(palabra) {
  const p = palabra.toLowerCase();
  const lista = [];
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    const sig = p[i + 1] || "";
    if (c === "h") continue;
    if ((c === "q" || c === "g") && sig === "u" && "eiéí".includes(p[i + 2] || "")) {
      lista.push({ c: c === "q" ? "k" : "g" });
      i++;
      continue;
    }
    if (c === "c" && sig === "h") { lista.push({ c: "ch" }); i++; continue; }
    if (c === "l" && sig === "l") { lista.push({ c: "y" }); i++; continue; }
    if (c === "r" && sig === "r") { lista.push({ c: "rr" }); i++; continue; }
    if (c === "y" && (i === p.length - 1 || !esVocal(sig))) { lista.push({ v: "i", debil: true, tilde: false }); continue; }
    if (c === "x") { lista.push({ c: "k" }, { c: "s" }); continue; }
    if (esVocal(c)) lista.push({ v: BASE[c], tilde: "áéíóú".includes(c), fuerte: FUERTES.includes(c) || "íú".includes(c) });
    else lista.push({ c: c === "c" ? (/[eiéí]/.test(sig) ? "s" : "k") : c === "z" ? "s" : c === "v" ? "b" : c === "ñ" ? "n" : c === "r" && i === 0 ? "rr" : c });
  }
  return lista;
}

function nucleos(lista) {
  const grupos = [];
  let actual = null;
  lista.forEach((s, k) => {
    if (!s.v) {
      actual = null;
      return;
    }
    if (actual) {
      const previa = lista[actual[actual.length - 1]];
      const hiato = (previa.fuerte && s.fuerte) || (previa.tilde && "iu".includes(previa.v)) || (s.tilde && "iu".includes(s.v));
      if (!hiato) {
        actual.push(k);
        return;
      }
    }
    actual = [k];
    grupos.push(actual);
  });
  return grupos;
}

function tonica(palabra, lista, grupos) {
  if (!grupos.length) return -1;
  const conTilde = grupos.findIndex((g) => g.some((k) => lista[k].tilde));
  if (conTilde >= 0) return conTilde;
  if (grupos.length === 1) return ATONAS.has(palabra.toLowerCase()) ? -1 : 0;
  return /[aeiouns]$/i.test(palabra) ? grupos.length - 2 : grupos.length - 1;
}

function durConsonante(c) {
  if (c === "rr") return 72;
  if (c === "r") return 30;
  if (c === "ch") return 66;
  if (c === "s") return 58;
  if (c === "f") return 55;
  if ("bdg".includes(c)) return 40;
  if ("mn".includes(c)) return 48;
  if (c === "l") return 42;
  return 50;
}

export function pista(texto) {
  const claves = [[0, 0, 1]];
  const palabras = [];
  const golpes = [];
  const frases = [];
  const fichas = [];
  const re = /([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+|\d+)|([.,;:!?…]+)/g;
  let m;
  while ((m = re.exec(texto))) fichas.push(m[2] ? { signo: [...m[2]].reverse().find((c) => c in PAUSA) || ",", i: m.index } : { escrita: m[1], i: m.index });
  let t = 0;
  let ultimaVocal = 0.6;
  fichas.forEach((f, n) => {
    if (f.signo) {
      if (palabras.length) frases.push({ t, signo: f.signo, palabra: palabras.length - 1 });
      if (fichas.slice(n + 1).some((x) => x.escrita)) {
        claves.push([t + 40, 0, 1]);
        t += PAUSA[f.signo];
        claves.push([t - 30, 0, 1]);
      }
      return;
    }
    const sig = fichas[n + 1];
    const final = !sig || !!sig.signo;
    const escrita = f.escrita;
    const palabra = /^\d+$/.test(escrita) ? NUMEROS[Number(escrita)] || escrita.split("").map((d) => NUMEROS[Number(d)]).join("") : escrita;
    const lista = sonidos(palabra);
    const grupos = nucleos(lista);
    const acento = tonica(palabra, lista, grupos);
    const tonicas = new Set(acento >= 0 ? grupos[acento] : []);
    const principal = (g) => g.reduce((a, k) => (lista[k].fuerte ? k : a), g[g.length - 1]);
    const centros = new Set(grupos.map(principal));
    const ultimoCentro = grupos.length ? principal(grupos[grupos.length - 1]) : -1;
    const inicio = t;
    lista.forEach((s, k) => {
      if (s.v) {
        const centro = centros.has(k);
        const tonica = tonicas.has(k) && centro;
        let d = centro ? (tonica ? 90 : 62) : 38;
        if (final && (tonica || k === ultimoCentro)) d *= 1.6;
        const [j, w] = FORMA[s.v];
        const fuerza = centro ? (tonica ? 1.08 : 0.86) : 0.6;
        if (tonica) golpes.push({ t, fuerza: lista.length > 3 ? 1 : 0.7, palabra: palabras.length });
        claves.push([t + d * 0.5, Math.min(1.1, j * fuerza), w]);
        ultimaVocal = j;
        t += d;
      } else {
        const d = durConsonante(s.c) * (final && k === lista.length - 1 ? 1.4 : 1);
        const sigVocal = lista.slice(k + 1).find((x) => x.v);
        const vecina = ((sigVocal ? FORMA[sigVocal.v][0] : 0.3) + ultimaVocal) / 2;
        if ("bpm".includes(s.c)) claves.push([t + d * 0.5, 0, 0.95]);
        else if (s.c === "f") claves.push([t + d * 0.5, 0.12, 1]);
        else claves.push([t + d * 0.5, vecina * ("lnrdts".includes(s.c) ? 0.42 : 0.34), 1]);
        t += d;
      }
    });
    palabras.push({ i: f.i, n: escrita.length, t: inicio, fin: t });
  });
  claves.push([t + 60, 0, 1]);
  return { claves, palabras, golpes, frases, dur: t + 60 };
}

export function boca(p, ms) {
  const c = p.claves;
  if (ms <= c[0][0]) return [c[0][1], c[0][2]];
  if (ms >= c[c.length - 1][0]) return [0, 1];
  let a = 0;
  let b = c.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (c[m][0] <= ms) a = m;
    else b = m;
  }
  const u = (ms - c[a][0]) / Math.max(1, c[b][0] - c[a][0]);
  const s = u * u * (3 - 2 * u);
  return [c[a][1] + (c[b][1] - c[a][1]) * s, c[a][2] + (c[b][2] - c[a][2]) * s];
}

export function palabraEn(p, indice) {
  let mejor = null;
  for (const w of p.palabras) {
    if (w.i <= indice) mejor = w;
    else break;
  }
  return mejor;
}
