"""Consejos de Yachi: lo que dice cada vez que el estudiante lo toca en la pantalla de inicio.
Primero van los que salen de su progreso (figurita que falta, palabra que le cuesta, medalla más cercana)
y después consejos del juego y datos de las palabras, mezclados."""

import random

from .director import cuenta_para_nivel, lugares, nivel_sugerido
from .progreso import resumen

LUGARES = {1: "el valle", 2: "la selva", 3: "el nevado"}
LUGARES_A = {1: "al valle", 2: "a la selva", 3: "al nevado"}
PRENDA = {"chullo": "su chullo", "mono": "su moño", "bufanda": "su bufanda", "lentes": "sus lentes", "sombrero": "su sombrero de explorador",
          "birrete": "su birrete", "corona": "su corona", "capa": "su capa de rey"}
JUEGO = [
    ("Si no escuchaste bien la adivinanza, toca el botón amarillo del altavoz y te la repito.", ["escuchar"]),
    ("Mira bien los dibujitos de la adivinanza: cada uno es una pista.", ["mirar"]),
    ("Si te equivocas, no pasa nada. Te doy una pista y lo intentas otra vez.", []),
    ("Las figuritas de oro se ganan adivinando al primer intento.", []),
    ("En tu álbum puedes tocar una figurita para ver todas sus pistas.", ["tocar"]),
    ("Con las medallas ganas ropa para Yachi. ¡Mira el ropero en tu álbum!", []),
    ("Cada aventura termina en la casa de Yachi. ¡Él te espera allá!", ["casa"]),
]


def de(cat, clave):
    """«del perro», «de la vaca»."""
    return "del " + cat.nombre(clave) if cat.articulo(clave) == "el" else "de la " + cat.nombre(clave)


def mayuscula(texto):
    return texto[0].upper() + texto[1:]


def consejo(texto, pictos, tipo, cat):
    return {"texto": texto, "tipo": tipo, "pictos": [cat.picto(p) for p in pictos]}


def pista_fuerte(cat, clave):
    """Texto (en minúscula) y pictograma de la pista fuerte de la palabra: su rasgo o para qué sirve."""
    r = cat.respuestas[clave]
    picto, texto = r.get("rasgo") or r.get("sirve_para")
    return texto[0].lower() + texto[1:], picto


def dato(cat, clave, rng):
    """Un dato de la palabra: el sonido del animal o su pista fuerte."""
    sonido = cat.respuestas[clave].get("sonido")
    texto, picto = pista_fuerte(cat, clave)
    opciones = [("Un dato %s: %s." % (de(cat, clave), texto), [clave, picto])]
    if sonido:
        opciones.append(("¿Sabes cómo hace %s? ¡%s!" % (cat.con_articulo(clave), mayuscula(sonido)), [clave, "sonido"]))
    return rng.choice(opciones)


def medalla_cercana(medallas):
    """Medalla sin ganar a la que le falta menos, con la frase de lo que falta."""
    falta = [m for m in medallas if not m["ganada"] and m["id"] != "primera"]
    if not falta:
        return None
    m = min(falta, key=lambda x: ((x["meta"] - x["avance"]) / x["meta"], x["meta"]))
    n = m["meta"] - m["avance"]
    plural = lambda uno, varios: uno if n == 1 else varios
    textos = {
        "racha3": "Para la medalla «Tres seguidas», adivina 3 seguidas al primer intento.",
        "aventuras3": "Para la medalla «Gran aventurero» te falta terminar %d %s." % (n, plural("aventura", "aventuras")),
        "oro5": "Para la medalla «Ojo de búho» te %s %d %s." % (plural("falta", "faltan"), n, plural("figurita de oro", "figuritas de oro")),
        "animales": "Para la medalla «Amigo de los animales» te %s %d %s." % (plural("falta", "faltan"), n, plural("animal", "animales")),
        "objetos": "Para la medalla «Experto en objetos» te %s %d %s." % (plural("falta", "faltan"), n, plural("objeto", "objetos")),
        "album": "Para completar el álbum te %s %d %s." % (plural("falta", "faltan"), n, plural("figurita", "figuritas")),
        "dorado": "Para el álbum dorado te %s %d %s." % (plural("falta", "faltan"), n, plural("figurita de oro", "figuritas de oro")),
    }
    texto = textos[m["id"]]
    if m.get("premio"):
        texto += " ¡Con esa medalla, Yachi se pone %s!" % PRENDA[m["premio"]]
    return texto


def consejos(cat, historial, semilla=None):
    """Lista de consejos para Yachi: los personales primero y luego los del juego y los datos, mezclados."""
    rng = random.Random(semilla)
    r = resumen(cat, historial)
    personales = []
    faltan = [f["clave"] for f in r["album"] if not f["veces"]]
    if r["total"] == 0:
        personales.append(consejo("Tu álbum tiene 24 figuritas. ¡Gana la primera en una aventura!", ["jugar"], "progreso", cat))
    elif faltan and len(faltan) <= 6:
        clave = rng.choice(faltan)
        personales.append(consejo("Te falta la figurita %s. ¡Puede salir en tu próxima aventura!" % de(cat, clave), [clave], "progreso", cat))
    elif faltan:
        tienes = "1 figurita" if r["total"] == 1 else "%d figuritas" % r["total"]
        personales.append(consejo("Ya tienes %s. Te faltan %d para llenar el álbum." % (tienes, len(faltan)), [], "progreso", cat))
    for f in r["reforzar"][:2]:
        if f["veces"] >= 2:
            texto, picto = pista_fuerte(cat, f["clave"])
            personales.append(consejo("Te ayudo con %s: %s." % (cat.con_articulo(f["clave"]), texto), [f["clave"], picto], "ayuda", cat))
    mejorar = [f for f in r["album"] if f["mejor"] in (1, 2)]
    if mejorar:
        f = rng.choice(mejorar)
        color = "de plata" if f["mejor"] == 2 else "de bronce"
        personales.append(consejo("Tu figurita %s es %s. Si la adivinas al primer intento, ¡será de oro!" % (de(cat, f["clave"]), color),
                                  [f["clave"]], "progreso", cat))
    texto = medalla_cercana(r["medallas"])
    if texto and r["total"]:
        personales.append(consejo(texto, [], "progreso", cat))
    if r["racha"] >= 2:
        personales.append(consejo("¡Llevas %d aciertos seguidos al primer intento!" % r["racha"], ["muy bien"], "progreso", cat))
    aventuras = [x for x in historial if cuenta_para_nivel(x)]
    nivel = nivel_sugerido(historial)["nivel"]
    abiertos = lugares(historial)["abiertos"]
    if mejorar:
        personales.append(consejo("En tu álbum está el botón «Mejorar figuritas»: ahí te pongo adivinanzas de tus figuritas de plata y de bronce.",
                                  ["muy bien"], "progreso", cat))
    if abiertos > 1:
        personales.append(consejo("Puedes volver %s cuando quieras: en el mapa, toca el letrero del lugar, arriba." % LUGARES_A[1],
                                  ["elegir"], "progreso", cat))
    if aventuras:
        anterior = int(aventuras[-1].get("nivel", 1) or 1)
        if nivel > anterior:
            texto = "¡Lo hiciste muy bien! Tu próxima aventura será en %s." % LUGARES[nivel]
        elif nivel == 3:
            texto = "Ya juegas en el nevado, el lugar más difícil. ¡Eres un gran adivinador!"
        else:
            texto = "Si adivinas casi todas al primer intento, tu próxima aventura será en %s." % LUGARES[nivel + 1]
        personales.append(consejo(texto, [], "progreso", cat))
    resto = [consejo(t, p, "juego", cat) for t, p in JUEGO]
    for clave in rng.sample(list(cat.respuestas), 6):
        texto, pictos = dato(cat, clave, rng)
        resto.append(consejo(texto, pictos, "dato", cat))
    rng.shuffle(resto)
    return personales + resto
