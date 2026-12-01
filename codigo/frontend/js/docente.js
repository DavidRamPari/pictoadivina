import * as arte from "./arte.js";
import * as datos from "./datos.js";
import * as motor from "./motor.js";
import * as audio from "./audio.js";
import { app, ir, registrar } from "./estado.js";
import { $, $$, el, html, esc, fechaCorta, soloFecha, pct, descargar } from "./util.js";
import { imagen, aviso, modal, confirmar, NIVEL_FIGURITA } from "./ui.js";
import { barrasQ, barrasPerfil, listaCandidatos, chipsEstado, NOMBRE_AYUDA, NOMBRE_POLITICA, ORDEN_AYUDAS } from "./ia.js";
import { formularioEstudiante, abrirDiploma, CREDITOS } from "./mundo.js";
import { analizar, tituloEstado, descargarInforme, fechaSimple, AVISO, SABE } from "./informe.js";

const PESTANAS = [["estudiantes", "Estudiantes", "persona"], ["reporte", "Cómo va", "estrella"], ["ajustes", "Ajustes", "ajustes"], ["agente", "Cómo decide la IA", "cerebro"]];
const NOMBRE_NIVEL = { 3: "oro", 2: "plata", 1: "bronce" };
let pestana = "estudiantes";
let elegido = null;

const porc = (x) => (x == null ? "sin datos" : Math.round(100 * x) + " %");

export function abrirPuerta() {
  const t = html(`<div class="tarjeta puerta" role="dialog" aria-modal="true" aria-label="Zona del educador">
    <h2>Zona del educador</h2><p>Aquí ves cómo va cada estudiante, descargas su informe y cambias los ajustes. Mantén presionado el botón dos segundos para entrar.</p>
    <div class="acciones"><button class="btn grande puerta-btn"><span class="puerta-avance"></span><span class="puerta-txt">${arte.icono("candado")}Mantén presionado</span></button></div></div>`);
  const m = modal(t);
  const b = $(".puerta-btn", t);
  let temporizador = null;
  const soltar = () => {
    clearTimeout(temporizador);
    temporizador = null;
    b.classList.remove("cargando");
  };
  const apretar = () => {
    if (temporizador) return;
    b.classList.add("cargando");
    temporizador = setTimeout(() => {
      soltar();
      m.cerrar();
      ir("docente");
    }, 1500);
  };
  b.addEventListener("pointerdown", apretar);
  ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => b.addEventListener(ev, soltar));
  b.addEventListener("keydown", (ev) => {
    if (ev.key === " " || ev.key === "Enter") {
      ev.preventDefault();
      apretar();
    }
  });
  b.addEventListener("keyup", soltar);
  b.addEventListener("contextmenu", (ev) => ev.preventDefault());
}

function montar() {
  $("#p-docente").innerHTML = `
    <header class="d-top">
      <div class="d-marca">${arte.yachi("con-lentes")}<div><h1>Zona del educador</h1><p>PictoAdivina</p></div></div>
      <nav class="d-nav" role="tablist" aria-label="Secciones">${PESTANAS.map(([id, nombre, ic]) =>
    `<button role="tab" data-t="${id}">${arte.icono(ic)}<span>${nombre}</span></button>`).join("")}</nav>
      <button class="btn chico" id="d-volver">${arte.icono("casa")}Volver al juego</button>
    </header>
    <main class="d-main" id="d-main"></main>`;
  $("#d-volver").addEventListener("click", () => ir("inicio"));
  $(".d-nav").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    pestana = b.dataset.t;
    pintar();
  });
}

function mostrar(params) {
  if (params.pestana) pestana = params.pestana;
  if (!datos.estudiante(elegido)) elegido = datos.activo().id;
  pintar();
}

function pintar() {
  if (!datos.estudiante(elegido)) elegido = datos.activo().id;
  $$(".d-nav button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === pestana)));
  const main = $("#d-main");
  main.replaceChildren();
  main.scrollTop = 0;
  ({ estudiantes: tabEstudiantes, reporte: tabReporte, agente: tabAgente, ajustes: tabAjustes })[pestana](main);
}

function cabecera(titulo, nota) {
  const c = html(`<div class="d-titulo"><div><h2></h2></div><div class="d-acc"></div></div>`);
  $("h2", c).textContent = titulo;
  if (nota) $("div", c).appendChild(el("p", "d-nota", nota));
  return c;
}

function boton(etiqueta, icono, fn, clase = "blanco") {
  const b = html(`<button class="btn chico ${clase}">${icono ? arte.icono(icono) : ""}<span></span></button>`);
  $("span", b).textContent = etiqueta;
  b.addEventListener("click", fn);
  return b;
}

function cargarDemo(avanzado) {
  const historial = motor.demo(avanzado ? { semilla: 7, aventuras: 6, reservar: 1 } : { semilla: 52, aventuras: 4 });
  const e = datos.crearEstudiante(avanzado ? "Demo Inti" : "Demo Killa", avanzado ? "montana" : "luna", historial);
  e.tutorial = true;
  const pr = motor.progreso(historial);
  const libres = pr.accesorios.filter((a) => a.libre).map((a) => a.id);
  e.ropa = datos.normalizarRopa({ cabeza: ["corona", "birrete", "sombrero", "chullo"].find((x) => libres.includes(x)) || "", cuello: ["bufanda", "mono"].find((x) => libres.includes(x)) || "" });
  datos.activar(e.id);
  app.progreso = null;
  elegido = e.id;
  aviso("Se creó " + e.apodo + " con " + historial.length + " partidas simuladas. Ahora juega con ese perfil.");
  pintar();
}

async function bajarInforme(e, b) {
  const txt = $("span", b);
  const antes = txt.textContent;
  b.disabled = true;
  txt.textContent = "Preparando…";
  try {
    await descargarInforme(e);
    aviso("Se descargó el informe de " + e.apodo + ".");
  } catch (err) {
    aviso("No se pudo crear el informe: " + err.message, "error");
  } finally {
    b.disabled = false;
    txt.textContent = antes;
  }
}

function botonInforme(e, etiqueta = "Descargar informe", clase = "") {
  const b = boton(etiqueta, "descargar", () => bajarInforme(e, b), clase);
  if (!e.historial.length) {
    b.disabled = true;
    b.title = "Aparece cuando juegue su primera adivinanza";
  }
  return b;
}

function sello(r) {
  const s = el("span", "cv-chip e-" + r.estado, tituloEstado(r));
  return s;
}

function tabEstudiantes(main) {
  const cab = cabecera("Estudiantes", "Usa apodos o códigos, no nombres completos. Los datos se guardan solo en este navegador.");
  $(".d-acc", cab).append(boton("Agregar estudiante", "mas", () => editar(null), ""), boton("Demo: 4 aventuras jugadas", "persona", () => cargarDemo(false)),
    boton("Demo: le falta 1 figurita", "persona", () => cargarDemo(true)));
  main.appendChild(cab);
  const activo = datos.activo().id;
  const caja = el("div", "d-tabla-caja");
  const t = html(`<table class="d-tabla ancha"><thead><tr><th>Estudiante</th><th>Cómo va</th><th>Figuritas</th><th>Adivinanzas</th><th>Última vez</th>
    <th><span class="solo-lector">Acciones</span></th></tr></thead><tbody></tbody></table>`);
  datos.estudiantes().forEach((e) => {
    const r = analizar(e);
    const pr = r.pr;
    const ultima = e.historial.length ? fechaSimple(e.historial[e.historial.length - 1].fecha) : "todavía no juega";
    const tr = html(`<tr><td><div class="d-est">${arte.avatar(e.avatar)}<div><b></b>${e.id === activo ? `<small class="d-ahora">juega ahora</small>` : ""}</div></div></td>
      <td class="d-como"></td><td><div class="d-fig"><span>${pr.total}/24</span><div class="mini-barra"><i style="width:${pct(pr.total, 24)}%"></i></div></div></td>
      <td>${pr.partidas}</td><td>${ultima}</td><td><div class="d-fila-acc"></div></td></tr>`);
    $("b", tr).textContent = e.apodo;
    $(".d-como", tr).appendChild(sello(r));
    const acc = $(".d-fila-acc", tr);
    if (e.id !== activo) acc.appendChild(boton("Juega ahora", "jugar", () => {
      datos.activar(e.id);
      app.progreso = null;
      pintar();
    }));
    acc.appendChild(boton("Cómo va", "estrella", () => {
      elegido = e.id;
      pestana = "reporte";
      pintar();
    }));
    acc.appendChild(botonInforme(e, "Informe", "blanco"));
    const lapiz = boton("Editar", "editar", () => editar(e));
    lapiz.classList.add("solo-icono");
    lapiz.title = "Editar";
    acc.appendChild(lapiz);
    const tacho = acc.appendChild(boton("Borrar", "basura", async () => {
      if (await confirmar("¿Borrar a " + e.apodo + "?", "Se borran su álbum y sus " + e.historial.length + " partidas. No se puede deshacer.", "Sí, borrar", "Cancelar")) {
        datos.borrarEstudiante(e.id);
        app.progreso = null;
        pintar();
      }
    }));
    tacho.classList.add("solo-icono");
    tacho.title = "Borrar";
    $("tbody", t).appendChild(tr);
  });
  caja.appendChild(t);
  main.appendChild(caja);
}

function editar(e) {
  const t = html(`<div class="tarjeta" role="dialog" aria-modal="true"><h2></h2><div class="d-form"></div></div>`);
  $("h2", t).textContent = e ? "Editar estudiante" : "Agregar estudiante";
  const m = modal(t);
  $(".d-form", t).appendChild(formularioEstudiante(e || {}, (apodo, avatar) => {
    if (e) datos.editarEstudiante(e.id, { apodo, avatar });
    else elegido = datos.crearEstudiante(apodo, avatar).id;
    m.cerrar();
    pintar();
  }, m.cerrar));
}

function kpi(valor, etiqueta, detalle) {
  const k = html(`<div class="kpi"><b></b><span></span><small></small></div>`);
  $("b", k).textContent = valor;
  $("span", k).textContent = etiqueta;
  $("small", k).textContent = detalle || "";
  return k;
}

function tarjeta(titulo, nota, clase = "") {
  const s = html(`<section class="d-card ${clase}"><h3></h3></section>`);
  $("h3", s).textContent = titulo;
  if (nota) s.appendChild(el("p", "d-nota", nota));
  return s;
}

function graficoPartidas(historial) {
  const ultimas = historial.slice(-30);
  const ancho = 640;
  const alto = 170;
  const paso = (ancho - 46) / 30;
  const color = { 3: "var(--oro)", 2: "var(--plata)", 1: "var(--bronce)" };
  let barras = "";
  ultimas.forEach((r, i) => {
    const h = 40 * (r.estrellas || 1);
    const x = 40 + i * paso;
    barras += `<rect x="${x.toFixed(1)}" y="${alto - 30 - h}" width="${(paso - 3).toFixed(1)}" height="${h}" rx="3" fill="${color[r.estrellas || 1]}">
      <title>${esc((r.objetivo || r.escenario) + ", nivel " + r.nivel + ", " + fechaCorta(r.fecha))}</title></rect>`;
  });
  const ejes = [1, 2, 3].map((n) => `<line x1="36" x2="${ancho}" y1="${alto - 30 - 40 * n}" y2="${alto - 30 - 40 * n}" class="g-linea"/>
    <text x="28" y="${alto - 26 - 40 * n}" class="g-eje" text-anchor="end">${n}</text>`).join("");
  return `<svg class="grafico" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Estrellas en las últimas ${ultimas.length} partidas">
    ${ejes}<line x1="36" x2="${ancho}" y1="${alto - 30}" y2="${alto - 30}" class="g-base"/>${barras}
    <text x="40" y="${alto - 8}" class="g-eje">más antiguas</text><text x="${ancho}" y="${alto - 8}" class="g-eje" text-anchor="end">más recientes</text></svg>
    <div class="leyenda"><span><i style="background:var(--oro)"></i>3 estrellas: al primer intento</span><span><i style="background:var(--plata)"></i>2: por sí mismo, con pistas</span>
    <span><i style="background:var(--bronce)"></i>1: con ayuda fuerte</span></div>`;
}

function resumenTexto(e, pr) {
  const frases = [];
  if (!pr.partidas) return ["Todavía no hay partidas guardadas de " + e.apodo + "."];
  frases.push("Acierta por sí mismo en " + porc(pr.tasas.autonoma) + " de las partidas y al primer intento en " + porc(pr.tasas.primer_intento) + ".");
  frases.push("El juego lo ubica en el nivel " + pr.nivel.nivel + " (" + pr.nivel.motivo + ") y estima un perfil «" + pr.perfil.perfil + "».");
  if (pr.reforzar.length) frases.push("Palabras que más le cuestan: " + pr.reforzar.slice(0, 4).map((f) => f.label).join(", ") + ". El director las vuelve a proponer en las próximas aventuras.");
  if (pr.dominadas.length) frases.push("Palabras dominadas: " + pr.dominadas.slice(0, 6).map((f) => f.label).join(", ") + ".");
  const usadas = pr.ayudas.filter((a) => a.veces).sort((a, b) => b.veces - a.veces);
  if (usadas.length) frases.push("La ayuda que más necesitó fue «" + usadas[0].nombre + "» (" + usadas[0].veces + (usadas[0].veces === 1 ? " vez" : " veces") + ").");
  const modelar = pr.ayudas.find((a) => a.accion === "MODELAR").veces;
  if (modelar) frases.push("Yachi tuvo que mostrar la respuesta " + modelar + (modelar === 1 ? " vez." : " veces."));
  if (pr.partidas < 10) frases.push("Con menos de 10 partidas estas cifras todavía cambian mucho de una sesión a otra.");
  return frases;
}

function pictos(lista) {
  const g = el("div", "cv-pictos");
  lista.forEach((f) => {
    const t = el("div", "cv-pic");
    t.append(imagen(f, "cv-img"), el("b", null, f.label));
    g.appendChild(t);
  });
  return g;
}

function tabReporte(main) {
  const e = datos.estudiante(elegido);
  const r = analizar(e);
  const pr = r.pr;
  const h = e.historial;
  const cab = html(`<div class="d-titulo"><div class="d-quien">${arte.avatar(e.avatar)}<div><h2></h2><p class="d-nota"></p></div></div><div class="d-acc no-imprime"></div></div>`);
  $("h2", cab).textContent = "Cómo va " + e.apodo;
  $(".d-nota", cab).textContent = h.length ? (h.length === 1 ? "1 adivinanza " : h.length + " adivinanzas ") + r.periodo + "." : "Todavía no hay partidas guardadas.";
  const sel = html(`<select aria-label="Estudiante"></select>`);
  datos.estudiantes().forEach((x) => {
    const o = el("option", null, x.apodo);
    o.value = x.id;
    sel.appendChild(o);
  });
  sel.value = e.id;
  sel.addEventListener("change", () => {
    elegido = sel.value;
    pintar();
  });
  $(".d-acc", cab).append(sel, botonInforme(e), boton(pr.total >= 24 ? "Diploma" : "Constancia", "diploma", () => abrirDiploma(e)));
  main.appendChild(cab);

  const cv = el("div", "cv");
  const estado = html(`<section class="cv-estado e-${r.estado}"><h3 class="cv-sello"></h3><ul class="cv-frases"></ul></section>`);
  $(".cv-sello", estado).textContent = tituloEstado(r);
  r.frases.forEach((f) => $(".cv-frases", estado).appendChild(el("li", null, f)));
  cv.appendChild(estado);

  if (h.length) {
    const cifras = el("div", "cv-cifras");
    [[r.primera, "acierta a la primera"], [r.total + " de 24", "figuritas del álbum"], [String(r.aventuras), r.aventuras === 1 ? "aventura terminada" : "aventuras terminadas"]].forEach(([v, t]) => {
      const c = html(`<div class="cv-cifra"><b></b><span></span></div>`);
      $("b", c).textContent = v;
      $("span", c).textContent = t;
      cifras.appendChild(c);
    });
    cv.appendChild(cifras);

    const fila = el("div", "cv-fila");
    const c1 = tarjeta("Palabras que ya reconoce", r.sabe.length ? SABE : "Todavía no hay palabras que acierte siempre a la primera. Aparecen aquí cuando lo logra.");
    if (r.sabe.length) c1.appendChild(pictos(r.sabe));
    const c2 = tarjeta("Palabras para practicar", r.practicar.length ? "" : "Ninguna por ahora: no hay palabras que le estén costando.");
    if (r.practicar.length) c2.appendChild(pictos(r.practicar));
    if (r.resto) c2.appendChild(el("p", "d-nota cv-resto", r.resto));
    fila.append(c1, c2);
    cv.appendChild(fila);
  }

  const fila2 = el("div", "cv-fila");
  if (h.length) {
    const c3 = tarjeta("Qué le ayuda");
    r.ayuda.forEach((t) => c3.appendChild(el("p", "cv-texto", t)));
    fila2.appendChild(c3);
  }
  const c4 = tarjeta("Ideas para la próxima sesión");
  const ol = el("ol", "d-pasos cv-ideas");
  r.ideas.forEach((t) => ol.appendChild(el("li", null, t)));
  c4.appendChild(ol);
  fila2.appendChild(c4);
  cv.appendChild(fila2);
  cv.appendChild(el("p", "d-pie", AVISO));
  main.appendChild(cv);

  if (h.length) {
    const det = html(`<details class="d-tecnico no-imprime"><summary>Detalle técnico: gráficos y datos de la IA</summary><div class="d-tecnico-cuerpo"></div></details>`);
    det.addEventListener("toggle", () => {
      if (det.open && !det.dataset.listo) {
        det.dataset.listo = "1";
        detalleTecnico(e, pr, $(".d-tecnico-cuerpo", det));
      }
    });
    main.appendChild(det);
  }
}

function detalleTecnico(e, pr, main) {
  const h = e.historial;
  const acc = el("div", "d-fila-acc");
  acc.append(boton("Imprimir", "imprimir", () => {
    const det = main.closest("details");
    det.classList.remove("no-imprime");
    document.body.classList.add("imprime-reporte");
    window.print();
    setTimeout(() => {
      document.body.classList.remove("imprime-reporte");
      det.classList.add("no-imprime");
    }, 500);
  }), boton("Descargar CSV", "descargar", () => descargar("pictoadivina_" + e.apodo.replace(/[^\w-]+/g, "_") + ".csv", datos.csv(e), "text/csv;charset=utf-8")));
  main.appendChild(acc);
  main.appendChild(el("p", "d-nota", "Esta parte muestra los datos con los que trabaja la IA. Para el educador y la familia basta con el resumen de arriba o el informe en PDF."));
  const kpis = el("div", "kpis");
  kpis.append(kpi(String(pr.partidas), "partidas jugadas", pr.aventuras + (pr.aventuras === 1 ? " aventura completa" : " aventuras completas")),
    kpi(porc(pr.tasas.autonoma), "acierta por sí mismo", "sin «quedan dos» ni «te lo muestro»"),
    kpi(porc(pr.tasas.primer_intento), "acierta al primer intento", pr.tasas.intentos == null ? "" : pr.tasas.intentos.toFixed(1).replace(".", ",") + " intentos en promedio"),
    kpi(pr.total + " de 24", "figuritas del álbum", pr.oro + " de oro, " + pr.plata + " de plata, " + pr.bronce + " de bronce"),
    kpi("Nivel " + pr.nivel.nivel, "nivel actual: " + ["el valle", "la selva", "el nevado"][pr.nivel.nivel - 1], "perfil estimado: " + (pr.partidas >= 3 ? pr.perfil.perfil : "medio (inicial)")));
  main.appendChild(kpis);

  const rejilla = el("div", "d-rejilla");
  const c1 = tarjeta("Últimas partidas", "Cada barra es una partida; la altura son las estrellas que ganó.", "ancho2");
  if (h.length) c1.insertAdjacentHTML("beforeend", graficoPartidas(h));
  else c1.appendChild(el("p", "d-vacio", "Aparece cuando juegue su primera partida."));
  rejilla.appendChild(c1);

  const c2 = tarjeta("Resumen técnico", "", "resumen");
  const ul = el("ul", "d-lista");
  resumenTexto(e, pr).forEach((f) => ul.appendChild(el("li", null, f)));
  c2.appendChild(ul);
  rejilla.appendChild(c2);

  const c3 = tarjeta("Dominio de cada palabra", "Estimación de qué tan probable es que la acierte al primer intento, según sus partidas con esa palabra.", "ancho3");
  const grid = el("div", "dominio");
  pr.album.forEach((f) => {
    const estado = !f.veces ? "sin" : f.dominio >= 0.7 && f.veces >= 2 ? "bien" : f.dominio < 0.5 ? "mal" : "medio";
    const etiqueta = { sin: "sin jugar", bien: "dominada", medio: "en proceso", mal: "reforzar" }[estado];
    const celda = html(`<div class="dom ${estado}"><div class="dom-txt"><b></b><small></small><div class="mini-barra"><i style="width:${f.veces ? Math.round(100 * f.dominio) : 0}%"></i></div></div></div>`);
    celda.prepend(imagen(f, "dom-pic"));
    $("b", celda).textContent = f.label;
    $("small", celda).textContent = f.veces ? etiqueta + ": " + f.primer_intento + " de " + f.veces + " al primer intento" : etiqueta;
    grid.appendChild(celda);
  });
  c3.appendChild(grid);
  rejilla.appendChild(c3);

  const c4 = tarjeta("Ayudas que necesitó", "Veces que Yachi dio cada ayuda en todas sus partidas.");
  const max = Math.max(1, ...pr.ayudas.map((a) => a.veces));
  const barras = el("div", "ia-q ancho");
  pr.ayudas.forEach((a) => {
    const barra = el("div", "barra");
    const i = el("i");
    i.style.width = (100 * a.veces) / max + "%";
    barra.appendChild(i);
    barras.append(el("span", null, a.nombre), barra, el("span", "num", String(a.veces)));
  });
  c4.appendChild(barras);
  rejilla.appendChild(c4);

  const c5 = tarjeta("Resultados por nivel");
  const tn = html(`<table class="d-tabla"><thead><tr><th>Nivel (dibujos)</th><th>Partidas</th><th>Primer intento</th><th>Por sí mismo</th></tr></thead><tbody></tbody></table>`);
  [1, 2, 3].forEach((n) => {
    const d = pr.por_nivel[String(n)];
    $("tbody", tn).insertAdjacentHTML("beforeend", `<tr><td>${n} · ${["Valle", "Selva", "Nevado"][n - 1]} (${[4, 6, 8][n - 1]})</td><td>${d.partidas}</td><td>${porc(d.primer_intento)}</td><td>${porc(d.autonoma)}</td></tr>`);
  });
  const caja5 = el("div", "d-tabla-caja");
  caja5.appendChild(tn);
  c5.appendChild(caja5);
  rejilla.appendChild(c5);

  const c6 = tarjeta("Perfil estimado", "Probabilidad de cada perfil con sus últimas " + pr.perfil.partidas + " partidas (clasificador bayesiano).");
  c6.appendChild(barrasPerfil(pr.perfil.probabilidades, pr.perfil.perfil));
  rejilla.appendChild(c6);

  const c7 = tarjeta("Detalle de las últimas partidas", "", "ancho3");
  if (!h.length) c7.appendChild(el("p", "d-vacio", "Sin partidas todavía."));
  else {
    const caja = el("div", "d-tabla-caja");
    const td = html(`<table class="d-tabla ancha"><thead><tr><th>Fecha</th><th>Palabra</th><th>Nivel</th><th>Intentos</th><th>Resultado</th><th>Figurita</th><th>Ayudas de Yachi</th><th>Agente</th>
      <th>Segundos</th></tr></thead><tbody></tbody></table>`);
    const nombres = Object.fromEntries(pr.album.map((f) => [f.clave, f.label]));
    h.slice(-15).reverse().forEach((r) => {
      const tr = el("tr");
      [fechaCorta(r.fecha), nombres[r.objetivo] || r.escenario, String(r.nivel), String(r.intentos), r.resultado === "autonoma" ? "por sí mismo" : "con ayuda fuerte",
        NOMBRE_NIVEL[r.estrellas] || "", (r.acciones || []).map((a) => NOMBRE_AYUDA[a] || a).join(", ") || "ninguna", NOMBRE_POLITICA[r.politica] || r.politica || "",
        r.duracion != null ? String(r.duracion) : ""].forEach((x, k) => {
        const c = el("td", k === 4 ? (r.resultado === "autonoma" ? "bien" : "mal") : "", x);
        tr.appendChild(c);
      });
      $("tbody", td).appendChild(tr);
    });
    caja.appendChild(td);
    c7.appendChild(caja);
  }
  rejilla.appendChild(c7);
  main.appendChild(rejilla);
}

function grupo(etiqueta, opciones, actual, alElegir) {
  const g = html(`<div class="d-grupo"><span class="d-lab"></span><div class="chips" role="group"></div></div>`);
  $(".d-lab", g).textContent = etiqueta;
  const caja = $(".chips", g);
  opciones.forEach(([valor, nombre]) => {
    const b = el("button", "chip", nombre);
    b.setAttribute("aria-pressed", String(String(valor) === String(actual)));
    b.addEventListener("click", () => {
      $$("button", caja).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      alElegir(valor);
    });
    caja.appendChild(b);
  });
  return g;
}

function tabAgente(main) {
  const a = datos.ajustes();
  const info = motor.info();
  const tabla = motor.tablaQ();
  const e = datos.estudiante(elegido);
  main.appendChild(cabecera("Cómo decide la IA", "Esta sección es técnica. Tres piezas trabajan juntas: el director elige la palabra y el nivel, la ganancia de información (ID3) elige el contenido de cada pista y el agente Q-learning decide qué ayuda dar después de cada error."));
  const rejilla = el("div", "d-rejilla");

  const c1 = tarjeta("Configuración del agente", "Se aplica desde la siguiente adivinanza. El nivel y el largo de las aventuras están en Ajustes.");
  c1.append(
    grupo("Agente de ayudas", [["q_learning", "Q-learning"], ["escalera_id3", "Escalera ID3 (baseline)"], ["aleatoria", "Al azar"]], a.politica, (v) => datos.cambiarAjuste("politica", v)),
    grupo("Perfil del estudiante", [["auto", "Automático"], ["bajo", "Bajo"], ["medio", "Medio"], ["alto", "Alto"]], a.perfil, (v) => datos.cambiarAjuste("perfil", v)),
    interruptor("Panel «Así decide la IA» en la adivinanza", "Pone un botón del cerebro en la pantalla del juego con las decisiones del agente. Es para demostraciones: déjalo apagado cuando juegan los estudiantes.", "botonIA"));
  rejilla.appendChild(c1);

  const c2 = tarjeta("Juego libre", "Para practicar una palabra o mostrar cómo decide el agente. La partida se guarda en el historial de " + datos.activo().apodo + ".");
  const libre = { objetivo: info.respuestas[0].clave, nivel: "1" };
  const selPalabra = html(`<select aria-label="Palabra"></select>`);
  info.respuestas.forEach((r) => {
    const o = el("option", null, r.label + " (" + r.categoria + ")");
    o.value = r.clave;
    selPalabra.appendChild(o);
  });
  selPalabra.addEventListener("change", () => {
    libre.objetivo = selPalabra.value;
  });
  const fila = el("div", "d-grupo");
  fila.append(el("span", "d-lab", "Palabra"), selPalabra);
  c2.append(fila, grupo("Nivel", [["1", "1"], ["2", "2"], ["3", "3"]], "1", (v) => {
    libre.nivel = v;
  }));
  const acc = el("div", "d-fila-acc");
  acc.appendChild(boton("Jugar esta adivinanza", "jugar", () => ir("juego", { modo: "libre", objetivo: libre.objetivo, nivel: libre.nivel }), ""));
  c2.appendChild(acc);
  rejilla.appendChild(c2);

  const c0 = tarjeta("Cómo se conectan las piezas");
  const pasos = el("ol", "d-pasos");
  ["Al empezar cada aventura, el director fija el nivel y el lugar del mapa (valle, selva o nevado) con las aventuras anteriores.",
    "En cada estación, el director elige la palabra con el dominio que estima del estudiante.",
    "Yachi dice la adivinanza con las pistas que dejan una sola respuesta en el tablero.",
    "Si el estudiante se equivoca, el agente Q-learning decide qué tipo de ayuda dar.",
    "Si la ayuda es una pista, se usa la de mayor ganancia de información (ID3).",
    "Al terminar, la partida actualiza el perfil estimado y el dominio de la palabra."].forEach((t) => pasos.appendChild(el("li", null, t)));
  c0.appendChild(pasos);
  rejilla.appendChild(c0);

  const c3 = tarjeta("Qué elegiría el director ahora", "Para " + e.apodo + ". Cada palabra recibe una prioridad: 1 menos una muestra de su dominio (Thompson), más un bono si falta en el álbum.", "ancho2");
  const zona = el("div");
  const muestrear = () => {
    const enCurso = e.aventura && e.aventura.hechas.length < e.aventura.total ? e.aventura : null;
    const cfg = { historial: e.historial, nivel: a.nivel, aventura: enCurso ? enCurso.id : null, excluir: enCurso ? enCurso.hechas.map((h) => h.clave) : [] };
    if (enCurso && enCurso.elegido) Object.assign(cfg, { nivel: enCurso.nivel, elegido: true });
    if (enCurso && enCurso.solo) cfg.solo = enCurso.solo;
    const plan = motor.plan(cfg);
    zona.replaceChildren(el("p", "d-nota", "Nivel " + plan.nivel.nivel + (enCurso ? " (el de la aventura en curso)" : " (el de su próxima aventura)") + ": " + plan.nivel.motivo + "."), listaCandidatos(plan.candidatos));
  };
  muestrear();
  c3.appendChild(zona);
  const acc3 = el("div", "d-fila-acc");
  acc3.appendChild(boton("Volver a muestrear", "repetir", muestrear));
  c3.appendChild(acc3);
  rejilla.appendChild(c3);

  const pr = motor.progreso(e.historial);
  const c5 = tarjeta("Perfil que ve el agente", "Para " + e.apodo + ", con sus últimas " + pr.perfil.partidas + " partidas. Con menos de 3 partidas el agente usa «medio».");
  c5.appendChild(barrasPerfil(pr.perfil.probabilidades, pr.perfil.perfil));
  c5.appendChild(el("p", "d-nota", "El perfil entra al estado del agente: con perfil bajo prefiere pistas fuertes antes; con perfil alto, repetir la adivinanza."));
  rejilla.appendChild(c5);

  const c4 = tarjeta("Explorador de la tabla Q", "La tabla tiene " + Object.keys(tabla.q).length + " estados aprendidos con " + Number(tabla.episodios_por_semilla).toLocaleString("es-PE") +
    " episodios por semilla (" + tabla.semillas.length + " semillas, γ = " + tabla.gamma + "). Elige un estado para ver el valor de cada ayuda.", "ancho3");
  const est = { perfil: "medio", errores: "1", ultima: "NINGUNA", tipo: "lejos", activos: "3-4", comun: "1", fuerte: "1", repetir: "1" };
  const campos = [["perfil", "Perfil", [["bajo", "bajo"], ["medio", "medio"], ["alto", "alto"]]], ["errores", "Errores", [["1", "1"], ["2", "2"], ["3", "3"]]],
    ["ultima", "Última ayuda", [["NINGUNA", "ninguna"]].concat(ORDEN_AYUDAS.slice(0, 4).map((x) => [x, NOMBRE_AYUDA[x]]))], ["tipo", "Tipo de error", [["cerca", "cerca"], ["lejos", "lejos"]]],
    ["activos", "Pictogramas que quedan", [["2", "2"], ["3-4", "3 o 4"], ["5+", "5 o más"]]], ["comun", "Queda pista común", [["1", "sí"], ["0", "no"]]],
    ["fuerte", "Queda pista fuerte", [["1", "sí"], ["0", "no"]]], ["repetir", "Puede repetir", [["1", "sí"], ["0", "no"]]]];
  const form = el("div", "q-form");
  const salida = el("div", "q-salida");
  const selects = {};
  const ver = () => {
    const clave = [est.perfil, est.errores, est.ultima, est.tipo, est.activos, est.comun, est.fuerte, est.repetir].join("|");
    const q = tabla.q[clave];
    salida.replaceChildren(chipsEstado(clave.split("|")));
    if (!q) {
      salida.appendChild(el("p", "d-vacio", "Este estado no apareció en el entrenamiento. Si pasa en una partida, el agente usa la escalera del baseline como respaldo."));
      return;
    }
    const validas = ORDEN_AYUDAS.filter((x) => x in q);
    const mejor = validas.reduce((m, x) => (q[x] > q[m] ? x : m), validas[0]);
    salida.appendChild(barrasQ(q, validas, mejor));
    const visitas = tabla.visitas && tabla.visitas[clave];
    const total = visitas && typeof visitas === "object" ? Object.values(visitas).reduce((s, x) => s + Number(x), 0) : visitas;
    const p = el("p", "ia-decision");
    p.append(document.createTextNode("El agente elige: "), el("b", null, NOMBRE_AYUDA[mejor]), document.createTextNode(total ? ". Visitas en el entrenamiento: " + Math.round(total).toLocaleString("es-PE") + "." : "."));
    salida.appendChild(p);
  };
  campos.forEach(([k, nombre, ops]) => {
    const lab = html(`<label><span></span><select></select></label>`);
    $("span", lab).textContent = nombre;
    const s = $("select", lab);
    ops.forEach(([v, n]) => {
      const o = el("option", null, n);
      o.value = v;
      s.appendChild(o);
    });
    s.value = est[k];
    s.addEventListener("change", () => {
      est[k] = s.value;
      ver();
    });
    selects[k] = s;
    form.appendChild(lab);
  });
  const ejemplos = el("div", "chips");
  [["Primer error, perfil bajo, lejos", { perfil: "bajo", errores: "1", ultima: "NINGUNA", tipo: "lejos", activos: "3-4", comun: "1", fuerte: "1", repetir: "1" }],
    ["Primer error, perfil alto, cerca", { perfil: "alto", errores: "1", ultima: "NINGUNA", tipo: "cerca", activos: "3-4", comun: "1", fuerte: "1", repetir: "1" }],
    ["Segundo error después de repetir", { perfil: "medio", errores: "2", ultima: "REPETIR", tipo: "cerca", activos: "3-4", comun: "1", fuerte: "1", repetir: "0" }],
    ["Tercer error después de una pista fuerte", { perfil: "bajo", errores: "3", ultima: "PISTA_FUERTE", tipo: "lejos", activos: "5+", comun: "0", fuerte: "0", repetir: "0" }]].forEach(([nombre, valores]) => {
    const b = el("button", "chip", nombre);
    b.addEventListener("click", () => {
      Object.assign(est, valores);
      Object.keys(selects).forEach((k) => {
        selects[k].value = est[k];
      });
      ver();
    });
    ejemplos.appendChild(b);
  });
  c4.append(ejemplos, form, salida);
  ver();
  rejilla.appendChild(c4);
  main.appendChild(rejilla);
}

function interruptor(etiqueta, detalle, clave, alCambiar) {
  const a = datos.ajustes();
  const f = html(`<label class="interruptor"><input type="checkbox"><span class="pista-int"></span><span class="int-txt"><b></b><small></small></span></label>`);
  $("b", f).textContent = etiqueta;
  $("small", f).textContent = detalle;
  const c = $("input", f);
  c.checked = !!a[clave];
  c.addEventListener("change", () => {
    datos.cambiarAjuste(clave, c.checked);
    if (alCambiar) alCambiar(c.checked);
  });
  return f;
}

let llenarVoces = null;

function selectorVoz() {
  const g = html(`<div class="d-grupo d-voz"><span class="d-lab">Voz del narrador</span><select aria-label="Voz del narrador"></select>
    <p class="d-nota">Son las voces en español de este equipo. Las que dicen «Natural» u «Online» (en Microsoft Edge) y las de Google suenan más alegres y menos robóticas.</p></div>`);
  const sel = $("select", g);
  const llenar = () => {
    const voces = audio.vocesEspanol();
    const actual = datos.ajustes().vozNombre;
    sel.replaceChildren();
    const auto = el("option", null, "Automática: " + (voces[0] ? voces[0].name : "la del equipo"));
    auto.value = "";
    sel.appendChild(auto);
    voces.forEach((v) => {
      const o = el("option", null, v.name + " (" + v.lang + ")");
      o.value = v.name;
      sel.appendChild(o);
    });
    sel.value = voces.some((v) => v.name === actual) ? actual : "";
  };
  llenar();
  if ("speechSynthesis" in window && typeof speechSynthesis.addEventListener === "function") {
    if (llenarVoces) speechSynthesis.removeEventListener("voiceschanged", llenarVoces);
    llenarVoces = llenar;
    speechSynthesis.addEventListener("voiceschanged", llenar);
  }
  sel.addEventListener("change", () => {
    datos.cambiarAjuste("vozNombre", sel.value);
    audio.elegirVoz();
    audio.hablar("¡Hola! Así sueno ahora. ¡Vamos a adivinar!");
  });
  return g;
}

function tabAjustes(main) {
  main.appendChild(cabecera("Ajustes"));
  const rejilla = el("div", "d-rejilla");
  const a = datos.ajustes();
  const c0 = tarjeta("Juego", "En automático, el juego sube o baja de nivel según cómo le va a cada estudiante. Los cambios se aplican desde la siguiente aventura.");
  c0.append(
    grupo("Nivel", [["auto", "Automático"], ["1", "Valle: 4 dibujos"], ["2", "Selva: 6 dibujos"], ["3", "Nevado: 8 dibujos"]], a.nivel, (v) => datos.cambiarAjuste("nivel", v)),
    grupo("Adivinanzas por aventura", [[3, "3"], [5, "5"], [8, "8"]], a.estaciones, (v) => datos.cambiarAjuste("estaciones", Number(v))));
  rejilla.appendChild(c0);
  const c1 = tarjeta("Sonido y movimiento");
  c1.append(interruptor("Sonido", "Voz y efectos. También se cambia con el botón del parlante.", "sonido", () => document.dispatchEvent(new Event("pictoadivina:ajustes"))),
    interruptor("Voz", "Lee las adivinanzas y las ayudas con la voz en español del dispositivo.", "voz"),
    interruptor("Modo narrador", "La voz cuenta lo que pasa en un recuadro y Yachi responde con gestos, sin mover el pico. Si lo apagas, Yachi habla con globos.", "narrador", () => document.dispatchEvent(new Event("pictoadivina:ajustes"))),
    interruptor("Animaciones suaves", "Quita el confeti y los movimientos repetidos para estudiantes sensibles a los estímulos.", "suave", () => document.dispatchEvent(new Event("pictoadivina:ajustes"))));
  c1.appendChild(selectorVoz());
  const prueba = el("div", "d-fila-acc");
  prueba.appendChild(boton("Probar la voz", "sonido", () => audio.hablar("¡Hola! Él es Yachi. ¡Vamos a adivinar!")));
  c1.appendChild(prueba);
  rejilla.appendChild(c1);

  const c2 = tarjeta("Copia de seguridad", "Los datos viven en este navegador. Descarga una copia para llevarlos a otra computadora o guardarlos.");
  const acc = el("div", "d-fila-acc");
  const archivo = html(`<input type="file" accept="application/json,.json" hidden>`);
  archivo.addEventListener("change", async () => {
    if (!archivo.files[0]) return;
    try {
      datos.restaurar(await archivo.files[0].text());
      app.progreso = null;
      elegido = null;
      document.dispatchEvent(new Event("pictoadivina:ajustes"));
      aviso("Copia restaurada.");
      pintar();
    } catch (err) {
      aviso("No se pudo restaurar: " + err.message, "error");
    }
  });
  acc.append(boton("Descargar copia", "descargar", () => descargar("pictoadivina_copia_" + new Date().toISOString().slice(0, 10) + ".json", datos.copia(), "application/json")),
    boton("Restaurar copia", "subir", () => archivo.click()), archivo,
    boton("Borrar todos los datos", "basura", async () => {
      if (await confirmar("¿Borrar todos los datos?", "Se borran todos los estudiantes, sus álbumes y sus partidas de este navegador.", "Sí, borrar todo", "Cancelar")) {
        datos.borrarTodo();
        app.progreso = null;
        elegido = null;
        pintar();
      }
    }));
  c2.appendChild(acc);
  rejilla.appendChild(c2);

  const info = motor.info();
  const c3 = tarjeta("Acerca de PictoAdivina", "", "ancho3");
  c3.append(el("p", "d-parrafo", "Juego de adivinanzas con pictogramas para la Asociación Educativa Kallpa. Trabajo del curso Inteligencia Artificial (1ASI0404), UPC, Grupo 3: " +
    "Lieserl Ayala, Mateo Monge, Antony Quito y David Ramos."),
  el("p", "d-parrafo", "El juego tiene " + info.respuestas.length + " palabras, " + info.banco + " tableros preconfigurados y una tabla Q de " + info.estados_q +
      " estados. Todo funciona en el navegador, sin servidor y sin enviar datos."),
  el("p", "d-parrafo", CREDITOS));
  rejilla.appendChild(c3);
  main.appendChild(rejilla);
}

export function montarDocente() {
  montar();
  registrar("docente", { mostrar });
}
