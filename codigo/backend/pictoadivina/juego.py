"""Reglas del juego: estado de la partida, ayudas de Yachi y respuesta a cada toque del jugador."""

import random
from dataclasses import dataclass, field

from . import informacion as info
from .lenguaje import ANIMO, FELICITA, Variedad, frase_negativa, frase_pista, unir_adivinanza

MAX_INTENTOS = 5
ACCIONES = ("REPETIR", "PISTA", "PISTA_FUERTE", "DOS_OPCIONES", "MODELAR")
NIVEL_AYUDA = {"REPETIR": 0, "PISTA": 1, "PISTA_FUERTE": 2, "DOS_OPCIONES": 3, "MODELAR": 4}
COSTO_AYUDA = {"REPETIR": 0.2, "PISTA": 0.5, "PISTA_FUERTE": 1.0, "DOS_OPCIONES": 2.0, "MODELAR": 3.0}
NOMBRE_AYUDA = {"REPETIR": "Repetir", "PISTA": "Pista", "PISTA_FUERTE": "Pista fuerte",
                "DOS_OPCIONES": "Quedan dos", "MODELAR": "Te lo muestro"}

FRASES = {
    "animo": ANIMO,
    "felicita3": FELICITA[3],
    "felicita2": FELICITA[2],
    "felicita1": FELICITA[1],
    "repetir": ["Escucha otra vez:", "Te lo repito:", "Mira y escucha de nuevo:"],
    "pista": ["Otra pista:", "Te doy una pista:", "Escucha esta pista:"],
    "fuerte": ["Pista fuerte:", "Una pista muy fácil:", "Esta pista te va a ayudar:"],
    "dos": ["Mira, ahora solo quedan dos. ¿Cuál es?", "Te dejo solo dos. ¿Cuál es?"],
    "modelar": ["¡Es %s! Ahora toca su dibujo", "Mira, es %s. Tócalo tú"],
}


@dataclass
class Pista:
    atributo: str
    valor: object
    tipo: str
    pictos: list
    texto: str


@dataclass
class Mensaje:
    tipo: str
    pictos: list
    texto: str


@dataclass
class Estado:
    escenario: str
    nivel: int
    tablero: list
    objetivo: str
    pistas: list = field(default_factory=list)
    descartados: list = field(default_factory=list)
    ocultos: list = field(default_factory=list)
    toques: list = field(default_factory=list)
    acciones: list = field(default_factory=list)
    errores: int = 0
    intentos: int = 0
    tipo_error: str = "ninguno"
    costo: float = 0.0
    terminado: bool = False
    resultado: str = None
    estrellas: int = 0

    def activos(self):
        return [i for i in self.tablero if i not in self.descartados and i not in self.ocultos]

    @property
    def ultima_accion(self):
        return self.acciones[-1] if self.acciones else "NINGUNA"

    def usados(self):
        return {p.atributo for p in self.pistas}


def con_mayuscula(texto):
    return texto[:1].upper() + texto[1:]


def con_minuscula(texto):
    return texto[:1].lower() + texto[1:]


def clave_estado(s):
    """Clave de texto de un estado discreto, para guardar la tabla Q en JSON."""
    return "|".join(str(x) for x in s)


def tramo_activos(n):
    return "2" if n <= 2 else ("3-4" if n <= 4 else "5+")


class Juego:
    """Partida de PictoAdivina: Yachi plantea la adivinanza y responde cada toque con la ayuda que elige la política."""

    def __init__(self, catalogo, politica=None, perfil="medio", semilla=None):
        self.cat = catalogo
        self.politica = politica
        self.perfil = perfil
        self.rng = random.Random(semilla)
        self.frases = {k: Variedad(v, self.rng) for k, v in FRASES.items()}
        self.estado = None
        self.decisiones = []

    def iniciar(self, escenario, adivinanza=None):
        """Arma el tablero, plantea la pregunta inicial y las pistas de la adivinanza."""
        esc = escenario if isinstance(escenario, dict) else self.cat.por_id[escenario]
        tablero = list(esc["tablero"])
        self.rng.shuffle(tablero)
        e = Estado(esc.get("id", "libre"), int(esc["nivel"]), tablero, esc["objetivo"])
        self.estado = e
        self.decisiones = []
        cat = self.cat.categoria(e.objetivo)
        e.pistas.append(self._pista("categoria", cat, "categoria"))
        if adivinanza is None:
            adivinanza = info.adivinanza_inicial(self.cat, tablero, e.objetivo, e.nivel, self.rng)
        for a, v in adivinanza:
            e.pistas.append(self._pista(a, v, "comun"))
        textos = [p.texto for p in e.pistas[1:]]
        pregunta = Mensaje("PREGUNTA", ["adivinar", "¿qué?", cat], "¡Adivina qué %s es!" % cat)
        mensajes = [pregunta] + [Mensaje("ADIVINANZA", p.pictos, p.texto) for p in e.pistas[1:]]
        mensajes[0].texto = pregunta.texto + (" " + unir_adivinanza(textos) if textos else "")
        return mensajes

    def _pista(self, atributo, valor, tipo):
        pictos, texto = frase_pista(atributo, valor)
        return Pista(atributo, valor, tipo, pictos, texto)

    def activos(self):
        return self.estado.activos()

    def tipo_de_error(self, item):
        """«cerca» si el pictograma es de la misma categoría y cumple alguna otra pista; si no, «lejos»."""
        e = self.estado
        if not self.cat.coincide(item, "categoria", e.pistas[0].valor):
            return "lejos"
        return "cerca" if any(self.cat.coincide(item, p.atributo, p.valor) for p in e.pistas[1:]) else "lejos"

    def explicar(self, item):
        """Primera pista que el pictograma tocado no cumple, dicha en una frase."""
        for p in self.estado.pistas:
            if not self.cat.coincide(item, p.atributo, p.valor):
                return frase_negativa(self.cat.con_articulo(item), p.atributo, p.valor) + ". "
        return ""

    def intentar(self, item):
        """Registra un toque del jugador y devuelve la respuesta inmediata de Yachi."""
        e = self.estado
        if e is None or e.terminado or item not in e.activos():
            return []
        e.intentos += 1
        nombre = self.cat.con_articulo(item)
        if item == e.objetivo:
            e.terminado = True
            asistida = "DOS_OPCIONES" in e.acciones or "MODELAR" in e.acciones
            e.resultado = "asistida" if asistida else "autonoma"
            e.estrellas = 3 if e.intentos == 1 else (1 if asistida else 2)
            e.toques.append({"intento": e.intentos, "item": item, "correcto": True, "tipo_error": "ninguno"})
            return [Mensaje("VICTORIA", ["muy bien", item], "%s Es %s" % (self.frases["felicita%d" % e.estrellas].elegir(), nombre))]
        e.errores += 1
        e.descartados.append(item)
        e.tipo_error = self.tipo_de_error(item)
        e.toques.append({"intento": e.intentos, "item": item, "correcto": False, "tipo_error": e.tipo_error})
        texto = "No es %s. %s%s" % (nombre, self.explicar(item), self.frases["animo"].elegir())
        return [Mensaje("ERROR", ["no", item], texto)]

    def opciones_pista(self, tipo):
        """Pistas nuevas posibles: comunes con IG > 0 sobre el tablero activo, o fuertes sin usar."""
        e = self.estado
        activos = e.activos()
        if tipo == "comun":
            cand = info.opciones(self.cat, e.objetivo, self.cat.atributos_comunes(e.objetivo), e.usados())
            return [h for h in cand if info.ganancia(self.cat, activos, h) > 0]
        return info.opciones(self.cat, e.objetivo, self.cat.atributos_fuertes(e.objetivo), e.usados())

    def puede_repetir(self):
        """Yachi repite la adivinanza una sola vez por partida."""
        return "REPETIR" not in self.estado.acciones

    def acciones_validas(self):
        """Acciones que Yachi puede tomar en el estado actual (reglas del juego)."""
        e = self.estado
        n = len(e.activos())
        if e.errores >= MAX_INTENTOS - 1 or n <= 1:
            return ["MODELAR"]
        validas = []
        if self.puede_repetir():
            validas.append("REPETIR")
        if self.opciones_pista("comun"):
            validas.append("PISTA")
        if self.opciones_pista("fuerte"):
            validas.append("PISTA_FUERTE")
        if n > 2:
            validas.append("DOS_OPCIONES")
        validas.append("MODELAR")
        return validas

    def estado_q(self, perfil=None):
        """Estado discreto que observa el agente: perfil, errores, última ayuda, tipo de error, tablero y ayudas que quedan."""
        e = self.estado
        return (perfil or self.perfil, e.errores, e.ultima_accion, e.tipo_error, tramo_activos(len(e.activos())),
                int(bool(self.opciones_pista("comun"))), int(bool(self.opciones_pista("fuerte"))), int(self.puede_repetir()))

    def ayudar(self, accion):
        """Ejecuta la ayuda elegida y devuelve el mensaje de Yachi."""
        e = self.estado
        if accion not in self.acciones_validas():
            accion = self._escalar(accion)
        e.acciones.append(accion)
        e.costo += COSTO_AYUDA[accion]
        if accion == "REPETIR":
            texto = "%s %s" % (self.frases["repetir"].elegir(), con_minuscula(unir_adivinanza([p.texto for p in e.pistas])))
            return Mensaje("REPETIR", ["escuchar"], texto)
        if accion in ("PISTA", "PISTA_FUERTE"):
            tipo = "comun" if accion == "PISTA" else "fuerte"
            h = info.mejor_pista(self.cat, e.activos(), self.opciones_pista(tipo), self.rng)
            if h is None:
                h = self.opciones_pista(tipo)[0]
            p = self._pista(h[0], h[1], tipo)
            e.pistas.append(p)
            intro = self.frases["pista" if tipo == "comun" else "fuerte"].elegir()
            return Mensaje(accion, p.pictos, "%s %s" % (intro, con_minuscula(p.texto)))
        if accion == "DOS_OPCIONES":
            otros = [i for i in e.activos() if i != e.objetivo]
            puntaje = {i: sum(self.cat.coincide(i, p.atributo, p.valor) for p in e.pistas) for i in otros}
            mejor = max(puntaje.values())
            queda = self.rng.choice([i for i in otros if puntaje[i] == mejor])
            e.ocultos.extend(i for i in otros if i != queda)
            return Mensaje("DOS_OPCIONES", ["elegir", "uno", "dos"], self.frases["dos"].elegir())
        e.ocultos.extend(i for i in e.activos() if i != e.objetivo)
        nombre = self.cat.con_articulo(e.objetivo)
        return Mensaje("MODELAR", ["mirar", e.objetivo], self.frases["modelar"].elegir() % nombre)

    def _escalar(self, accion):
        validas = self.acciones_validas()
        mas = [a for a in ACCIONES if NIVEL_AYUDA[a] >= NIVEL_AYUDA[accion] and a in validas]
        return mas[0] if mas else validas[-1]

    def decidir(self):
        """Pide a la política la siguiente ayuda y guarda la decisión para el panel docente."""
        validas = self.acciones_validas()
        if self.politica is None or len(validas) == 1:
            accion = validas[0] if len(validas) == 1 else self._escalar("PISTA")
            detalle = {"motivo": "única acción posible" if len(validas) == 1 else "sin política"}
        else:
            accion = self.politica.decidir(self)
            detalle = self.politica.detalle(self)
        self.decisiones.append({"intento": self.estado.intentos, "estado": list(self.estado_q()), "validas": validas,
                                "accion": accion, "detalle": detalle})
        return accion

    def elegir(self, item):
        """Toque completo: respuesta de Yachi y, si hubo error, la ayuda que decide el agente."""
        mensajes = self.intentar(item)
        if mensajes and not self.estado.terminado:
            mensajes.append(self.ayudar(self.decidir()))
        return mensajes

    def resumen(self):
        """Registro de la partida para el historial y las métricas."""
        e = self.estado
        return {"escenario": e.escenario, "nivel": e.nivel, "objetivo": e.objetivo, "perfil": self.perfil,
                "intentos": e.intentos, "errores": e.errores, "resultado": e.resultado, "estrellas": e.estrellas,
                "acciones": list(e.acciones), "costo": round(e.costo, 2), "primer_intento": e.intentos == 1,
                "toques": list(e.toques), "terminado": e.terminado}
