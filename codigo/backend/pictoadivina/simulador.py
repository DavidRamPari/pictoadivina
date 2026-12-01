"""Jugadores simulados por perfil y partidas completas con recompensas para entrenar y evaluar al agente."""

import random

from .informacion import adivinanzas_posibles, filtrar
from .juego import COSTO_AYUDA, Juego

PERFILES = {
    "bajo": {"atencion": 0.60, "persistencia": 0.60, "categoria": 0.85, "comun": 0.60, "fuerte": 0.80, "repaso": 0.25, "dos": 0.70, "frustracion": 0.08},
    "medio": {"atencion": 0.75, "persistencia": 0.50, "categoria": 0.92, "comun": 0.80, "fuerte": 0.90, "repaso": 0.30, "dos": 0.85, "frustracion": 0.05},
    "alto": {"atencion": 0.90, "persistencia": 0.35, "categoria": 0.98, "comun": 0.93, "fuerte": 0.97, "repaso": 0.35, "dos": 0.95, "frustracion": 0.03},
}
NOMBRES_PERFIL = ("bajo", "medio", "alto")
REENGANCHE = {"REPETIR": 0.75, "PISTA": 0.30, "PISTA_FUERTE": 0.40, "DOS_OPCIONES": 0.50, "MODELAR": 1.0}
RECOMPENSA = {"autonoma": 10.0, "dos_opciones": 4.0, "modelar": 1.0, "error": -1.0, "frustracion": -1.0}


class JugadorSimulado:
    """Niño simulado: a veces se distrae, entiende o no cada pista y elige entre lo que cumple lo que entendió."""

    def __init__(self, perfil, rng):
        self.p = PERFILES[perfil] if isinstance(perfil, str) else perfil
        self.rng = rng
        self.distraido = rng.random() > self.p["atencion"]
        self.conoce = {}

    def entiende(self, pista):
        """Si entiende una pista se decide una sola vez por partida; repetir puede ayudar a entenderla después."""
        k = (pista.atributo, str(pista.valor))
        if k not in self.conoce:
            self.conoce[k] = self.rng.random() < self.p[pista.tipo]
        return self.conoce[k]

    def elegir(self, juego):
        e = juego.estado
        activos = e.activos()
        if len(activos) == 1:
            return activos[0]
        if self.distraido:
            return self.rng.choice(activos)
        if len(activos) == 2 and "DOS_OPCIONES" in e.acciones:
            otro = [i for i in activos if i != e.objetivo][0]
            return e.objetivo if self.rng.random() < self.p["dos"] else otro
        entendidas = [(p.atributo, p.valor) for p in e.pistas if self.entiende(p)]
        return self.rng.choice(filtrar(juego.cat, activos, entendidas))

    def tras_ayuda(self, juego, accion):
        """La ayuda puede volver a captar su atención; los errores acumulados lo cansan."""
        if accion == "REPETIR":
            for k, sabe in self.conoce.items():
                if not sabe and self.rng.random() < self.p["repaso"]:
                    self.conoce[k] = True
        p = self.p["persistencia"] if self.distraido else 1 - self.p["atencion"]
        p = min(0.95, p + self.p["frustracion"] * juego.estado.errores)
        self.distraido = self.rng.random() < p * (1 - REENGANCHE[accion])


def recompensa_final(estado):
    """+10 si acierta solo, +4 si necesitó «quedan dos» y +1 si Yachi le mostró la respuesta."""
    if "MODELAR" in estado.acciones:
        return RECOMPENSA["modelar"]
    if "DOS_OPCIONES" in estado.acciones:
        return RECOMPENSA["dos_opciones"]
    return RECOMPENSA["autonoma"]


def recompensa_error(estado):
    """-1 por error y otro -1 desde el tercer error seguido (frustración)."""
    return RECOMPENSA["error"] + (RECOMPENSA["frustracion"] if estado.errores >= 3 else 0.0)


def simular_partida(cat, escenario, perfil, politica, rng, perfil_agente=None, adivinanza=None, nombre=None):
    """Juega una partida completa; devuelve el registro y las transiciones (s, a, r, s', válidas', fin)."""
    decidir = politica.decidir if hasattr(politica, "decidir") else politica
    juego = Juego(cat, perfil=perfil_agente or perfil, semilla=rng.randrange(1 << 30))
    juego.iniciar(escenario, adivinanza)
    nino = JugadorSimulado(perfil, rng)
    transiciones, efectos, retorno, pendiente = [], [], 0.0, None
    while True:
        juego.intentar(nino.elegir(juego))
        e = juego.estado
        if e.terminado:
            r = recompensa_final(e)
            retorno += r
            if pendiente:
                transiciones.append((pendiente[0], pendiente[1], pendiente[2] + r, None, None, True))
                efectos.append((pendiente[1], True))
            break
        r = recompensa_error(e)
        retorno += r
        s2, validas = juego.estado_q(), juego.acciones_validas()
        if pendiente:
            transiciones.append((pendiente[0], pendiente[1], pendiente[2] + r, s2, validas, False))
            efectos.append((pendiente[1], False))
        accion = validas[0] if len(validas) == 1 else decidir(juego)
        juego.ayudar(accion)
        accion = e.acciones[-1]
        nino.tras_ayuda(juego, accion)
        retorno -= COSTO_AYUDA[accion]
        pendiente = (s2, accion, -COSTO_AYUDA[accion])
    reg = juego.resumen()
    reg.update({"politica": nombre or getattr(politica, "nombre", "agente"), "perfil": perfil, "perfil_agente": juego.perfil,
                "retorno": round(retorno, 3), "efectos": efectos, "autonoma": e.resultado == "autonoma",
                "oe1": e.intentos <= 3 and "MODELAR" not in e.acciones, "modelar": "MODELAR" in e.acciones,
                "dos": "DOS_OPCIONES" in e.acciones, "repeticiones": e.acciones.count("REPETIR"),
                "ayudas": len(e.acciones)})
    return reg, transiciones


def tableros_aleatorios(cat, n_por_nivel=300, semilla=0, excluir=()):
    """Genera tableros nuevos (con adivinanza de respuesta única) para entrenar sin usar los escenarios oficiales."""
    rng = random.Random(semilla)
    animales = [k for k in cat.respuestas if cat.categoria(k) == "animal"]
    objetos = [k for k in cat.respuestas if cat.categoria(k) == "objeto"]
    vistos = {(frozenset(e["tablero"]), e["objetivo"]) for e in excluir}
    tableros = []
    for nivel in (1, 2, 3):
        hechos, intentos = 0, 0
        while hechos < n_por_nivel and intentos < n_por_nivel * 50:
            intentos += 1
            if nivel == 3:
                tablero = rng.sample(animales, 4) + rng.sample(objetos, 4)
            else:
                tablero = rng.sample(rng.choice([animales, objetos]), 4 if nivel == 1 else 6)
            objetivo = rng.choice(tablero)
            clave = (frozenset(tablero), objetivo)
            if clave in vistos or not adivinanzas_posibles(cat, tablero, objetivo, nivel):
                continue
            vistos.add(clave)
            tableros.append({"id": "T%d-%03d" % (nivel, hechos + 1), "nivel": nivel, "tablero": tablero, "objetivo": objetivo})
            hechos += 1
    return tableros
