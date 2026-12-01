"""Estimación del perfil del jugador con un clasificador bayesiano sobre los aciertos al primer intento."""

import math

TASAS_PRIMER_INTENTO = {
    "bajo": {1: 0.52, 2: 0.44, 3: 0.45},
    "medio": {1: 0.71, 2: 0.64, 3: 0.65},
    "alto": {1: 0.88, 2: 0.85, 3: 0.85},
}
PERFIL_INICIAL = "medio"
MINIMO_PARTIDAS = 3


class EstimadorPerfil:
    """P(perfil | partidas) ∝ P(perfil) · Π P(acierto al primer intento | perfil, nivel), con prior uniforme."""

    def __init__(self, tasas=None):
        self.tasas = tasas or TASAS_PRIMER_INTENTO
        self.log_post = {p: math.log(1 / len(self.tasas)) for p in self.tasas}
        self.partidas = 0

    def actualizar(self, acierto_primer_intento, nivel=1):
        for p, por_nivel in self.tasas.items():
            q = por_nivel.get(int(nivel), por_nivel[1])
            self.log_post[p] += math.log(q if acierto_primer_intento else 1 - q)
        self.partidas += 1
        return self

    def probabilidades(self):
        m = max(self.log_post.values())
        w = {p: math.exp(v - m) for p, v in self.log_post.items()}
        total = sum(w.values())
        return {p: w[p] / total for p in w}

    def perfil(self, confianza=0.5):
        """Perfil más probable; con menos de 3 partidas o sin la confianza pedida se queda en «medio»."""
        if self.partidas < MINIMO_PARTIDAS:
            return PERFIL_INICIAL
        prob = self.probabilidades()
        mejor = max(prob, key=lambda p: (prob[p], p == PERFIL_INICIAL))
        return mejor if prob[mejor] >= confianza else PERFIL_INICIAL

    def resumen(self):
        return {"perfil": self.perfil(), "partidas": self.partidas,
                "probabilidades": {p: round(v, 3) for p, v in self.probabilidades().items()}}

    @classmethod
    def desde_historial(cls, historial, ultimas=12, tasas=None):
        """Estimación con las últimas partidas del estudiante, para que siga sus cambios."""
        est = cls(tasas)
        for r in list(historial)[-ultimas:]:
            est.actualizar(bool(r.get("primer_intento")), r.get("nivel", 1))
        return est
