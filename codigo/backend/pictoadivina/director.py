"""Director de la aventura: decide el nivel de cada aventura y la palabra de cada estación con el historial del estudiante."""

import random

from .progreso import album, objetivo_de

VENTANA = 5
SUBE = 4
BAJA = 1
BONO_NUEVA = 0.7
BONO_MEJORAR = 0.15
CASTIGO_RECIENTE = 0.6
CASTIGO_CATEGORIA = 0.2
RECIENTES = 3


def cuenta_para_nivel(r):
    """Solo mueven la escalera las aventuras en el lugar que tocaba; las que el estudiante juega en un lugar elegido
    (para repasar o mejorar figuritas) no la mueven."""
    return bool(r.get("aventura")) and not r.get("lugar_elegido")


def nivel_sugerido(historial):
    """Escalera adaptativa por ventanas de 5 partidas en el mismo nivel: sube si acertó 4 o 5 al primer intento
    y baja si acertó 1 o ninguna. Solo cuentan las partidas de aventura; el juego libre del educador no mueve el nivel."""
    historial = [r for r in historial if cuenta_para_nivel(r)] or [r for r in historial if not r.get("aventura")]
    if not historial:
        return {"nivel": 1, "aciertos": None, "partidas": 0, "motivo": "primera partida: empieza en el nivel 1"}
    actual = min(3, max(1, int(historial[-1].get("nivel", 1) or 1)))
    ventana = []
    for r in reversed(historial):
        if int(r.get("nivel", 1) or 1) != actual or len(ventana) == VENTANA:
            break
        ventana.append(bool(r.get("primer_intento")))
    aciertos = sum(ventana)
    nivel, motivo = actual, "se queda en el nivel %d" % actual
    if len(ventana) < VENTANA:
        motivo += ": lleva %d de %d partidas para decidir" % (len(ventana), VENTANA)
    elif aciertos >= SUBE and actual < 3:
        nivel, motivo = actual + 1, "sube al nivel %d: acertó al primer intento %d de las últimas %d" % (actual + 1, aciertos, VENTANA)
    elif aciertos <= BAJA and actual > 1:
        nivel, motivo = actual - 1, "baja al nivel %d: acertó al primer intento solo %d de las últimas %d" % (actual - 1, aciertos, VENTANA)
    else:
        motivo += ": acertó al primer intento %d de las últimas %d" % (aciertos, VENTANA)
    return {"nivel": nivel, "aciertos": aciertos, "partidas": len(ventana), "motivo": motivo}


def nivel_de_aventura(historial, aventura=None):
    """Nivel con el que se juega toda una aventura: se decide al empezarla, mirando solo las partidas de aventuras anteriores,
    y no cambia hasta llegar a la casa de Yachi."""
    previas = [r for r in historial if aventura is None or r.get("aventura") != aventura]
    return nivel_sugerido(previas)


def lugares(historial):
    """Lugares del mapa: el que recomienda la escalera y hasta cuál ya abrió el estudiante (puede volver a cualquiera de esos)."""
    recomendado = nivel_sugerido(historial)["nivel"]
    jugados = [min(3, max(1, int(r.get("nivel", 1) or 1))) for r in historial if r.get("aventura")]
    return {"recomendado": recomendado, "abiertos": max([recomendado] + jugados)}


def candidatos(cat, historial, rng, excluir=()):
    """Muestreo de Thompson sobre el dominio de cada palabra: prioriza las que faltan en el álbum y las que más cuestan,
    evita repetir las recientes y alterna entre animales y objetos."""
    alb = album(cat, historial)
    recientes = {objetivo_de(cat, r) for r in historial[-RECIENTES:]}
    anterior = objetivo_de(cat, historial[-1]) if historial else None
    lista = []
    for clave in cat.respuestas:
        if clave in excluir:
            continue
        d = alb[clave]
        aciertos, fallos = d["primer_intento"], d["veces"] - d["primer_intento"]
        muestra = rng.betavariate(1 + aciertos, 1 + fallos)
        prioridad = 1 - muestra
        if d["veces"] == 0:
            prioridad += BONO_NUEVA
            motivo = "todavía no tiene su figurita"
        elif d["dominio"] < 0.5:
            motivo = "le cuesta: acertó %d de %d al primer intento" % (aciertos, d["veces"])
        elif d["mejor"] < 3:
            motivo = "puede mejorar su figurita"
        else:
            motivo = "repaso"
        if 0 < d["mejor"] < 3:
            prioridad += BONO_MEJORAR
        if clave in recientes:
            prioridad -= CASTIGO_RECIENTE
        if anterior and cat.categoria(clave) == cat.categoria(anterior):
            prioridad -= CASTIGO_CATEGORIA
        lista.append({"clave": clave, "nombre": cat.nombre(clave), "veces": d["veces"], "aciertos": aciertos,
                      "dominio": d["dominio"], "muestra": round(muestra, 3), "prioridad": round(prioridad, 3), "motivo": motivo})
    lista.sort(key=lambda c: -c["prioridad"])
    return lista


def elegir_escenario(banco, objetivo, nivel, historial, rng):
    """Tablero del banco para la palabra y el nivel, distinto al de la última vez que salió esa palabra."""
    variantes = banco[objetivo][str(nivel)] or [e for n in ("1", "2", "3") for e in banco[objetivo][n]]
    usados = [r.get("escenario") for r in historial if r.get("objetivo") == objetivo]
    libres = [e for e in variantes if not usados or e["id"] != usados[-1]] or variantes
    return rng.choice(libres)


def planificar(cat, banco, historial, rng=None, excluir=(), nivel=None, aventura=None, solo=None, elegido=False):
    """Plan de la siguiente estación: nivel, palabra, tablero y la explicación para el educador.
    Con el id de la aventura en curso, el nivel es el de esa aventura y no se mueve entre estaciones.
    Con «solo», la palabra sale de esa lista (las figuritas que el estudiante quiere mejorar)."""
    rng = rng or random.Random()
    sugerido = nivel_de_aventura(historial, aventura) if aventura else nivel_sugerido(historial)
    if str(nivel) in ("1", "2", "3"):
        motivo = "nivel %s: lugar elegido por el estudiante" % nivel if elegido else "nivel %s fijado por el educador" % nivel
        sugerido = dict(sugerido, nivel=int(nivel), motivo=motivo)
    lista = candidatos(cat, historial, rng, excluir)
    if solo:
        lista = [c for c in lista if c["clave"] in solo] or lista
    lista = lista or candidatos(cat, historial, rng)
    elegido = lista[0]
    escenario = elegir_escenario(banco, elegido["clave"], sugerido["nivel"], historial, rng)
    return {"escenario": escenario, "nivel": sugerido, "objetivo": elegido["clave"], "motivo": elegido["motivo"], "candidatos": lista[:5]}
