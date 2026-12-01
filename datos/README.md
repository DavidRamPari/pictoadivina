# Datos

- `catalogo.json`: 24 pictogramas de respuesta (12 animales y 12 objetos) con sus atributos y 76 pictogramas de apoyo para pistas, preguntas e instrucciones. Un `*` indica que el atributo puede tener cualquier valor.
- `escenarios.json`: 24 escenarios oficiales (E01 a E24), 8 por nivel; cada pictograma es la respuesta de uno y cada adivinanza tiene una sola respuesta.
- `banco_escenarios.json`: 216 tableros preconfigurados, 3 por palabra y nivel, que usa la aventura. Incluye los 24 oficiales; los demás se generan con `python -m pictoadivina.banco` y todos tienen una adivinanza con una sola respuesta.
- `pictogramas/`: los 100 pictogramas en PNG, nombrados con su número de ARASAAC.
- `tableros_entrenamiento.json`: 900 tableros generados al azar para entrenar al agente; ninguno coincide con los escenarios oficiales.

No hay datos personales: el juego solo pide un apodo o código y el historial queda en el navegador del equipo donde se jugó.

Pictogramas: Sergio Palao. Origen: ARASAAC (https://arasaac.org). Licencia: CC BY-NC-SA. Propiedad: Gobierno de Aragón (España).
