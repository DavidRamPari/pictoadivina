"""Teoría de la información para elegir pistas: entropía, ganancia de información y árbol ID3."""

import math
from itertools import combinations

from .lenguaje import frase_pista

_CACHE = {}


def entropia(n):
    """Entropía en bits de elegir al azar entre n pictogramas igual de probables."""
    return math.log2(n) if n > 1 else 0.0


def filtrar(cat, items, pistas):
    """Pictogramas que cumplen todas las pistas."""
    return [i for i in items if all(cat.coincide(i, a, v) for a, v in pistas)]


def opciones(cat, objetivo, atributos, usados=()):
    """Pistas verdaderas sobre el objetivo cuyos atributos todavía no se usaron."""
    usados = set(usados)
    return [(a, v) for a in atributos if a not in usados for v in cat.valores_ciertos(objetivo, a)]


def ganancia(cat, base, pista):
    """IG = H(antes) - H(después) de dar la pista sobre el conjunto base."""
    return entropia(len(base)) - entropia(len(filtrar(cat, base, [pista])))


def ranking(cat, base, candidatas):
    """Tabla de pistas candidatas ordenada de mayor a menor ganancia de información."""
    h0 = entropia(len(base))
    filas = []
    for a, v in candidatas:
        quedan = filtrar(cat, base, [(a, v)])
        h1 = entropia(len(quedan))
        filas.append({"atributo": a, "valor": v, "texto": frase_pista(a, v)[1], "antes": len(base),
                      "quedan": len(quedan), "H_antes": round(h0, 3), "H_despues": round(h1, 3), "IG": round(h0 - h1, 3)})
    filas.sort(key=lambda f: (-f["IG"], f["quedan"], f["atributo"]))
    return filas


def mejor_pista(cat, base, candidatas, rng=None):
    """Pista con mayor ganancia de información; los empates se resuelven al azar."""
    filas = [f for f in ranking(cat, base, candidatas) if f["IG"] > 0]
    if not filas:
        return None
    top = [f for f in filas if f["IG"] == filas[0]["IG"]]
    f = rng.choice(top) if rng else top[0]
    v = f["valor"]
    return f["atributo"], tuple(v) if isinstance(v, list) else v


def combinaciones_unicas(cat, base, objetivo, candidatas, k):
    """Combinaciones de k pistas con atributos distintos que solo cumple el objetivo."""
    return [c for c in combinations(candidatas, k)
            if len({a for a, _ in c}) == k and filtrar(cat, base, c) == [objetivo]]


def adivinanzas_posibles(cat, tablero, objetivo, nivel, max_pistas=3):
    """Mejores adivinanzas del escenario: mínimas, con una sola respuesta y de mayor ganancia total."""
    clave = (tuple(sorted(tablero)), objetivo, int(nivel))
    if clave in _CACHE:
        return _CACHE[clave]
    base = filtrar(cat, tablero, [("categoria", cat.categoria(objetivo))])
    disp = opciones(cat, objetivo, cat.atributos_comunes(objetivo))
    combos = []
    for k in range(1, max_pistas + 1):
        combos = combinaciones_unicas(cat, base, objetivo, disp, k)
        if combos:
            break
    if combos and nivel >= 2:
        dobles = combinaciones_unicas(cat, base, objetivo, disp, 2)
        juntan = [c for c in dobles if all(len(filtrar(cat, base, [h])) >= 2 for h in c)]
        if juntan:
            combos = juntan
    if combos:
        ig = {h: ganancia(cat, base, h) for h in disp}
        mejor = max(round(sum(ig[h] for h in c), 6) for c in combos)
        combos = [sorted(c, key=lambda h: -len(filtrar(cat, base, [h])))
                  for c in combos if round(sum(ig[h] for h in c), 6) == mejor]
    _CACHE[clave] = combos
    return combos


def adivinanza_inicial(cat, tablero, objetivo, nivel, rng=None):
    """Elige una de las mejores adivinanzas del escenario (lista de pistas comunes)."""
    combos = adivinanzas_posibles(cat, tablero, objetivo, nivel)
    if not combos:
        return []
    return list(rng.choice(combos) if rng else combos[0])


def preguntas(cat, items, atributos):
    """Preguntas sí/no (atributo, valor) que se pueden hacer sobre un grupo de pictogramas."""
    lista = []
    for a in atributos:
        for i in items:
            for v in cat.valores_ciertos(i, a):
                if (a, v) not in lista:
                    lista.append((a, v))
    return lista


def ganancia_esperada(cat, items, pregunta):
    """Ganancia esperada de ID3 para una pregunta sí/no: H(S) - Σ |Sv|/|S|·H(Sv)."""
    si = [i for i in items if cat.coincide(i, *pregunta)]
    no = [i for i in items if i not in si]
    n = len(items)
    return entropia(n) - len(si) / n * entropia(len(si)) - len(no) / n * entropia(len(no)), si, no


def arbol_id3(cat, items, atributos, profundidad=0, max_profundidad=6):
    """Árbol ID3 que separa los pictogramas del tablero eligiendo en cada nodo la pregunta de mayor IG."""
    items = list(items)
    if len(items) <= 1 or profundidad >= max_profundidad:
        return {"hoja": items}
    mejor = None
    for p in preguntas(cat, items, atributos):
        ig, si, no = ganancia_esperada(cat, items, p)
        if si and no and (mejor is None or ig > mejor[0] + 1e-12):
            mejor = (ig, p, si, no)
    if mejor is None:
        return {"hoja": items}
    ig, p, si, no = mejor
    return {"pregunta": p, "texto": frase_pista(*p)[1], "IG": round(ig, 3), "items": items,
            "si": arbol_id3(cat, si, atributos, profundidad + 1, max_profundidad),
            "no": arbol_id3(cat, no, atributos, profundidad + 1, max_profundidad)}


def texto_arbol(arbol, cat, sangria=""):
    """Representación en texto del árbol ID3."""
    if "hoja" in arbol:
        return sangria + "→ " + ", ".join(cat.nombre(i) for i in arbol["hoja"]) + "\n"
    s = "%s¿%s? (IG = %.3f bits, %d pictogramas)\n" % (sangria, arbol["texto"], arbol["IG"], len(arbol["items"]))
    s += sangria + "  sí:\n" + texto_arbol(arbol["si"], cat, sangria + "    ")
    s += sangria + "  no:\n" + texto_arbol(arbol["no"], cat, sangria + "    ")
    return s
