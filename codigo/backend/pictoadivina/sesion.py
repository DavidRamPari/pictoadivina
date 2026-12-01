"""Puente entre la interfaz web (Pyodide) y el motor: cada función recibe y devuelve JSON."""

import datetime
import json
import random
import time

from . import informacion as info
from . import progreso
from .consejos import consejos
from .banco import cargar_banco
from .datos import RUTA_Q, cargar_catalogo, leer_json
from .director import elegir_escenario, lugares, nivel_sugerido, planificar
from .juego import ACCIONES, MAX_INTENTOS, NIVEL_AYUDA, NOMBRE_AYUDA, Juego
from .lenguaje import frase_pista
from .perfil import EstimadorPerfil
from .politicas import EscaleraID3, PoliticaAleatoria, PoliticaQ
from .simulador import PERFILES, simular_partida

POLITICAS = {"q_learning": "Agente Q-learning", "escalera_id3": "Escalera fija (baseline ID3)", "aleatoria": "Aleatoria"}
RESPUESTA = {"REPETIR": "Explica el error y repite la adivinanza", "PISTA": "Explica el error y da otra pista",
             "PISTA_FUERTE": "Explica el error y da una pista fuerte", "DOS_OPCIONES": "Explica el error y deja solo dos",
             "MODELAR": "Explica el error y muestra la respuesta", "VICTORIA": "Lo felicita"}


class Sesion:
    """Una sesión de juego en el navegador o en un notebook: crea partidas y arma la vista para la interfaz."""

    def __init__(self, catalogo=None, tabla_q=None, semilla=None):
        self.cat = catalogo or cargar_catalogo()
        if tabla_q is None:
            try:
                tabla_q = leer_json(RUTA_Q)["q"]
            except (OSError, KeyError, ValueError):
                tabla_q = {}
        self.tabla = tabla_q
        self.banco = cargar_banco(self.cat)
        self.rng = random.Random(semilla)
        self.juego = None
        self.eventos = []
        self.config = {}
        self.jugados = []
        self.plan = None

    def crear_politica(self, nombre):
        if nombre == "escalera_id3" or (nombre == "q_learning" and not self.tabla):
            return EscaleraID3()
        if nombre == "aleatoria":
            return PoliticaAleatoria(self.rng.randrange(1 << 30))
        return PoliticaQ(self.tabla)

    def nueva(self, nivel=None, escenario=None, politica="q_learning", perfil="auto", historial=None, semilla=None,
              modo="libre", objetivo=None, excluir=None, aventura=None, solo=None, elegido=False):
        """Empieza una partida: con un escenario pedido se usa ese; en modo aventura el director elige palabra y nivel;
        con una palabra pedida se saca un tablero del banco; si no, sale un escenario oficial al azar."""
        if semilla is not None:
            self.rng = random.Random(semilla)
        historial = historial or []
        estimacion = EstimadorPerfil.desde_historial(historial).resumen()
        perfil_usado = estimacion["perfil"] if perfil in (None, "", "auto") else perfil
        self.plan = None
        esc = self.buscar_escenario(escenario)
        if esc is not None:
            pass
        elif modo == "aventura":
            self.plan = planificar(self.cat, self.banco, historial, self.rng, excluir or (), nivel, aventura, solo, elegido)
            esc = self.plan["escenario"]
        elif objetivo in self.cat.respuestas:
            nivel = int(nivel) if str(nivel) in ("1", "2", "3") else nivel_sugerido(historial)["nivel"]
            esc = elegir_escenario(self.banco, objetivo, nivel, historial, self.rng)
        else:
            nivel = int(nivel) if str(nivel) in ("1", "2", "3") else self.rng.choice([1, 2, 3])
            esc = self.cat.por_id[self.elegir_escenario(nivel, historial)]
        self.jugados.append(esc["id"])
        self.config = {"politica": politica if politica in POLITICAS else "q_learning", "perfil": perfil_usado,
                       "perfil_fuente": "automático" if perfil in (None, "", "auto") else "educador", "estimacion": estimacion}
        self.juego = Juego(self.cat, politica=self.crear_politica(self.config["politica"]), perfil=perfil_usado,
                           semilla=self.rng.randrange(1 << 30))
        mensajes = self.juego.iniciar(esc)
        self._registrar(None, None, mensajes)
        return self._vista(mensajes)

    def buscar_escenario(self, id_escenario):
        """Escenario oficial o del banco con ese id (para pedir una adivinanza exacta desde el educador o las pruebas)."""
        if not id_escenario:
            return None
        if id_escenario in self.cat.por_id:
            return self.cat.por_id[id_escenario]
        for niveles in self.banco.values():
            for lista in niveles.values():
                for e in lista:
                    if e["id"] == id_escenario:
                        return e
        return None

    def elegir_escenario(self, nivel, historial):
        """Escenario al azar del nivel sin repetir hasta pasar por todos; cada vuelta sale en otro orden."""
        ids = [e["id"] for e in self.cat.escenarios_nivel(nivel)]
        jugados = [e for e in [r.get("escenario") for r in historial] + self.jugados if e in ids]
        ciclo = set()
        for e in jugados:
            ciclo.add(e)
            if len(ciclo) == len(ids):
                ciclo = set()
        libres = [e for e in ids if e not in ciclo]
        if not ciclo and jugados and len(ids) > 1:
            libres = [e for e in libres if e != jugados[-1]]
        return self.rng.choice(libres)

    def elegir(self, clave):
        """Toque del jugador sobre un pictograma del tablero."""
        e = self.juego.estado if self.juego else None
        if e is None or e.terminado or clave not in e.activos():
            return {"ignorado": True}
        mensajes = self.juego.elegir(clave)
        correcto = clave == e.objetivo
        self._registrar(clave, correcto, mensajes)
        return self._vista(mensajes, {"clave": clave, "correcto": correcto})

    def _registrar(self, clave, correcto, mensajes):
        e = self.juego.estado
        tipo = next((m.tipo for m in reversed(mensajes) if m.tipo != "ERROR"), "")
        self.eventos.append({"hora": time.strftime("%H:%M:%S"), "escenario": e.escenario, "intento": e.intentos,
                             "toco": self.cat.nombre(clave) if clave else None, "correcto": correcto,
                             "respuesta": RESPUESTA.get(tipo, "Nueva adivinanza") if clave else "Nueva adivinanza"})

    def _picto(self, clave):
        return self.cat.picto(clave)

    def _voz(self, mensajes):
        partes = [m.texto for m in mensajes if m.tipo != "ADIVINANZA"]
        return " ".join(p if p[-1] in ".!?" else p + "." for p in partes if p)

    def _vista(self, mensajes, ultimo=None):
        j, e = self.juego, self.juego.estado
        tablero = []
        for c in e.tablero:
            if e.terminado and c == e.objetivo:
                est = "correcto"
            elif c in e.descartados:
                est = "error"
            elif c in e.ocultos:
                est = "oculto"
            else:
                est = "activo"
            tablero.append(dict(self._picto(c), estado=est))
        decision = j.decisiones[-1] if j.decisiones and ultimo and not ultimo["correcto"] else None
        agente = {"politica": self.config["politica"], "politica_nombre": POLITICAS[self.config["politica"]],
                  "perfil": self.config["perfil"], "perfil_fuente": self.config["perfil_fuente"],
                  "estimacion": self.config["estimacion"], "decision": None}
        if decision:
            agente["decision"] = {"accion": decision["accion"], "nombre": NOMBRE_AYUDA[decision["accion"]],
                                  "estado": decision["estado"], "validas": decision["validas"],
                                  "detalle": _limpiar(decision["detalle"])}
        vista = {"escenario": e.escenario, "nivel": e.nivel, "tablero": tablero,
                 "mensajes": [{"tipo": m.tipo, "texto": m.texto, "pictos": [self._picto(p) for p in m.pictos]} for m in mensajes],
                 "voz": self._voz(mensajes), "pistas": [{"tipo": p.tipo, "texto": p.texto, "pictos": [self._picto(x) for x in p.pictos]} for p in e.pistas],
                 "ayudas": [{"accion": a, "nombre": NOMBRE_AYUDA[a], "nivel": NIVEL_AYUDA[a]} for a in e.acciones],
                 "ayuda_actual": e.acciones[-1] if e.acciones else None, "escalera": [{"accion": a, "nombre": NOMBRE_AYUDA[a]} for a in ACCIONES],
                 "intentos": e.intentos, "errores": e.errores, "max_intentos": MAX_INTENTOS, "terminado": e.terminado,
                 "resultado": e.resultado, "estrellas": e.estrellas, "ultimo": ultimo, "agente": agente,
                 "objetivo": dict(self._picto(e.objetivo), categoria=self.cat.categoria(e.objetivo), nombre=self.cat.con_articulo(e.objetivo)),
                 "eventos": self.eventos[-8:][::-1], "director": self._plan_visible()}
        if e.terminado:
            vista["resumen"] = dict(j.resumen(), politica=self.config["politica"], perfil=self.config["perfil"])
        return vista


    def _plan_visible(self):
        """Explicación del director para el panel del educador (sin el tablero)."""
        if not self.plan:
            return None
        return {"nivel": self.plan["nivel"], "motivo": self.plan["motivo"],
                "candidatos": [dict(c, picto=self.cat.picto(c["clave"])) for c in self.plan["candidatos"]]}

    def ficha(self, clave):
        """Ficha de una palabra del álbum: todas las pistas verdaderas con sus pictogramas."""
        cat = self.cat
        pistas = [("categoria", cat.categoria(clave), "categoria")]
        pistas += [(a, v, "comun") for a, v in info.opciones(cat, clave, cat.atributos_comunes(clave))]
        pistas += [(a, v, "fuerte") for a, v in info.opciones(cat, clave, cat.atributos_fuertes(clave))]
        lista = []
        for atributo, valor, tipo in pistas:
            pictos, texto = frase_pista(atributo, valor)
            lista.append({"tipo": tipo, "texto": texto, "pictos": [cat.picto(p) for p in pictos]})
        return {"picto": cat.picto(clave), "categoria": cat.categoria(clave), "nombre": cat.con_articulo(clave), "pistas": lista}

    def historial_demo(self, semilla=11, aventuras=4, estaciones=5, reservar=0, dias=12):
        """Historial simulado de un estudiante de demostración: juega aventuras con el director y el agente Q-learning."""
        rng = random.Random(semilla)
        claves = list(self.cat.respuestas)
        dificiles = set(rng.sample(claves, 5))
        reservadas = set(rng.sample([k for k in claves if k not in dificiles], reservar)) if reservar else set()
        politica = self.crear_politica("q_learning")
        inicio = datetime.datetime.now().replace(hour=9, minute=10, second=0, microsecond=0) - datetime.timedelta(days=dias)
        historial = []
        for a in range(aventuras):
            momento = inicio + datetime.timedelta(days=round(a * (dias - 1) / max(1, aventuras - 1)), minutes=rng.randint(0, 90))
            usadas = set(reservadas)
            for est in range(estaciones):
                plan = planificar(self.cat, self.banco, historial, rng, usadas, aventura="demo-%d" % (a + 1))
                usadas.add(plan["objetivo"])
                real = PERFILES["bajo"] if plan["objetivo"] in dificiles else PERFILES["medio"]
                visto = EstimadorPerfil.desde_historial(historial).perfil()
                reg, _ = simular_partida(self.cat, plan["escenario"], real, politica, rng, perfil_agente=visto)
                duracion = 14 + 11 * reg["intentos"] + rng.randint(0, 12)
                momento += datetime.timedelta(seconds=duracion + rng.randint(8, 25))
                historial.append({"fecha": momento.isoformat(timespec="seconds"), "escenario": reg["escenario"], "nivel": reg["nivel"],
                                  "objetivo": reg["objetivo"], "intentos": reg["intentos"], "errores": reg["errores"],
                                  "resultado": reg["resultado"], "estrellas": reg["estrellas"], "acciones": reg["acciones"],
                                  "costo": reg["costo"], "primer_intento": reg["primer_intento"], "perfil": visto,
                                  "politica": "q_learning", "aventura": "demo-%d" % (a + 1), "estacion": est + 1,
                                  "fin_aventura": est == estaciones - 1, "duracion": duracion})
        return historial


def _limpiar(x):
    """Convierte tuplas y valores raros en tipos JSON."""
    if isinstance(x, dict):
        return {str(k): _limpiar(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [_limpiar(v) for v in x]
    return x


_SESION = None


def sesion():
    global _SESION
    if _SESION is None:
        _SESION = Sesion()
    return _SESION


def nueva_json(config_json="{}"):
    cfg = json.loads(config_json or "{}")
    return json.dumps(sesion().nueva(**cfg), ensure_ascii=False)


def elegir_json(clave):
    return json.dumps(sesion().elegir(clave), ensure_ascii=False)


def perfil_json(historial_json="[]"):
    return json.dumps(EstimadorPerfil.desde_historial(json.loads(historial_json or "[]")).resumen(), ensure_ascii=False)


def progreso_json(historial_json="[]"):
    """Álbum, medallas, tasas y nivel sugerido de un estudiante a partir de su historial."""
    historial = json.loads(historial_json or "[]")
    datos = progreso.resumen(sesion().cat, historial)
    datos["nivel"] = nivel_sugerido(historial)
    datos["lugares"] = lugares(historial)
    return json.dumps(datos, ensure_ascii=False)


def consejos_json(config_json="{}"):
    """Lo que Yachi dice cuando lo tocan en la pantalla de inicio, según el historial del estudiante."""
    cfg = json.loads(config_json or "{}")
    return json.dumps(consejos(sesion().cat, cfg.get("historial") or [], cfg.get("semilla")), ensure_ascii=False)


def ficha_json(clave):
    return json.dumps(sesion().ficha(clave), ensure_ascii=False)


def demo_json(config_json="{}"):
    return json.dumps(sesion().historial_demo(**json.loads(config_json or "{}")), ensure_ascii=False)


def plan_json(config_json="{}"):
    """Lo que elegiría el director ahora para un historial, sin empezar la partida (para el panel del educador)."""
    cfg = json.loads(config_json or "{}")
    s = sesion()
    plan = planificar(s.cat, s.banco, cfg.get("historial") or [], random.Random(cfg.get("semilla")), cfg.get("excluir") or (), cfg.get("nivel"),
                      cfg.get("aventura"), cfg.get("solo"), cfg.get("elegido", False))
    return json.dumps({"nivel": plan["nivel"], "motivo": plan["motivo"], "objetivo": s.cat.picto(plan["objetivo"]),
                       "candidatos": [dict(c, picto=s.cat.picto(c["clave"])) for c in plan["candidatos"]]}, ensure_ascii=False)


def info_json():
    """Datos fijos para la interfaz: palabras, escenarios, políticas, medallas y atribución de ARASAAC."""
    s = sesion()
    cat = s.cat
    return json.dumps({"escenarios": [{"id": e["id"], "nivel": e["nivel"], "n": len(e["tablero"])} for e in cat.escenarios],
                       "respuestas": [dict(cat.picto(k), categoria=cat.categoria(k)) for k in cat.respuestas],
                       "banco": sum(len(v) for niveles in s.banco.values() for v in niveles.values()),
                       "politicas": POLITICAS, "ayudas": [{"accion": a, "nombre": NOMBRE_AYUDA[a]} for a in ACCIONES],
                       "fuente": cat.fuente, "tabla_q": bool(s.tabla), "estados_q": len(s.tabla),
                       "pictos": {k: cat.picto(k) for k in ("hola", "adivinar", "escuchar", "mirar", "tocar", "muy bien")}},
                      ensure_ascii=False)
