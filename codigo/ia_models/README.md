# Modelos de IA

## Notebooks (en `notebooks/`, ejecutar en orden)

1. `01_formalizacion_y_baseline_id3.ipynb`: formalización del juego, validación de las 24 adivinanzas, ganancia de información y árbol ID3.
2. `02_entrenamiento_qlearning.ipynb`: jugador simulado, recompensa, entrenamiento de 5 semillas y análisis de convergencia. Guarda la tabla Q.
3. `03_evaluacion_y_partida_guiada.ipynb`: comparación con el baseline, pruebas estadísticas, estimador de perfil y partida guiada paso a paso.
4. `04_director_y_album.ipynb`: banco de escenarios, escalera de nivel y director de la aventura frente a elegir al azar y a una rotación fija.

## Modelos

- `modelos/q_tabla.json`: tabla Q final (promedio de 5 semillas), con hiperparámetros y tasas de acierto por perfil. Es la que usa el juego.
- `modelos/q_tabla_sin_perfil.json`: versión sin el perfil en el estado, para la comparación.

## Resultados

CSV con las curvas de entrenamiento, el acuerdo entre semillas, la política aprendida, las 28 800 partidas de evaluación, el resumen por perfil, las pruebas estadísticas y la efectividad de cada ayuda, y la simulación del director (`director_simulacion.csv`).
