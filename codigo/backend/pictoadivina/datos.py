"""Rutas del proyecto y carga del catálogo de pictogramas y de los escenarios."""

import json
import os
from pathlib import Path

RAIZ = Path(os.environ.get("PICTOADIVINA_RAIZ") or Path(__file__).resolve().parents[3])
RUTA_CATALOGO = RAIZ / "datos" / "catalogo.json"
RUTA_ESCENARIOS = RAIZ / "datos" / "escenarios.json"
RUTA_Q = RAIZ / "codigo" / "ia_models" / "modelos" / "q_tabla.json"


def leer_json(ruta):
    """Lee un archivo JSON en UTF-8."""
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


def cargar_catalogo(ruta_catalogo=None, ruta_escenarios=None):
    """Devuelve el catálogo con sus escenarios listo para jugar."""
    from .catalogo import Catalogo
    return Catalogo(leer_json(ruta_catalogo or RUTA_CATALOGO), leer_json(ruta_escenarios or RUTA_ESCENARIOS))
