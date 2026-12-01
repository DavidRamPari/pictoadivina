"""Frases de Yachi: pistas, explicación del error y frases de ánimo que no se repiten seguidas."""

LUGAR = {"casa": "la casa", "granja": "la granja", "agua": "el agua", "árbol": "el árbol", "cocina": "la cocina",
         "baño": "el baño", "dormitorio": "el dormitorio", "escuela": "la escuela", "parque": "el parque"}
USO = {"comer": "comer", "beber": "beber", "descansar": "descansar", "vestir": "vestirnos", "asearse": "asearnos",
       "estudiar": "estudiar", "llevar": "llevar cosas", "jugar": "jugar"}
USO_PICTO = {"comer": "comer", "beber": "beber", "descansar": "descansar", "vestir": "vestirse", "asearse": "lavar",
             "estudiar": "estudiar", "llevar": "llevar", "jugar": "jugar"}
CUBIERTO = {"pelo": "pelo", "plumas": "plumas", "escamas": "escamas", "lana": "lana", "piel": "la piel lisa"}
NUM = {2: "dos", 4: "cuatro"}
LUGAR_PICTO = {"agua": "lago"}
FORMA_PICTO = {"redonda": "redondo", "alargada": "largo", "rectangular": "rectángulo"}

ANIMO = ["¡Intenta otra vez!", "¡Tú puedes!", "¡Vamos de nuevo!", "¡Sigue intentando!", "¡Casi, mira bien!"]
FELICITA = {
    3: ["¡Genial!", "¡Al primer intento!", "¡Increíble!", "¡Qué rápido!"],
    2: ["¡Bien hecho!", "¡Eso es!", "¡Así se hace!"],
    1: ["¡Eso es!", "¡Bien hecho!", "¡Así se hace!"],
}


def frase_pista(atributo, v, categoria="animal"):
    """Pictogramas y texto de una pista (atributo, valor)."""
    if atributo == "categoria":
        return ["ser", v], "Es un %s" % v
    if atributo == "vive_en":
        return ["vivir", LUGAR_PICTO.get(v, v)], "Vive en %s" % LUGAR[v]
    if atributo == "esta_en":
        return ["estar", v], "Está en %s" % LUGAR[v]
    if atributo == "cubierto_de":
        return ["tener", v], "Tiene %s" % CUBIERTO[v]
    if atributo == "patas":
        if v == 0:
            return ["no", "tener", "pata"], "No tiene patas"
        return ["tener", NUM[v], "pata"], "Tiene %s patas" % NUM[v]
    if atributo == "tamano":
        return ["ser", v], "Es de tamaño %s" % v
    if atributo == "come":
        return ["comer", v], "Come %s" % v
    if atributo == "uso":
        return [USO_PICTO[v]], "Sirve para %s" % USO[v]
    if atributo == "forma":
        return ["ser", FORMA_PICTO[v]], "Tiene forma %s" % v
    if atributo == "sonido":
        return ["oír", "sonido"], "Hace ¡%s!" % v
    if atributo in ("rasgo", "sirve_para"):
        clave, texto = v
        return [clave], texto
    raise ValueError(atributo)


def frase_negativa(sujeto, atributo, v):
    """Explica por qué el pictograma tocado no cumple una pista."""
    suj = sujeto[0].upper() + sujeto[1:]
    if atributo == "categoria":
        return "%s no es un %s" % (suj, v)
    if atributo == "vive_en":
        return "%s no vive en %s" % (suj, LUGAR[v])
    if atributo == "esta_en":
        return "%s no está en %s" % (suj, LUGAR[v])
    if atributo == "cubierto_de":
        return "%s no tiene %s" % (suj, CUBIERTO[v])
    if atributo == "patas":
        return "%s sí tiene patas" % suj if v == 0 else "%s no tiene %s patas" % (suj, NUM[v])
    if atributo == "tamano":
        return "%s no es de tamaño %s" % (suj, v)
    if atributo == "come":
        return "%s no come %s" % (suj, v)
    if atributo == "uso":
        return "%s no sirve para %s" % (suj, USO[v])
    if atributo == "forma":
        return "%s no tiene forma %s" % (suj, v)
    if atributo == "sonido":
        return "%s no hace ¡%s!" % (suj, v)
    return "%s no es la respuesta" % suj


def unir_adivinanza(textos):
    """Une varias pistas en una sola frase: «Tiene pelo y come hierba»."""
    textos = [t.rstrip(".") for t in textos if t]
    if not textos:
        return ""
    partes = [textos[0]] + [t[0].lower() + t[1:] for t in textos[1:]]
    if len(partes) == 1:
        return partes[0]
    return ", ".join(partes[:-1]) + " y " + partes[-1]


class Variedad:
    """Elige frases al azar sin repetir la anterior, para que Yachi no suene repetitivo."""

    def __init__(self, frases, rng):
        self.frases = list(frases)
        self.rng = rng
        self.ultima = None

    def elegir(self):
        opciones = [f for f in self.frases if f != self.ultima] or self.frases
        self.ultima = self.rng.choice(opciones)
        return self.ultima
