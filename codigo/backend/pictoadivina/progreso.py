"""Progreso del estudiante: álbum de figuritas, medallas, ropa de Yachi y dominio de cada palabra."""

from .juego import ACCIONES, NOMBRE_AYUDA
from .perfil import EstimadorPerfil

MEDALLAS = [
    {"id": "primera", "nombre": "Primera figurita", "descripcion": "Gana tu primera figurita", "meta": 1, "premio": "chullo"},
    {"id": "racha3", "nombre": "Tres seguidas", "descripcion": "Acierta 3 adivinanzas seguidas al primer intento", "meta": 3, "premio": "mono"},
    {"id": "aventuras3", "nombre": "Gran aventurero", "descripcion": "Termina 3 aventuras", "meta": 3, "premio": "bufanda"},
    {"id": "oro5", "nombre": "Ojo de búho", "descripcion": "Consigue 5 figuritas de oro", "meta": 5, "premio": "lentes"},
    {"id": "animales", "nombre": "Amigo de los animales", "descripcion": "Junta las 12 figuritas de animales", "meta": 12, "premio": "sombrero"},
    {"id": "objetos", "nombre": "Experto en objetos", "descripcion": "Junta las 12 figuritas de objetos", "meta": 12, "premio": "birrete"},
    {"id": "album", "nombre": "Álbum completo", "descripcion": "Junta las 24 figuritas", "meta": 24, "premio": "corona"},
    {"id": "dorado", "nombre": "Álbum dorado", "descripcion": "Consigue las 24 figuritas de oro", "meta": 24, "premio": "capa"},
]
ACCESORIOS = {"chullo": "Chullo", "mono": "Moño", "bufanda": "Bufanda", "lentes": "Lentes", "sombrero": "Sombrero de explorador",
              "birrete": "Birrete", "corona": "Corona", "capa": "Capa de rey"}
DOMINADA = 0.7
POR_REFORZAR = 0.5


def objetivo_de(cat, registro):
    """Palabra que se adivinó en una partida guardada (las partidas antiguas solo guardaban el escenario)."""
    objetivo = registro.get("objetivo")
    if objetivo in cat.respuestas:
        return objetivo
    esc = cat.por_id.get(registro.get("escenario"))
    return esc["objetivo"] if esc else None


def dominio(aciertos, fallos):
    """Media de la distribución Beta(1 + aciertos, 1 + fallos): probabilidad estimada de acertar al primer intento."""
    return (1 + aciertos) / (2 + aciertos + fallos)


def album(cat, historial):
    """Por cada palabra: mejor figurita (estrellas), veces jugada, aciertos al primer intento y dominio."""
    datos = {k: {"mejor": 0, "veces": 0, "primer_intento": 0, "ultima": None} for k in cat.respuestas}
    for r in historial:
        k = objetivo_de(cat, r)
        if k is None:
            continue
        d = datos[k]
        d["veces"] += 1
        d["primer_intento"] += 1 if r.get("primer_intento") else 0
        d["mejor"] = max(d["mejor"], int(r.get("estrellas", 1) or 1))
        d["ultima"] = r.get("fecha")
    for d in datos.values():
        d["dominio"] = round(dominio(d["primer_intento"], d["veces"] - d["primer_intento"]), 3)
    return datos


def rachas(historial):
    """Racha actual y mejor racha de aciertos al primer intento."""
    mejor = actual = 0
    for r in historial:
        actual = actual + 1 if r.get("primer_intento") else 0
        mejor = max(mejor, actual)
    return actual, mejor


def medallas(cat, historial, alb=None):
    """Lista de medallas con su avance; las ganadas pueden desbloquear ropa para Yachi."""
    alb = alb or album(cat, historial)
    con = [k for k, d in alb.items() if d["veces"]]
    oro = [k for k, d in alb.items() if d["mejor"] == 3]
    avance = {
        "primera": len(con),
        "racha3": rachas(historial)[1],
        "aventuras3": sum(1 for r in historial if r.get("fin_aventura")),
        "oro5": len(oro),
        "animales": sum(1 for k in con if cat.categoria(k) == "animal"),
        "objetos": sum(1 for k in con if cat.categoria(k) == "objeto"),
        "album": len(con),
        "dorado": len(oro),
    }
    return [dict(m, avance=min(avance[m["id"]], m["meta"]), ganada=avance[m["id"]] >= m["meta"]) for m in MEDALLAS]


def resumen(cat, historial):
    """Todo lo que la interfaz necesita para el álbum, las medallas y el reporte del educador."""
    alb = album(cat, historial)
    lista = [dict(cat.picto(k), categoria=cat.categoria(k), **alb[k]) for k in cat.respuestas]
    meds = medallas(cat, historial, alb)
    ganadas = {m["premio"] for m in meds if m["ganada"] and m["premio"]}
    requisito = {m["premio"]: m["descripcion"] for m in MEDALLAS if m["premio"]}
    jugadas = [f for f in lista if f["veces"]]
    n = len(historial)
    por_nivel = {}
    for nivel in (1, 2, 3):
        del_nivel = [r for r in historial if int(r.get("nivel", 1)) == nivel]
        por_nivel[str(nivel)] = {"partidas": len(del_nivel),
                                 "primer_intento": _tasa(del_nivel, lambda r: r.get("primer_intento")),
                                 "autonoma": _tasa(del_nivel, lambda r: r.get("resultado") == "autonoma")}
    ayudas = {a: sum(r.get("acciones", []).count(a) for r in historial) for a in ACCIONES}
    actual, mejor = rachas(historial)
    return {
        "partidas": n,
        "aventuras": sum(1 for r in historial if r.get("fin_aventura")),
        "album": lista,
        "total": len(jugadas),
        "oro": sum(1 for f in lista if f["mejor"] == 3),
        "plata": sum(1 for f in lista if f["mejor"] == 2),
        "bronce": sum(1 for f in lista if f["mejor"] == 1),
        "categorias": {c: {"tiene": sum(1 for f in jugadas if f["categoria"] == c),
                           "total": sum(1 for f in lista if f["categoria"] == c)} for c in ("animal", "objeto")},
        "medallas": meds,
        "accesorios": [{"id": k, "nombre": v, "requisito": requisito[k], "libre": k in ganadas} for k, v in ACCESORIOS.items()],
        "racha": actual,
        "mejor_racha": mejor,
        "perfil": EstimadorPerfil.desde_historial(historial).resumen(),
        "tasas": {"primer_intento": _tasa(historial, lambda r: r.get("primer_intento")),
                  "autonoma": _tasa(historial, lambda r: r.get("resultado") == "autonoma"),
                  "estrellas": round(sum(int(r.get("estrellas", 0) or 0) for r in historial) / n, 2) if n else None,
                  "intentos": round(sum(int(r.get("intentos", 0) or 0) for r in historial) / n, 2) if n else None},
        "por_nivel": por_nivel,
        "ayudas": [{"accion": a, "nombre": NOMBRE_AYUDA[a], "veces": ayudas[a]} for a in ACCIONES],
        "dominadas": sorted([f for f in jugadas if f["veces"] >= 2 and f["dominio"] >= DOMINADA], key=lambda f: -f["dominio"]),
        "reforzar": sorted([f for f in jugadas if f["dominio"] < POR_REFORZAR], key=lambda f: (f["dominio"], -f["veces"]))[:6],
    }


def _tasa(registros, condicion):
    return round(sum(1 for r in registros if condicion(r)) / len(registros), 3) if registros else None
