"""Políticas de ayuda: aleatoria, escalera fija con pistas por ganancia de información (baseline ID3) y Q-learning."""

import random

from . import informacion as info
from .juego import ACCIONES, NIVEL_AYUDA, clave_estado


class Politica:
    """Interfaz común: decide la ayuda a partir del estado del juego."""

    nombre = "base"

    def decidir(self, juego):
        raise NotImplementedError

    def detalle(self, juego):
        return {}


class PoliticaAleatoria(Politica):
    """Elige cualquier ayuda válida al azar (referencia mínima)."""

    nombre = "aleatoria"

    def __init__(self, semilla=None):
        self.rng = random.Random(semilla)

    def decidir(self, juego):
        return self.rng.choice(juego.acciones_validas())

    def detalle(self, juego):
        return {"motivo": "elección al azar entre las ayudas válidas"}


class EscaleraID3(Politica):
    """Baseline: la ayuda sube un escalón por error y el contenido de cada pista se elige por ganancia de información."""

    nombre = "escalera_id3"
    ESCALERA = {1: "PISTA", 2: "PISTA_FUERTE", 3: "DOS_OPCIONES"}

    def decidir(self, juego):
        validas = juego.acciones_validas()
        deseada = self.ESCALERA.get(juego.estado.errores, "MODELAR")
        for a in ACCIONES:
            if NIVEL_AYUDA[a] >= NIVEL_AYUDA[deseada] and a in validas:
                return a
        return validas[-1]

    def detalle(self, juego):
        e = juego.estado
        tabla = info.ranking(juego.cat, e.activos(), juego.opciones_pista("comun") + juego.opciones_pista("fuerte"))
        return {"motivo": "escalón %d de la escalera de ayudas" % min(e.errores, 4), "ranking_ig": tabla[:5]}


class PoliticaQ(Politica):
    """Política aprendida con Q-learning: elige la ayuda con mayor valor Q entre las válidas."""

    nombre = "q_learning"

    def __init__(self, tabla, usar_perfil=True, respaldo=None, perfil_fijo=None):
        self.tabla = tabla
        self.usar_perfil = usar_perfil
        self.respaldo = respaldo or EscaleraID3()
        self.perfil_fijo = perfil_fijo

    def estado(self, juego):
        perfil = self.perfil_fijo or (juego.perfil if self.usar_perfil else "general")
        return juego.estado_q(perfil)

    def valores(self, juego):
        return self.tabla.get(clave_estado(self.estado(juego)), {})

    def decidir(self, juego):
        validas = juego.acciones_validas()
        q = self.valores(juego)
        conocidas = [a for a in validas if a in q]
        if not conocidas:
            return self.respaldo.decidir(juego)
        return max(conocidas, key=lambda a: (q[a], -NIVEL_AYUDA[a]))

    def detalle(self, juego):
        q = self.valores(juego)
        validas = juego.acciones_validas()
        e = juego.estado
        tabla = info.ranking(juego.cat, e.activos(), juego.opciones_pista("comun") + juego.opciones_pista("fuerte"))
        return {"motivo": "mayor valor Q" if any(a in q for a in validas) else "estado nuevo: usa la escalera",
                "estado": clave_estado(self.estado(juego)),
                "q": {a: round(q[a], 3) for a in validas if a in q}, "ranking_ig": tabla[:5]}
