"""Pruebas del motor de PictoAdivina (pytest)."""

import json
import random

import pytest

from pictoadivina import informacion as info
from pictoadivina.datos import cargar_catalogo
from pictoadivina.juego import ACCIONES, MAX_INTENTOS, Juego
from pictoadivina.perfil import EstimadorPerfil
from pictoadivina.politicas import EscaleraID3, PoliticaAleatoria
from pictoadivina.sesion import Sesion
from pictoadivina.simulador import PERFILES, simular_partida, tableros_aleatorios

CAT = cargar_catalogo()


def test_catalogo_completo():
    assert len(CAT.respuestas) == 24
    assert len(CAT.apoyo) == 76
    assert len(CAT.escenarios) == 24
    assert sorted(e["objetivo"] for e in CAT.escenarios) == sorted(CAT.respuestas)


@pytest.mark.parametrize("esc", CAT.escenarios, ids=lambda e: e["id"])
def test_adivinanza_con_una_sola_respuesta(esc):
    combos = info.adivinanzas_posibles(CAT, esc["tablero"], esc["objetivo"], esc["nivel"])
    assert combos
    for c in combos:
        pistas = [("categoria", CAT.categoria(esc["objetivo"]))] + list(c)
        assert info.filtrar(CAT, esc["tablero"], pistas) == [esc["objetivo"]]


def test_entropia_y_ganancia():
    assert info.entropia(1) == 0
    assert info.entropia(4) == 2
    base = ["perro", "gato", "conejo", "pajaro", "pez", "rana"]
    assert info.ganancia(CAT, base, ("cubierto_de", "plumas")) == pytest.approx(info.entropia(6))
    assert info.ganancia(CAT, base, ("cubierto_de", "pelo")) == pytest.approx(1.0)


def test_arbol_id3_separa_el_tablero():
    arbol = info.arbol_id3(CAT, ["vaca", "caballo", "cerdo", "oveja", "gallina", "pato"], CAT.comunes["animal"])
    hojas = []

    def recorrer(n):
        if "hoja" in n:
            hojas.append(n["hoja"])
        else:
            recorrer(n["si"])
            recorrer(n["no"])
    recorrer(arbol)
    assert sorted(i for h in hojas for i in h) == sorted(["vaca", "caballo", "cerdo", "oveja", "gallina", "pato"])


@pytest.mark.parametrize("politica", [EscaleraID3(), PoliticaAleatoria(1)], ids=["escalera", "aleatoria"])
def test_partidas_terminan_y_respetan_reglas(politica):
    rng = random.Random(0)
    for k in range(600):
        esc = rng.choice(CAT.escenarios)
        reg, _ = simular_partida(CAT, esc, rng.choice(list(PERFILES)), politica, rng)
        assert reg["terminado"] and reg["intentos"] <= MAX_INTENTOS
        assert all(a in ACCIONES for a in reg["acciones"])
        assert reg["acciones"].count("REPETIR") <= 1


def test_no_repite_atributos_y_modela_al_final():
    j = Juego(CAT, politica=EscaleraID3(), semilla=1)
    j.iniciar("E09")
    while True:
        malos = [i for i in j.activos() if i != j.estado.objetivo]
        if not malos:
            break
        j.elegir(malos[0])
    atributos = [p.atributo for p in j.estado.pistas]
    assert len(atributos) == len(set(atributos))
    assert j.activos() == [j.estado.objetivo]
    assert j.estado.acciones[-1] == "MODELAR" and j.estado.errores <= MAX_INTENTOS - 1


def test_acciones_validas():
    j = Juego(CAT, semilla=2)
    j.iniciar("E06")
    malo = [i for i in j.estado.tablero if i != "conejo"][0]
    j.intentar(malo)
    assert set(j.acciones_validas()) <= set(ACCIONES)
    j.ayudar("REPETIR")
    assert "REPETIR" not in j.acciones_validas()
    j.ayudar("PISTA")
    assert "REPETIR" not in j.acciones_validas() and j.estado_q()[-1] == 0
    j.estado.errores = MAX_INTENTOS - 1
    assert j.acciones_validas() == ["MODELAR"]


def test_estimador_perfil():
    assert EstimadorPerfil().perfil() == "medio"
    bajo = EstimadorPerfil()
    for _ in range(10):
        bajo.actualizar(False, 2)
    assert bajo.perfil() == "bajo"
    alto = EstimadorPerfil()
    for _ in range(10):
        alto.actualizar(True, 1)
    assert alto.perfil() == "alto"


def test_tableros_aleatorios_validos():
    tabs = tableros_aleatorios(CAT, 20, 3, CAT.escenarios)
    assert len(tabs) == 60
    oficiales = {(frozenset(e["tablero"]), e["objetivo"]) for e in CAT.escenarios}
    assert all((frozenset(t["tablero"]), t["objetivo"]) not in oficiales for t in tabs)


def test_sesion_json():
    s = Sesion(semilla=4)
    v = s.nueva(escenario="E06", politica="escalera_id3")
    json.dumps(v, ensure_ascii=False)
    assert len(v["tablero"]) == 6 and v["voz"].startswith("¡Adivina")
    malo = [t["clave"] for t in v["tablero"] if t["clave"] != "conejo"][0]
    v2 = s.elegir(malo)
    assert v2["errores"] == 1 and v2["agente"]["decision"]["accion"] in ACCIONES
    v3 = s.elegir("conejo")
    assert v3["terminado"] and v3["resumen"]["escenario"] == "E06"


def test_escenarios_no_se_repiten_hasta_pasar_por_todos():
    s = Sesion(semilla=11)
    for nivel in (1, 2, 3):
        vistos = [s.nueva(nivel=nivel)["escenario"] for _ in range(8)]
        assert len(set(vistos)) == 8
        siguientes = [s.nueva(nivel=nivel)["escenario"] for _ in range(8)]
        assert len(set(siguientes)) == 8 and siguientes[0] != vistos[-1]


def test_rotacion_con_historial_guardado():
    historial = [{"escenario": e, "nivel": 1, "primer_intento": True} for e in ["E01", "E02", "E03", "E04", "E13", "E14", "E15"]]
    for semilla in range(20):
        assert Sesion(semilla=semilla).nueva(nivel=1, historial=historial)["escenario"] == "E16"
