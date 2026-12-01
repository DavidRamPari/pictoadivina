"""Agente Q-learning tabular que aprende qué ayuda dar después de cada error."""

import json
import random

from .juego import NIVEL_AYUDA, clave_estado
from .simulador import NOMBRES_PERFIL, simular_partida


class AgenteQ:
    """Q(s, a) ← Q(s, a) + α [r + γ · max Q(s', a') − Q(s, a)] con exploración ε-greedy."""

    def __init__(self, gamma=0.95, alfa_min=0.0, alfa_exp=0.7, usar_perfil=True, semilla=0):
        self.gamma = gamma
        self.alfa_min = alfa_min
        self.alfa_exp = alfa_exp
        self.usar_perfil = usar_perfil
        self.rng = random.Random(semilla)
        self.Q = {}
        self.N = {}

    def estado(self, juego):
        return juego.estado_q(None if self.usar_perfil else "general")

    def mejor(self, s, validas):
        q = self.Q.get(s, {})
        return max(validas, key=lambda a: (q.get(a, 0.0), -NIVEL_AYUDA[a]))

    def elegir(self, juego, eps):
        validas = juego.acciones_validas()
        if len(validas) == 1:
            return validas[0]
        if self.rng.random() < eps:
            return self.rng.choice(validas)
        return self.mejor(self.estado(juego), validas)

    def actualizar(self, s, a, r, s2, validas2, fin):
        q = self.Q.setdefault(s, {})
        n = self.N.setdefault(s, {})
        n[a] = n.get(a, 0) + 1
        alfa = max(self.alfa_min, 1.0 / (1 + n[a]) ** self.alfa_exp)
        objetivo = r
        if not fin:
            q2 = self.Q.get(s2, {})
            objetivo += self.gamma * max(q2.get(b, 0.0) for b in validas2)
        viejo = q.get(a, 0.0)
        q[a] = viejo + alfa * (objetivo - viejo)
        return abs(q[a] - viejo)

    def politica_greedy(self):
        """Acción con mayor Q en cada estado visitado."""
        return {s: max(q, key=lambda a: (q[a], -NIVEL_AYUDA[a])) for s, q in self.Q.items() if q}

    def tabla(self):
        return {clave_estado(s): {a: round(v, 4) for a, v in q.items()} for s, q in sorted(self.Q.items(), key=lambda x: clave_estado(x[0]))}

    def visitas(self):
        return {clave_estado(s): dict(n) for s, n in sorted(self.N.items(), key=lambda x: clave_estado(x[0]))}

    def guardar(self, ruta, extra=None):
        datos = {"descripcion": "Tabla Q de PictoAdivina: estado = perfil|errores|ultima_ayuda|tipo_error|activos|hay_pista_comun|hay_pista_fuerte|puede_repetir",
                 "gamma": self.gamma, "usar_perfil": self.usar_perfil, "q": self.tabla(), "visitas": self.visitas()}
        datos.update(extra or {})
        with open(ruta, "w", encoding="utf-8") as f:
            json.dump(datos, f, ensure_ascii=False, indent=1)


def epsilon(ep, episodios, eps_ini=1.0, eps_fin=0.05, frac=0.75):
    """ε baja en línea recta de eps_ini a eps_fin durante la fracción frac del entrenamiento."""
    return max(eps_fin, eps_ini - (eps_ini - eps_fin) * ep / (frac * episodios))


def entrenar(cat, tableros, episodios=40000, semilla=0, usar_perfil=True, cada=2000, evaluar=None, perfiles=NOMBRES_PERFIL):
    """Entrena un agente con jugadores simulados de perfil al azar y guarda la curva de convergencia por bloques."""
    agente = AgenteQ(semilla=semilla, usar_perfil=usar_perfil)
    rng = random.Random(10_000 + semilla)
    curva, bloque, delta_max, delta_suma, n_upd = [], [], 0.0, 0.0, 0
    anterior = {}
    for ep in range(1, episodios + 1):
        eps = epsilon(ep, episodios)
        esc = rng.choice(tableros)
        perfil = rng.choice(perfiles)
        reg, trans = simular_partida(cat, esc, perfil, lambda j: agente.elegir(j, eps), rng,
                                     perfil_agente=None if usar_perfil else "general")
        for t in trans:
            d = agente.actualizar(*t)
            delta_max = max(delta_max, d)
            delta_suma += d
            n_upd += 1
        bloque.append(reg)
        if ep % cada == 0:
            greedy = agente.politica_greedy()
            comunes = [s for s in greedy if s in anterior]
            cambios = sum(greedy[s] != anterior[s] for s in comunes)
            punto = {"episodio": ep, "epsilon": round(eps, 4), "retorno_entrenamiento": round(sum(r["retorno"] for r in bloque) / len(bloque), 4),
                     "autonoma_entrenamiento": round(sum(r["autonoma"] for r in bloque) / len(bloque), 4),
                     "delta_q_max": round(delta_max, 5), "delta_q_medio": round(delta_suma / max(1, n_upd), 6),
                     "estados": len(agente.Q), "cambios_politica": cambios,
                     "cambios_politica_pct": round(100 * cambios / max(1, len(comunes)), 3)}
            if evaluar:
                punto.update(evaluar(agente))
            curva.append(punto)
            anterior = greedy
            bloque, delta_max, delta_suma, n_upd = [], 0.0, 0.0, 0
    return agente, curva


def cargar_tabla(ruta):
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


def promediar_tablas(agentes):
    """Tabla Q promedio de varias semillas (la que usa el prototipo)."""
    suma, cuenta = {}, {}
    for ag in agentes:
        for s, q in ag.Q.items():
            for a, v in q.items():
                suma.setdefault(s, {}).setdefault(a, 0.0)
                cuenta.setdefault(s, {}).setdefault(a, 0)
                suma[s][a] += v
                cuenta[s][a] += 1
    promedio = AgenteQ(gamma=agentes[0].gamma, usar_perfil=agentes[0].usar_perfil)
    for s in suma:
        promedio.Q[s] = {a: suma[s][a] / cuenta[s][a] for a in suma[s]}
        promedio.N[s] = {a: sum(ag.N.get(s, {}).get(a, 0) for ag in agentes) for a in suma[s]}
    return promedio
