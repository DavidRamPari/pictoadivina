"""Catálogo de pictogramas: atributos de las 24 respuestas y pictogramas de apoyo."""

COMPUESTOS = ("rasgo", "sirve_para")


class Catalogo:
    """Acceso a los atributos de cada pictograma de respuesta y a los escenarios del juego."""

    def __init__(self, datos, escenarios):
        self.fuente = datos["fuente"]
        self.respuestas = datos["respuestas"]
        self.apoyo = datos["apoyo"]
        self.comunes = datos["atributos"]["comunes"]
        self.fuertes = datos["atributos"]["fuertes"]
        self.escenarios = escenarios["escenarios"]
        self.por_id = {e["id"]: e for e in self.escenarios}

    def valor(self, item, atributo):
        """Valor crudo de un atributo ("*" significa que puede ser cualquiera)."""
        return self.respuestas[item].get(atributo)

    def valores_ciertos(self, item, atributo):
        """Valores que se pueden afirmar del pictograma para armar una pista."""
        x = self.valor(item, atributo)
        if x is None or x == "*":
            return []
        if atributo in COMPUESTOS:
            return [tuple(x)]
        return list(x) if isinstance(x, list) else [x]

    def coincide(self, item, atributo, v):
        """True si el pictograma cumple la pista (atributo, valor)."""
        x = self.valor(item, atributo)
        if x == "*":
            return True
        if x is None:
            return False
        if atributo in COMPUESTOS:
            return tuple(x) == tuple(v)
        return v in x if isinstance(x, list) else x == v

    def categoria(self, item):
        return self.respuestas[item]["categoria"]

    def nombre(self, item):
        return self.respuestas[item]["nombre"]

    def articulo(self, item):
        return "la" if self.nombre(item).endswith("a") else "el"

    def con_articulo(self, item):
        return "%s %s" % (self.articulo(item), self.nombre(item))

    def atributos_comunes(self, item):
        return self.comunes[self.categoria(item)]

    def atributos_fuertes(self, item):
        return self.fuertes[self.categoria(item)]

    def picto(self, clave):
        """Datos para dibujar un pictograma: etiqueta, id de ARASAAC y emoji de respaldo."""
        if clave in self.respuestas:
            r = self.respuestas[clave]
            return {"clave": clave, "label": r["nombre"].upper(), "arasaac": r["arasaac"], "emoji": r["emoji"]}
        if clave in self.apoyo:
            a = self.apoyo[clave]
            return {"clave": clave, "label": a["etiqueta"], "arasaac": a["arasaac"], "emoji": a["emoji"]}
        return {"clave": clave, "label": str(clave).upper(), "arasaac": None, "emoji": "❔"}

    def escenarios_nivel(self, nivel):
        return [e for e in self.escenarios if e["nivel"] == int(nivel)]
