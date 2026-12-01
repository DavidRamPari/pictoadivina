import * as motor from "./motor.js";
import { rutaImagen } from "./ui.js";
import { soloFecha, descargar } from "./util.js";

const LUGAR = ["el valle", "la selva", "el nevado"];
const DIBUJOS = [4, 6, 8];
const TITULO = { nuevo: "Todavía no juega", empieza: "Recién empieza", muy_bien: "Va muy bien", bien: "Va bien", practica: "Necesita más práctica" };
const AYUDA_FRASE = {
  REPETIR: "escuchar otra vez la adivinanza",
  PISTA: "recibir una pista más",
  PISTA_FUERTE: "una pista fuerte, como el sonido del animal o algo que solo tiene esa cosa",
  DOS_OPCIONES: "que queden solo dos dibujos",
  MODELAR: "que el juego le muestre la respuesta",
};
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const minus = (s) => String(s).toLocaleLowerCase("es-PE");

export function fechaSimple(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.getDate() + " de " + MESES[d.getMonth()] + (d.getFullYear() === new Date().getFullYear() ? "" : " de " + d.getFullYear());
}
const veces = (n) => (n === 1 ? "1 vez" : n + " veces");

function enLista(palabras) {
  if (palabras.length <= 1) return palabras.join("");
  return palabras.slice(0, -1).join(", ") + " y " + palabras[palabras.length - 1];
}

function rango(a, b) {
  const x = new Date(a);
  const y = new Date(b);
  if (isNaN(x) || isNaN(y)) return "";
  if (x.toDateString() === y.toDateString()) return "el " + soloFecha(a);
  if (x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth()) return "del " + x.getDate() + " al " + soloFecha(b);
  if (x.getFullYear() === y.getFullYear()) return "del " + x.getDate() + " de " + MESES[x.getMonth()] + " al " + soloFecha(b);
  return "del " + soloFecha(a) + " al " + soloFecha(b);
}

function tendencia(h) {
  if (h.length < 12) return null;
  const rec = h.slice(-10);
  const ant = h.slice(-20, -10);
  const tasa = (l) => l.filter((r) => r.primer_intento).length / l.length;
  const nivel = (l) => l.reduce((s, r) => s + Number(r.nivel || 1), 0) / l.length;
  const aciertos = rec.filter((r) => r.primer_intento).length;
  const cambio = tasa(rec) - tasa(ant);
  if (cambio >= 0.15) return "Va mejorando: en sus últimas 10 adivinanzas acertó " + aciertos + " a la primera, más que en las anteriores.";
  if (cambio <= -0.15 && nivel(rec) > nivel(ant) + 0.3) return "Hace poco subió de nivel: ahora tiene más dibujos en cada adivinanza y por eso le cuesta un poco más. Es normal.";
  if (cambio <= -0.15) return "En sus últimas 10 adivinanzas acertó " + aciertos + " a la primera, menos que en las anteriores. Conviene repasar con calma.";
  return "En sus últimas adivinanzas se mantiene parejo.";
}

function fraseAciertos(n, a, b) {
  if (n >= 10) {
    const k = Math.round((10 * b) / n);
    const solas = b === n ? "todas las resuelve" : k === 10 ? "casi todas las resuelve" : k + " de cada 10 las resuelve";
    return "Acierta a la primera " + Math.round((10 * a) / n) + " de cada 10 adivinanzas, y " + solas + " por su cuenta, a veces con una pista.";
  }
  if (n === 1) return a ? "Acertó su primera adivinanza a la primera." : b ? "En su primera adivinanza llegó a la respuesta por su cuenta, con una pista." : "En su primera adivinanza necesitó que el juego le ayudara bastante.";
  const p1 = a === 0 ? "todavía no acertó ninguna a la primera" : a === n ? "acertó todas a la primera" : "acertó " + a + " a la primera";
  const p2 = b === n ? "resolvió todas por su cuenta" : b === 0 ? "en todas necesitó que el juego le ayudara bastante" : "resolvió " + b + " por su cuenta";
  return "De sus " + n + " adivinanzas, " + p1 + (a === 0 && b > 0 ? ", pero " : " y ") + p2 + ".";
}

function fraseNivel(n) {
  if (n === 3) return "Ya llegó al nevado, el nivel más difícil, con 8 dibujos en cada adivinanza.";
  if (n === 2) return "Juega en la selva, el segundo de tres niveles, con 6 dibujos en cada adivinanza.";
  return "Juega en el valle, el primer nivel, con 4 dibujos en cada adivinanza.";
}

export function analizar(e) {
  const pr = motor.progreso(e.historial);
  const h = e.historial || [];
  const n = h.length;
  const r = { pr, apodo: e.apodo, partidas: n, total: pr.total, aventuras: pr.aventuras, sabe: [], practicar: [], camino: 0, nuevas: 24 - pr.total };
  if (!n) {
    r.estado = "nuevo";
    r.frases = ["Todavía no hay partidas guardadas. Cuando juegue su primera aventura, aquí aparece cómo va."];
    r.ayuda = [];
    r.ideas = ["Jueguen juntos la primera aventura: toquen «Despertar a Yachi» y luego «Jugar»."];
    return r;
  }
  const nivel = pr.nivel.nivel;
  const rec = h.slice(-10);
  const tasaRec = rec.filter((x) => x.primer_intento).length / rec.length;
  if (n < 5) r.estado = "empieza";
  else if (tasaRec >= 0.7 || (nivel === 3 && tasaRec >= 0.5)) r.estado = "muy_bien";
  else if (tasaRec >= 0.5 || (nivel >= 2 && tasaRec >= 0.4)) r.estado = "bien";
  else r.estado = "practica";

  const primera = h.filter((x) => x.primer_intento).length;
  const propias = h.filter((x) => x.resultado === "autonoma").length;
  r.periodo = rango(h[0].fecha, h[n - 1].fecha);
  r.primera = n >= 10 ? Math.round((10 * primera) / n) + " de cada 10" : primera + " de " + n;
  r.jugo = "Jugó " + (n === 1 ? "1 adivinanza" : n + " adivinanzas") + " " + r.periodo + ".";
  r.frases = [];
  r.frases.push(fraseAciertos(n, primera, propias));
  const t = tendencia(h);
  if (t) r.frases.push(t);
  r.frases.push(fraseNivel(nivel));
  if (n < 5) r.frases.push("Con tan pocas adivinanzas, estas cifras todavía cambian mucho.");

  const jugadas = pr.album.filter((f) => f.veces);
  const reforzar = new Set(pr.reforzar.map((f) => f.clave));
  r.practicar = pr.reforzar.slice(0, 6);
  r.sabe = jugadas.filter((f) => !reforzar.has(f.clave) && (f.primer_intento === f.veces || (f.veces >= 3 && f.primer_intento / f.veces >= 0.75)))
    .sort((a, b) => b.veces - a.veces || b.dominio - a.dominio);
  r.camino = jugadas.length - r.sabe.length - pr.reforzar.length;

  const conError = h.filter((x) => (x.acciones || []).length);
  const ultima = {};
  conError.forEach((x) => {
    const a = x.acciones[x.acciones.length - 1];
    ultima[a] = (ultima[a] || 0) + 1;
  });
  const top = Object.keys(ultima).sort((a, b) => ultima[b] - ultima[a])[0];
  r.top = top || null;
  const mostrada = h.filter((x) => (x.acciones || []).includes("MODELAR")).length;
  r.ayuda = [];
  if (!conError.length) r.ayuda.push("Hasta ahora no necesitó ayudas: acertó cada adivinanza a la primera.");
  else {
    const m = conError.length;
    const cuantas = ultima[top] === m ? (m === 1 ? "la vez que se equivocó" : "todas las veces que se equivocó") : "en " + ultima[top] + " de las " + m + " adivinanzas en que se equivocó";
    r.ayuda.push("Cuando se equivoca, lo que más le sirve es " + AYUDA_FRASE[top] + ": así encontró la respuesta " + cuantas + ".");
    r.ayuda.push(mostrada ? "El juego tuvo que mostrarle la respuesta " + veces(mostrada) + " en " + n + " adivinanzas." : "Nunca necesitó que el juego le mostrara la respuesta.");
  }

  r.ideas = [];
  if (r.practicar.length === 1) r.ideas.push("Repasen juntos la palabra " + minus(r.practicar[0].label) + ": miren el pictograma, digan su nombre y piensen en una pista, como dónde vive, cómo es o para qué sirve.");
  else if (r.practicar.length) r.ideas.push("Repasen juntos " + enLista(r.practicar.slice(0, 3).map((f) => minus(f.label))) + ": miren cada pictograma, digan su nombre y piensen en una pista, como dónde vive, cómo es o para qué sirve.");
  else if (pr.total < 24) r.ideas.push("Sigan jugando aventuras: le faltan " + (24 - pr.total) + " figuritas para completar el álbum.");
  else if (pr.oro < 24) r.ideas.push("Usen «Mejorar figuritas» en el mapa para que sus figuritas de plata y bronce pasen a oro.");
  if (top === "REPETIR") r.ideas.push("Antes de cada adivinanza, ayúdenle a mirar y escuchar con calma: muchas veces acierta cuando la escucha otra vez.");
  else if (top === "PISTA" || top === "PISTA_FUERTE") r.ideas.push("Le sirven las pistas: en el día a día, pregúntenle cómo son las cosas: ¿tiene pelo?, ¿dónde vive?, ¿para qué sirve?");
  else if (top === "DOS_OPCIONES" || top === "MODELAR") r.ideas.push("Por un tiempo, jueguen con menos dibujos: en Ajustes pueden fijar el nivel 1, que tiene 4 dibujos.");
  else if (n >= 5) r.ideas.push("Puede jugar aventuras más largas: en Ajustes cambien a 8 adivinanzas por aventura.");
  if (r.estado === "empieza") r.ideas.push("Jueguen un par de aventuras más para conocer mejor cómo va.");
  else if (r.estado === "practica") r.ideas.push("Jueguen aventuras cortas, de 3 adivinanzas, y celebren cada figurita. El juego baja de nivel solo si le está costando.");
  else if (nivel === 3) r.ideas.push("Ya está en el nivel más difícil: celebren sus logros y miren juntos su álbum.");
  else r.ideas.push("Sigan con una aventura por sesión: el juego sube de nivel solo cuando acierta a la primera 4 de sus últimas 5 adivinanzas.");
  const resto = [];
  if (r.camino > 0) resto.push((r.camino === 1 ? "Otra palabra va" : "Otras " + r.camino + " palabras van") + " en camino: a veces las acierta a la primera y a veces no.");
  if (r.nuevas > 0) resto.push((r.nuevas === 1 ? "Le queda 1 palabra" : "Le quedan " + r.nuevas + " palabras") + " por descubrir en el álbum.");
  r.resto = resto.join(" ");
  const corto = [];
  if (r.camino > 0) corto.push((r.camino === 1 ? "Otra palabra a veces la acierta" : "Otras " + r.camino + " palabras a veces las acierta") + " a la primera y a veces no.");
  if (r.nuevas > 0) corto.push("Todavía no juega " + (r.nuevas === 1 ? "1 palabra" : r.nuevas + " palabras") + " del álbum.");
  r.restoCorto = corto.join(" ");
  r.lugar = LUGAR[nivel - 1];
  r.dibujos = DIBUJOS[nivel - 1];
  return r;
}

export const tituloEstado = (r) => TITULO[r.estado];

export const SABE = "Las acierta a la primera cuando le tocan.";
export const AVISO = "Este resumen sale de las partidas guardadas en este equipo. Es una guía para acompañar al estudiante, no un diagnóstico.";
const ARASAAC = "Pictogramas: Sergio Palao. Origen: ARASAAC (https://arasaac.org). Licencia: CC (BY-NC-SA). Propiedad: Gobierno de Aragón (España).";

let cargando = null;

function cargarJsPDF() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (!cargando) {
    cargando = new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = "vendor/jspdf/jspdf.umd.min.js";
      s.onload = () => (window.jspdf ? ok(window.jspdf) : mal(new Error("No se pudo preparar el PDF.")));
      s.onerror = () => {
        cargando = null;
        mal(new Error("No se pudo cargar el generador de PDF."));
      };
      document.head.appendChild(s);
    });
  }
  return cargando;
}

function aJpeg(ficha, lado = 240) {
  return new Promise((ok) => {
    const src = rutaImagen(ficha);
    if (!src) return ok(null);
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = lado;
      const g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, lado, lado);
      const k = Math.min(lado / im.naturalWidth, lado / im.naturalHeight);
      const w = im.naturalWidth * k;
      const a = im.naturalHeight * k;
      g.drawImage(im, (lado - w) / 2, (lado - a) / 2, w, a);
      try {
        ok(c.toDataURL("image/jpeg", 0.9));
      } catch (err) {
        ok(null);
      }
    };
    im.onerror = () => ok(null);
    im.src = src;
  });
}

const COLOR = { muy_bien: [22, 120, 74], bien: [150, 102, 0], practica: [176, 78, 20], empieza: [90, 96, 112], nuevo: [90, 96, 112] };

export async function descargarInforme(e) {
  const r = analizar(e);
  const { jsPDF } = await cargarJsPDF();
  const POR_FILA = 9;
  const imagenes = await Promise.all(r.sabe.slice(0, POR_FILA).concat(r.practicar).map((f) => aJpeg(f)));
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const M = 16;
  const W = 210 - 2 * M;
  const ALTO = 297;
  const PIE = 22;
  const NEGRO = [31, 36, 48];
  const GRIS = [92, 98, 112];
  const LINEA = [208, 211, 218];
  const SUAVE = [244, 245, 247];
  const mm = (pt) => pt * 0.3528;
  let y = 16;

  const fuente = (tam, negrita, color) => {
    doc.setFont("helvetica", negrita ? "bold" : "normal");
    doc.setFontSize(tam);
    doc.setTextColor(...(color || NEGRO));
  };
  const espacio = (alto) => {
    if (y + alto > ALTO - PIE) {
      doc.addPage();
      y = 18;
    }
  };
  const parrafo = (texto, x, ancho, tam, interlineado = 1.3) => {
    const lineas = doc.splitTextToSize(texto, ancho);
    espacio(lineas.length * mm(tam) * interlineado);
    doc.text(lineas, x, y + mm(tam) * 0.8, { lineHeightFactor: interlineado });
    y += lineas.length * mm(tam) * interlineado;
  };
  const titulo = (texto) => {
    espacio(26);
    y += 3.5;
    fuente(12.5, true);
    doc.text(texto, M, y + mm(12.5) * 0.8);
    y += mm(12.5) * 1.2 + 2.5;
  };
  const pictos = (lista, desde) => {
    const hueco = 2.5;
    const ancho = (W - (POR_FILA - 1) * hueco) / POR_FILA;
    espacio(ancho + 7);
    lista.slice(0, POR_FILA).forEach((f, i) => {
      const x = M + i * (ancho + hueco);
      doc.setDrawColor(...LINEA);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, ancho, ancho + 6, 2, 2, "S");
      const img = imagenes[desde + i];
      if (img) doc.addImage(img, "JPEG", x + 1.8, y + 1.2, ancho - 3.6, ancho - 3.6);
      fuente(6.2, true);
      const et = doc.splitTextToSize(String(f.label).toLocaleUpperCase("es-PE"), ancho - 1.5).slice(0, 2);
      doc.text(et, x + ancho / 2, y + ancho + (et.length > 1 ? 0.2 : 1.6), { align: "center", lineHeightFactor: 1.05 });
    });
    y += ancho + 6 + 2.5;
  };

  fuente(11, true);
  doc.text("PictoAdivina", M, y);
  fuente(9, false, GRIS);
  doc.text("Informe para el educador y la familia", 210 - M, y, { align: "right" });
  y += 3;
  doc.setDrawColor(...LINEA);
  doc.setLineWidth(0.3);
  doc.line(M, y, 210 - M, y);
  y += 5;
  fuente(22, true);
  doc.text("Cómo va " + r.apodo, M, y + mm(22) * 0.8);
  y += mm(22) * 1.15;
  fuente(10, false, GRIS);
  parrafo("Informe del " + soloFecha() + ".", M, W, 10);
  y += 4;

  const TAM = 10.5;
  const IL = 1.3;
  fuente(TAM, false);
  const bloques = (r.jugo ? [r.jugo] : []).concat(r.frases).map((f) => doc.splitTextToSize(f, W - 14));
  const altoTexto = bloques.reduce((s, l) => s + l.length, 0) * mm(TAM) * IL + (bloques.length - 1) * 1.4;
  const altoCaja = 16 + altoTexto;
  doc.setFillColor(...SUAVE);
  doc.roundedRect(M, y, W, altoCaja, 3, 3, "F");
  fuente(15, true, COLOR[r.estado]);
  doc.text(TITULO[r.estado], M + 7, y + 9.5);
  let yy = y + 13;
  fuente(TAM, false);
  bloques.forEach((l) => {
    doc.text(l, M + 7, yy + mm(TAM) * 0.8, { lineHeightFactor: IL });
    yy += l.length * mm(TAM) * IL + 1.4;
  });
  y += altoCaja + 5;

  if (r.partidas) {
    const cifras = [[r.primera, "acierta a la primera"], [r.total + " de 24", "figuritas del álbum"], [String(r.aventuras), r.aventuras === 1 ? "aventura terminada" : "aventuras terminadas"]];
    const hueco = 5;
    const ancho = (W - 2 * hueco) / 3;
    cifras.forEach(([valor, etiqueta], i) => {
      const x = M + i * (ancho + hueco);
      doc.setDrawColor(...LINEA);
      doc.roundedRect(x, y, ancho, 16, 2.5, 2.5, "S");
      fuente(15, true);
      doc.text(valor, x + 5, y + 7.6);
      fuente(9, false, GRIS);
      doc.text(etiqueta, x + 5, y + 12.8);
    });
    y += 20;

    titulo("Palabras que ya reconoce");
    if (r.sabe.length) {
      fuente(9.5, false, GRIS);
      parrafo(SABE, M, W, 9.5);
      y += 2;
      pictos(r.sabe, 0);
      if (r.sabe.length > POR_FILA) {
        fuente(9.5, false, GRIS);
        parrafo("También reconoce " + enLista(r.sabe.slice(POR_FILA).map((f) => minus(f.label))) + ".", M, W, 9.5);
      }
    } else {
      fuente(TAM, false);
      parrafo("Todavía no hay palabras que acierte siempre a la primera. Aparecen aquí cuando lo logra.", M, W, TAM);
    }

    titulo("Palabras para practicar");
    if (r.practicar.length) pictos(r.practicar, Math.min(POR_FILA, r.sabe.length));
    else {
      fuente(TAM, false);
      parrafo("Ninguna por ahora: no hay palabras que le estén costando.", M, W, TAM);
    }
    if (r.restoCorto) {
      fuente(9.5, false, GRIS);
      parrafo(r.restoCorto, M, W, 9.5);
    }

    titulo("Qué le ayuda");
    fuente(TAM, false);
    r.ayuda.forEach((t, i) => {
      if (i) y += 1.5;
      parrafo(t, M, W, TAM);
    });
  }

  titulo("Ideas para la próxima sesión");
  r.ideas.forEach((t, i) => {
    if (i) y += 2;
    fuente(TAM, false);
    const lineas = doc.splitTextToSize(t, W - 6);
    espacio(lineas.length * mm(TAM) * IL);
    fuente(TAM, true);
    doc.text(i + 1 + ".", M, y + mm(TAM) * 0.8);
    fuente(TAM, false);
    doc.text(lineas, M + 6, y + mm(TAM) * 0.8, { lineHeightFactor: IL });
    y += lineas.length * mm(TAM) * IL;
  });

  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    let yp = ALTO - PIE + 6;
    doc.setDrawColor(...LINEA);
    doc.line(M, yp - 4, 210 - M, yp - 4);
    fuente(7.8, false, GRIS);
    [AVISO, ARASAAC, "Hecho con PictoAdivina (pictoadivina.netlify.app)." + (paginas > 1 ? " Página " + p + " de " + paginas + "." : "")].forEach((t) => {
      const l = doc.splitTextToSize(t, W);
      doc.text(l, M, yp, { lineHeightFactor: 1.25 });
      yp += l.length * mm(7.8) * 1.25 + 0.6;
    });
  }

  const limpio = String(r.apodo).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "") || "estudiante";
  const hoy = new Date();
  const fecha = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0") + "-" + String(hoy.getDate()).padStart(2, "0");
  descargar("Informe_" + limpio + "_" + fecha + ".pdf", doc.output("blob"), "application/pdf");
}
