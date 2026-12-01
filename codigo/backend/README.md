# Motor del juego (backend)

Paquete `pictoadivina`, escrito solo con la biblioteca estándar de Python para que funcione igual en los notebooks y en el navegador (Pyodide).

| Módulo | Qué hace |
|---|---|
| `datos.py` | Rutas del proyecto y carga del catálogo, los escenarios y la tabla Q |
| `catalogo.py` | Atributos de los 24 pictogramas de respuesta y datos de cada pictograma |
| `lenguaje.py` | Frases de Yachi: pistas, explicación del error y ánimo sin repetir la anterior |
| `informacion.py` | Entropía, ganancia de información, adivinanza inicial y árbol ID3 |
| `juego.py` | Estado de la partida, reglas, acciones válidas y las cinco ayudas (repetir solo una vez) |
| `politicas.py` | Políticas: aleatoria, escalera ID3 (baseline) y Q-learning |
| `simulador.py` | Jugadores simulados por perfil, recompensas y tableros de entrenamiento |
| `qlearning.py` | Agente Q-learning, entrenamiento y promedio de tablas |
| `perfil.py` | Estimador bayesiano del perfil del estudiante |
| `metricas.py` | Métricas de la guía con intervalos de confianza |
| `banco.py` | Banco de 216 escenarios validados (3 por palabra y nivel) y su generador |
| `progreso.py` | Álbum de figuritas, medallas, ropa de Yachi y dominio de cada palabra a partir del historial |
| `director.py` | Director de la aventura: nivel fijo para toda la aventura (escalera), lugares abiertos y elección de la palabra con muestreo de Thompson |
| `consejos.py` | Lo que dice Yachi cuando lo tocan en el inicio: figurita que falta, ayuda con la palabra que más cuesta, medalla más cercana y datos de las palabras |
| `sesion.py` | Puente con la interfaz web: recibe y devuelve JSON (partidas, progreso, fichas, consejos y estudiante de demostración) |

Ejemplo:

```python
from pictoadivina.datos import cargar_catalogo, leer_json, RUTA_Q
from pictoadivina.juego import Juego
from pictoadivina.politicas import PoliticaQ

cat = cargar_catalogo()
juego = Juego(cat, politica=PoliticaQ(leer_json(RUTA_Q)["q"]), perfil="bajo")
print(juego.iniciar("E06")[0].texto)
for m in juego.elegir("gato"):
    print(m.tipo, m.texto)
```

Pruebas: `python -m pytest` desde esta carpeta. Son 75: revisan que las adivinanzas de los 24 escenarios oficiales y de los 216 del banco tengan una sola respuesta, las reglas del juego, el estimador, el álbum y las medallas, el director (incluido que el nivel no cambie a mitad de una aventura, que repasar en un lugar elegido no mueva la escalera y que «Mejorar figuritas» elija solo de esa lista), los consejos de Yachi y el puente JSON.

El banco se regenera con `python -m pictoadivina.banco` (siempre sale igual con la semilla 7).
