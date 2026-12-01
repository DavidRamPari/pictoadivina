"""Pruebas del banco de escenarios, el progreso del estudiante y el director de la aventura (pytest)."""

import json
import random

import pytest

from pictoadivina import informacion as info
from pictoadivina import progreso
from pictoadivina.banco import cargar_banco, generar_banco
from pictoadivina.datos import cargar_catalogo
from pictoadivina.consejos import consejos
from pictoadivina.director import candidatos, elegir_escenario, lugares, nivel_de_aventura, nivel_sugerido, planificar
from pictoadivina.sesion import Sesion

CAT = cargar_catalogo()
BANCO = cargar_banco(CAT)
TAMANO = {1: 4, 2: 6, 3: 8}


def partida(objetivo, nivel=1, estrellas=3, **extra):
    """Registro de historial como el que guarda la interfaz."""
    base = {"objetivo": objetivo, "nivel": nivel, "estrellas": estrellas, "primer_intento": estrellas == 3,
            "resultado": "asistida" if estrellas == 1 else "autonoma", "escenario": "%s-%da" % (objetivo, nivel), "acciones": []}
    base.update(extra)
    return base


def test_banco_tiene_tres_tableros_por_palabra_y_nivel():
    assert sorted(BANCO) == sorted(CAT.respuestas)
    ids = [e["id"] for niveles in BANCO.values() for lista in niveles.values() for e in lista]
    assert len(ids) == len(set(ids)) == 216
    for objetivo, niveles in BANCO.items():
        for nivel, lista in niveles.items():
            assert len(lista) == 3
            assert len({frozenset(e["tablero"]) for e in lista}) == 3
            for e in lista:
                assert e["objetivo"] == objetivo and e["nivel"] == int(nivel)
                assert len(set(e["tablero"])) == TAMANO[int(nivel)] and objetivo in e["tablero"]


@pytest.mark.parametrize("objetivo", sorted(CAT.respuestas))
def test_banco_adivinanza_con_una_sola_respuesta(objetivo):
    for lista in BANCO[objetivo].values():
        for e in lista:
            combos = info.adivinanzas_posibles(CAT, e["tablero"], objetivo, e["nivel"])
            assert combos, e["id"]
            pistas = [("categoria", CAT.categoria(objetivo))] + list(combos[0])
            assert info.filtrar(CAT, e["tablero"], pistas) == [objetivo]


def test_banco_incluye_los_escenarios_oficiales_y_es_reproducible():
    ids = {e["id"] for niveles in BANCO.values() for lista in niveles.values() for e in lista}
    assert {e["id"] for e in CAT.escenarios} <= ids
    assert generar_banco(CAT, semilla=7) == BANCO


def test_album_y_dominio():
    historial = [partida("vaca", estrellas=2), partida("vaca", estrellas=3), partida("gato", estrellas=1),
                 {"escenario": "E02", "nivel": 1, "estrellas": 3, "primer_intento": True, "resultado": "autonoma"}]
    alb = progreso.album(CAT, historial)
    assert alb["vaca"] == {"mejor": 3, "veces": 2, "primer_intento": 1, "ultima": None, "dominio": 0.5}
    assert alb["gato"]["mejor"] == 1 and alb["gato"]["dominio"] == pytest.approx(1 / 3, abs=1e-3)
    assert alb["pez"]["veces"] == 1 and alb["perro"]["veces"] == 0
    r = progreso.resumen(CAT, historial)
    assert r["total"] == 3 and r["oro"] == 2 and r["bronce"] == 1
    assert r["categorias"]["animal"] == {"tiene": 3, "total": 12}
    json.dumps(r, ensure_ascii=False)


def test_medallas_y_accesorios():
    vacio = progreso.resumen(CAT, [])
    assert not any(m["ganada"] for m in vacio["medallas"]) and not any(a["libre"] for a in vacio["accesorios"])
    animales = [k for k in CAT.respuestas if CAT.categoria(k) == "animal"]
    historial = [partida(k, estrellas=3) for k in animales]
    historial[4]["fin_aventura"] = historial[9]["fin_aventura"] = True
    r = progreso.resumen(CAT, historial)
    ganadas = {m["id"] for m in r["medallas"] if m["ganada"]}
    assert ganadas == {"primera", "racha3", "oro5", "animales"}
    assert {a["id"] for a in r["accesorios"] if a["libre"]} == {"chullo", "mono", "lentes", "sombrero"}
    assert len(r["accesorios"]) == 8 and all(m["premio"] for m in progreso.MEDALLAS)
    completo = [partida(k, estrellas=3, fin_aventura=True) for k in CAT.respuestas]
    todas = progreso.resumen(CAT, completo)
    assert all(m["ganada"] for m in todas["medallas"]) and all(a["libre"] for a in todas["accesorios"])


def test_nivel_sube_y_baja():
    assert nivel_sugerido([])["nivel"] == 1
    assert nivel_sugerido([partida("vaca")] * 4)["nivel"] == 1
    assert nivel_sugerido([partida("vaca")] * 5)["nivel"] == 2
    assert nivel_sugerido([partida("vaca")] * 4 + [partida("gato", estrellas=2)])["nivel"] == 2
    assert nivel_sugerido([partida("vaca")] * 3 + [partida("gato", estrellas=2)] * 2)["nivel"] == 1
    assert nivel_sugerido([partida("vaca", 3)] * 5)["nivel"] == 3
    mixto = [partida("vaca", 2, 3), partida("gato", 2, 2), partida("pez", 2, 1), partida("rana", 2, 3), partida("pato", 2, 2)]
    assert nivel_sugerido(mixto)["nivel"] == 2
    assert nivel_sugerido([partida("vaca", 2, 2)] * 4 + [partida("gato", 2, 3)])["nivel"] == 1
    assert nivel_sugerido([partida("vaca", 1, 1)] * 5)["nivel"] == 1
    assert nivel_sugerido([partida("vaca", 2, 3)] * 5 + [partida("gato", 3, 2)])["nivel"] == 3
    aventura = [partida("vaca", 3, 3, aventura="a1") for _ in range(5)]
    assert nivel_sugerido(aventura + [partida("gato", 1, 1), partida("pez", 1, 1)])["nivel"] == 3


def test_director_prefiere_palabras_nuevas_y_respeta_exclusiones():
    conocidas = [k for k in CAT.respuestas][:20]
    historial = [partida(k) for k in conocidas for _ in range(3)]
    faltan = set(CAT.respuestas) - set(conocidas)
    for semilla in range(30):
        plan = planificar(CAT, BANCO, historial, random.Random(semilla))
        assert plan["objetivo"] in faltan
        assert plan["escenario"]["objetivo"] == plan["objetivo"]
    excluir = list(faltan)
    for semilla in range(30):
        assert planificar(CAT, BANCO, historial, random.Random(semilla), excluir)["objetivo"] not in faltan


def test_director_refuerza_las_palabras_que_cuestan():
    historial = [partida(k) for k in CAT.respuestas for _ in range(4)]
    historial += [partida("rana", estrellas=1) for _ in range(6)] + [partida("vaso", estrellas=2) for _ in range(6)]
    for ultima, esperada in (("pez", "vaso"), ("silla", "rana")):
        h = historial + [partida("perro"), partida("gato"), partida(ultima)]
        veces = {"rana": 0, "vaso": 0}
        for semilla in range(200):
            elegido = candidatos(CAT, h, random.Random(semilla))[0]["clave"]
            if elegido in veces:
                veces[elegido] += 1
        assert sum(veces.values()) > 140 and veces[esperada] > 100


def test_director_alterna_animales_y_objetos():
    cambios = 0
    for semilla in range(20):
        rng = random.Random(semilla)
        h = []
        for _ in range(10):
            plan = planificar(CAT, BANCO, h, rng)
            if h and CAT.categoria(plan["objetivo"]) != CAT.categoria(h[-1]["objetivo"]):
                cambios += 1
            h.append(partida(plan["objetivo"], escenario=plan["escenario"]["id"]))
    assert cambios > 0.7 * 20 * 9


def test_director_no_repite_la_palabra_reciente_ni_el_tablero():
    historial = [partida(k) for k in CAT.respuestas]
    for semilla in range(40):
        rng = random.Random(semilla)
        h = list(historial)
        for _ in range(6):
            plan = planificar(CAT, BANCO, h, rng)
            assert plan["objetivo"] != h[-1]["objetivo"]
            h.append(partida(plan["objetivo"], plan["nivel"]["nivel"], escenario=plan["escenario"]["id"]))
    ultimo = BANCO["vaca"]["1"][1]["id"]
    for semilla in range(20):
        e = elegir_escenario(BANCO, "vaca", 1, [partida("vaca", escenario=ultimo)], random.Random(semilla))
        assert e["id"] != ultimo


def test_el_nivel_no_cambia_en_medio_de_la_aventura():
    anterior = [partida("gato", 1, 2, aventura="a1")] + [partida("vaca", 1, 3, aventura="a1")] * 3 + [partida("gato", 1, 2, aventura="a1")]
    actual = [partida("pez", 1, 3, aventura="a2")] * 2
    historial = anterior + actual
    assert nivel_sugerido(historial)["nivel"] == 2
    assert nivel_de_aventura(historial, "a2")["nivel"] == 1
    plan = planificar(CAT, BANCO, historial, random.Random(1), aventura="a2")
    assert plan["nivel"]["nivel"] == 1 and plan["escenario"]["nivel"] == 1
    assert planificar(CAT, BANCO, historial, random.Random(1), aventura="a3")["nivel"]["nivel"] == 2
    s = Sesion(semilla=4)
    historial, usadas = [partida("vaca", 1, 3, aventura="a1") for _ in range(5)], []
    niveles = []
    for _ in range(5):
        v = s.nueva(modo="aventura", historial=historial, excluir=usadas, aventura="a2")
        niveles.append(v["nivel"])
        objetivo = v["objetivo"]["clave"]
        fin = s.elegir([c["clave"] for c in v["tablero"] if c["clave"] != objetivo][0])
        usadas.append(objetivo)
        historial.append(dict(partida(objetivo, v["nivel"], 1, aventura="a2")))
    assert niveles == [2] * 5
    assert nivel_de_aventura(historial, "a3")["nivel"] == 1


def test_volver_a_un_lugar_abierto_no_mueve_la_escalera():
    subida = [partida("vaca", 1, 3, aventura="a1")] * 5 + [partida("pez", 2, 3, aventura="a2")] * 5
    assert nivel_sugerido(subida)["nivel"] == 3
    assert lugares(subida) == {"recomendado": 3, "abiertos": 3}
    repaso = [partida("gato", 1, 1, aventura="a3", lugar_elegido=True)] * 5
    assert nivel_sugerido(subida + repaso)["nivel"] == 3
    assert lugares(subida + repaso) == {"recomendado": 3, "abiertos": 3}
    baja = subida + [partida("gato", 3, 1, aventura="a4")] * 5
    assert lugares(baja) == {"recomendado": 2, "abiertos": 3}
    assert lugares([]) == {"recomendado": 1, "abiertos": 1}
    plan = planificar(CAT, BANCO, subida + repaso, random.Random(5), nivel=1, aventura="a5", elegido=True)
    assert plan["nivel"]["nivel"] == 1 and plan["escenario"]["nivel"] == 1 and "elegido por el estudiante" in plan["nivel"]["motivo"]


def test_mejorar_figuritas_elige_solo_de_la_lista():
    historial = [partida(k, 1, 3, aventura="a1") for k in CAT.respuestas]
    historial += [partida("gato", 1, 2, aventura="a2"), partida("silla", 2, 1, aventura="a2")]
    for semilla in range(20):
        plan = planificar(CAT, BANCO, historial, random.Random(semilla), solo=["perro", "silla"], aventura="a3")
        assert plan["objetivo"] in ("perro", "silla")
    plan = planificar(CAT, BANCO, historial, random.Random(1), excluir=["perro", "silla"], solo=["perro", "silla"], aventura="a3")
    assert plan["objetivo"] not in ("perro", "silla")
    s = Sesion(semilla=2)
    v = s.nueva(modo="aventura", historial=historial, aventura="a3", solo=["silla"], nivel=1, elegido=True)
    assert v["objetivo"]["clave"] == "silla" and v["nivel"] == 1


def test_consejos_de_yachi():
    vacio = consejos(CAT, [], semilla=1)
    assert vacio[0]["texto"].startswith("Tu álbum tiene 24 figuritas") and len(vacio) >= 12
    historial = [partida(k, 1, 3, aventura="a1") for k in list(CAT.respuestas)[:23] if k != "gato"]
    historial += [partida("gato", 1, 1, aventura="a2"), partida("gato", 1, 1, aventura="a2")]
    lista = consejos(CAT, historial, semilla=2)
    textos = [c["texto"] for c in lista]
    falta = [k for k in CAT.respuestas if k not in [r["objetivo"] for r in historial]][0]
    assert any(CAT.nombre(falta) in t and "Te falta la figurita" in t for t in textos)
    assert any(t.startswith("Te ayudo con el gato: le gusta perseguir ratones") for t in textos)
    assert "Tu figurita del gato es de bronce. Si la adivinas al primer intento, ¡será de oro!" in textos
    assert all(c["texto"] and c["tipo"] in ("progreso", "ayuda", "juego", "dato") for c in lista)
    assert all(p["arasaac"] for c in lista for p in c["pictos"])
    assert textos == [c["texto"] for c in consejos(CAT, historial, semilla=2)]
    assert len(set(textos)) == len(textos)


def test_sesion_modo_aventura():
    s = Sesion(semilla=3)
    historial, usadas = [], []
    for estacion in range(5):
        v = s.nueva(modo="aventura", historial=historial, excluir=usadas)
        objetivo = v["objetivo"]["clave"]
        assert objetivo not in usadas and v["director"]["candidatos"][0]["clave"] == objetivo
        assert len(v["tablero"]) == TAMANO[v["nivel"]]
        fin = s.elegir(objetivo)
        assert fin["terminado"] and fin["estrellas"] == 3 and fin["resumen"]["objetivo"] == objetivo
        usadas.append(objetivo)
        historial.append(dict(fin["resumen"], fecha="2026-11-20T10:00:00"))
    assert len(set(usadas)) == 5 and historial[-1]["nivel"] == 1 and s.nueva(modo="aventura", historial=historial)["nivel"] == 2
    fijo = s.nueva(modo="aventura", historial=historial, nivel=3)
    assert fijo["nivel"] == 3 and "educador" in fijo["director"]["nivel"]["motivo"]
    libre = s.nueva(objetivo="silla", nivel=2)
    assert libre["objetivo"]["clave"] == "silla" and len(libre["tablero"]) == 6
    pedido = s.nueva(modo="aventura", escenario="vaca-2b", historial=historial)
    assert pedido["escenario"] == "vaca-2b" and pedido["objetivo"]["clave"] == "vaca" and pedido["director"] is None
    assert s.nueva(escenario="E06")["objetivo"]["clave"] == "conejo"


def test_ficha_y_estudiante_de_demostracion():
    s = Sesion(semilla=1)
    ficha = s.ficha("vaca")
    textos = [p["texto"] for p in ficha["pistas"]]
    assert textos[0] == "Es un animal" and "Come hierba" in textos and ficha["nombre"] == "la vaca"
    historial = s.historial_demo(semilla=52, aventuras=4)
    assert len(historial) == 20 and sum(1 for r in historial if r["fin_aventura"]) == 4
    assert [r["fecha"] for r in historial] == sorted(r["fecha"] for r in historial)
    otra = Sesion(semilla=9).historial_demo(semilla=52, aventuras=4)
    assert [(r["objetivo"], r["estrellas"]) for r in otra] == [(r["objetivo"], r["estrellas"]) for r in historial]
    casi = s.historial_demo(semilla=7, aventuras=6, reservar=1)
    assert progreso.resumen(CAT, casi)["total"] == 23
    json.dumps(casi, ensure_ascii=False)
