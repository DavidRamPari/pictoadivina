"""Métricas de la guía del agente: éxito, intentos, costo de ayuda, efectividad y retorno, con intervalos de confianza al 95 %."""

import math

METRICAS = {
    "exito_total": lambda r: float(r["resultado"] is not None),
    "exito_autonomo": lambda r: float(r["autonoma"]),
    "acierto_3": lambda r: float(r["oe1"]),
    "primer_intento": lambda r: float(r["primer_intento"]),
    "intentos": lambda r: float(r["intentos"]),
    "costo_ayuda": lambda r: float(r["costo"]),
    "llega_a_modelar": lambda r: float(r["modelar"]),
    "usa_dos_opciones": lambda r: float(r["dos"]),
    "repeticiones": lambda r: float(r["repeticiones"]),
    "retorno": lambda r: float(r["retorno"]),
}


def media_ic(valores, z=1.96):
    """Media y semiancho del intervalo de confianza normal al 95 %."""
    n = len(valores)
    if n == 0:
        return float("nan"), float("nan")
    m = sum(valores) / n
    if n == 1:
        return m, 0.0
    var = sum((x - m) ** 2 for x in valores) / (n - 1)
    return m, z * math.sqrt(var / n)


def efectividad(registros):
    """Por cada tipo de ayuda: cuántas veces se dio y en qué porcentaje el siguiente toque fue correcto."""
    cuenta, aciertos = {}, {}
    for r in registros:
        for accion, acerto in r["efectos"]:
            cuenta[accion] = cuenta.get(accion, 0) + 1
            aciertos[accion] = aciertos.get(accion, 0) + int(acerto)
    return {a: {"veces": cuenta[a], "efectividad": aciertos[a] / cuenta[a]} for a in cuenta}


def efectividad_global(registros):
    """Porcentaje de ayudas que llevaron a un acierto en el toque siguiente."""
    total = sum(len(r["efectos"]) for r in registros)
    buenos = sum(int(ok) for r in registros for _, ok in r["efectos"])
    return buenos / total if total else float("nan")


def resumir(registros, por=("politica", "perfil")):
    """Tabla de métricas (media e IC 95 %) agrupada por las columnas indicadas."""
    grupos = {}
    for r in registros:
        grupos.setdefault(tuple(r[k] for k in por), []).append(r)
    filas = []
    for clave in sorted(grupos):
        rs = grupos[clave]
        fila = dict(zip(por, clave))
        fila["partidas"] = len(rs)
        for nombre, f in METRICAS.items():
            m, ic = media_ic([f(r) for r in rs])
            fila[nombre] = m
            fila[nombre + "_ic"] = ic
        fila["efectividad_ayuda"] = efectividad_global(rs)
        filas.append(fila)
    return filas


def distribucion_acciones(registros):
    """Cuántas veces se usó cada ayuda y en qué número de error."""
    tabla = {}
    for r in registros:
        for k, a in enumerate(r["acciones"], start=1):
            tabla.setdefault(a, {}).setdefault(k, 0)
            tabla[a][k] += 1
    return tabla
