"""Banco de escenarios preconfigurados: tres tableros validados por cada palabra y nivel para armar las aventuras."""

import json
import random

from .datos import RAIZ, cargar_catalogo
from .informacion import adivinanzas_posibles

RUTA_BANCO = RAIZ / "datos" / "banco_escenarios.json"
POR_PAR = 3
CANDIDATOS = 60


def armar_tablero(cat, objetivo, nivel, rng):
    """Tablero al azar para una palabra: 4 o 6 de su categoría, o 4 animales y 4 objetos en el nivel 3."""
    categoria = cat.categoria(objetivo)
    mismos = [k for k in cat.respuestas if cat.categoria(k) == categoria and k != objetivo]
    otros = [k for k in cat.respuestas if cat.categoria(k) != categoria]
    if nivel == 3:
        tablero = [objetivo] + rng.sample(mismos, 3) + rng.sample(otros, 4)
    else:
        tablero = [objetivo] + rng.sample(mismos, 3 if nivel == 1 else 5)
    rng.shuffle(tablero)
    return tablero


def parecido(a, b):
    """Índice de Jaccard entre dos tableros."""
    a, b = set(a), set(b)
    return len(a & b) / len(a | b)


def generar_banco(cat, por_par=POR_PAR, semilla=7):
    """Arma el banco: parte de los 24 escenarios oficiales y completa cada palabra y nivel con tableros distintos entre sí."""
    rng = random.Random(semilla)
    banco = {}
    for objetivo in cat.respuestas:
        banco[objetivo] = {}
        for nivel in (1, 2, 3):
            lista = [dict(e) for e in cat.escenarios if e["objetivo"] == objetivo and e["nivel"] == nivel]
            vistos = {frozenset(e["tablero"]) for e in lista}
            while len(lista) < por_par:
                validos = []
                for _ in range(CANDIDATOS * 5):
                    tablero = armar_tablero(cat, objetivo, nivel, rng)
                    if frozenset(tablero) in vistos or not adivinanzas_posibles(cat, tablero, objetivo, nivel):
                        continue
                    validos.append(tablero)
                    if len(validos) == CANDIDATOS:
                        break
                if not validos:
                    break
                costo = lambda t: (max([parecido(t, e["tablero"]) for e in lista], default=0), rng.random())
                tablero = min(validos, key=costo)
                vistos.add(frozenset(tablero))
                lista.append({"id": "%s-%d%s" % (objetivo, nivel, "abcdef"[len(lista)]), "nivel": nivel,
                              "tablero": tablero, "objetivo": objetivo})
            banco[objetivo][str(nivel)] = lista
    return banco


def banco_minimo(cat):
    """Banco de respaldo con solo los escenarios oficiales, por si falta el archivo."""
    banco = {k: {"1": [], "2": [], "3": []} for k in cat.respuestas}
    for e in cat.escenarios:
        banco[e["objetivo"]][str(e["nivel"])].append(dict(e))
    return banco


def cargar_banco(cat, ruta=None):
    """Lee el banco guardado; si no existe usa los escenarios oficiales."""
    try:
        with open(ruta or RUTA_BANCO, encoding="utf-8") as f:
            return json.load(f)["banco"]
    except (OSError, KeyError, ValueError):
        return banco_minimo(cat)


def guardar_banco(ruta=None, semilla=7):
    """Genera el banco y lo guarda en datos/banco_escenarios.json."""
    cat = cargar_catalogo()
    banco = generar_banco(cat, semilla=semilla)
    total = sum(len(v) for niveles in banco.values() for v in niveles.values())
    datos = {"descripcion": "Tableros preconfigurados por palabra y nivel; cada uno tiene una adivinanza con una sola respuesta.",
             "semilla": semilla, "total": total, "banco": banco}
    with open(ruta or RUTA_BANCO, "w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, indent=1)
    return datos


if __name__ == "__main__":
    print("Escenarios en el banco:", guardar_banco()["total"])
