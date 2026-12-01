import { ajustes } from "./datos.js";

let ctx = null;
let voz = null;
let ultimo = "";
let enCurso = null;
let soltar = null;
const oyentes = new Set();
const oyentesVoz = new Set();

export function alHablar(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

export function alVoz(fn) {
  oyentesVoz.add(fn);
  return () => oyentesVoz.delete(fn);
}

function avisar(si) {
  oyentes.forEach((f) => f(si));
}

function emitirVoz(ev) {
  oyentesVoz.forEach((f) => {
    try {
      f(ev);
    } catch (e) {}
  });
}

function tonos(notas, dur, tipo, vol) {
  if (!ajustes().sonido) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    notas.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + i * dur;
      o.type = tipo;
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 1.9);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur * 2);
    });
  } catch (e) {}
}

export const sonidos = {
  toque: () => tonos([660], 0.05, "sine", 0.06),
  boton: () => tonos([520, 780], 0.05, "sine", 0.06),
  acierto: () => tonos([523, 659, 784, 1047], 0.11, "triangle", 0.16),
  error: () => tonos([330, 262], 0.12, "sine", 0.08),
  figurita: () => tonos([784, 988, 1175, 1568], 0.09, "triangle", 0.14),
  medalla: () => tonos([523, 659, 784, 1047, 1319, 1568], 0.1, "triangle", 0.15),
  salto: () => tonos([440, 587], 0.06, "sine", 0.07),
  amanecer: () => tonos([392, 523, 659, 784], 0.16, "sine", 0.09),
};

const LOCALES = { "es-PE": 14, "es-MX": 12, "es-US": 11, "es-419": 10, "es-CO": 9, "es-AR": 8, "es-CL": 8, "es-EC": 8, "es-BO": 8, "es-VE": 7, "es-ES": 4 };

function puntaje(v) {
  const n = (v.name || "").toLowerCase();
  const lang = (v.lang || "").replace("_", "-");
  let p = LOCALES[Object.keys(LOCALES).find((k) => lang.startsWith(k))] || (lang.startsWith("es") ? 5 : -100);
  if (/natural|neural|online/.test(n)) p += 100;
  else if (/premium|enhanced|mejorad/.test(n)) p += 70;
  else if (/google/.test(n)) p += 55;
  else if (v.localService === false) p += 30;
  if (/sabina|helena|laura|pablo|raul|raúl|hilda|espeak|e-speak/.test(n)) p -= 40;
  return p;
}

export function vocesEspanol() {
  if (!("speechSynthesis" in window)) return [];
  return speechSynthesis.getVoices().filter((v) => (v.lang || "").toLowerCase().startsWith("es")).sort((a, b) => puntaje(b) - puntaje(a));
}

export function elegirVoz() {
  if (!("speechSynthesis" in window)) return;
  const voces = vocesEspanol();
  const elegida = ajustes().vozNombre;
  voz = (elegida && voces.find((v) => v.name === elegida)) || voces[0] || null;
}

export const vozActual = () => voz;

export function callar() {
  if (soltar) soltar();
  if ("speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
  avisar(false);
  emitirVoz({ tipo: "fin" });
}

export function hablando() {
  return enCurso !== null;
}

export function hablar(texto) {
  if (!texto) return Promise.resolve();
  ultimo = texto;
  const a = ajustes();
  if (!a.sonido || !a.voz || !("speechSynthesis" in window)) return Promise.resolve();
  callar();
  return new Promise((resolver) => {
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = voz ? voz.lang : "es-MX";
    if (voz) u.voice = voz;
    u.rate = 0.94;
    u.pitch = voz && /natural|neural|online/i.test(voz.name) ? 1.06 : 1.12;
    let reloj = 0;
    const fin = () => {
      clearTimeout(reloj);
      if (enCurso !== u) return;
      enCurso = null;
      soltar = null;
      avisar(false);
      emitirVoz({ tipo: "fin" });
      resolver();
    };
    reloj = setTimeout(fin, speechSynthesis.getVoices().length ? 3000 : 0);
    u.onstart = () => {
      clearTimeout(reloj);
      reloj = setTimeout(fin, 2500 + texto.length * 95);
      avisar(true);
      emitirVoz({ tipo: "inicio", texto });
    };
    u.onboundary = (e) => {
      if (enCurso === u && e.name !== "sentence") emitirVoz({ tipo: "palabra", i: e.charIndex, n: e.charLength });
    };
    u.onend = fin;
    u.onerror = fin;
    enCurso = u;
    soltar = fin;
    speechSynthesis.speak(u);
  });
}

export function desbloquear() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch (e) {}
  if (!("speechSynthesis" in window) || enCurso) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  speechSynthesis.speak(u);
}

export function repetir() {
  if (ultimo) hablar(ultimo);
}

export function recordar(texto) {
  ultimo = texto;
}

if ("speechSynthesis" in window) {
  elegirVoz();
  speechSynthesis.onvoiceschanged = elegirVoz;
}
