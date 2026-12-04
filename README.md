# PictoAdivina

Juego de adivinanzas con pictogramas para la Asociación Educativa Kallpa (proyecto Kallpa-Play AI). El juego plantea una adivinanza con pictogramas, texto y voz, y el estudiante toca la respuesta. Cuando se equivoca, un agente de inteligencia artificial decide qué ayuda darle. Cada acierto da una figurita para un álbum de 24 palabras. Una voz narra la partida y Yachi, un búho animado con chullo andino, responde con gestos: asiente, celebra y anima.

Curso Inteligencia Artificial (1ASI0404), UPC, ciclo 2026-20, NRC 9138, Grupo 3.

- **Juego en línea:** https://pictoadivina.netlify.app
- **Video de una partida completa:** https://pictoadivina.netlify.app/video/
- **Informe final y manual de usuario:** carpeta [`docs/`](docs/)

| Integrante | Rol |
|---|---|
| Ayala Condori, Lieserl Noemí | Accessibility & UI Developer |
| Monge Jimenez, Mateo Alonso | Input & Perception Specialist |
| Quito Anccasi, Antony Rodrigo | Pipeline Architect / QA |
| Ramos Parihuaman, David Miguel | Reasoning & Game Logic Engineer |

## Estructura

| Carpeta o archivo | Contenido |
|---|---|
| `codigo/frontend/` | Interfaz web: pantallas, dibujos de Yachi y los mapas, animación, voz y zona del educador |
| `codigo/backend/` | Motor del juego en Python (paquete `pictoadivina`) con sus 75 pruebas automáticas |
| `codigo/ia_models/` | Notebooks de formalización, entrenamiento y evaluación, tabla Q final y resultados en CSV |
| `datos/` | Catálogo de 100 pictogramas, 24 escenarios oficiales, banco de 216 escenarios y tableros de entrenamiento |
| `docs/` | Informe final, manual de usuario y figuras |
| `video/` | Video demostrativo de una partida completa (`PictoAdivina_video_demo.mp4`) y la página que lo muestra |
| `servidor.py`, `jugar.bat`, `jugar.sh` | Servidor local para jugar en la computadora |
| `index.html`, `sw.js`, `netlify.toml`, `_headers`, `_redirects` | Entrada del sitio, funcionamiento sin conexión y configuración de Netlify |

Cada carpeta de `codigo/` y `datos/` tiene su propio README.

## Cómo jugar en la computadora

Hace falta Python 3.9 o más reciente (solo para el servidor local) y un navegador actual (Chrome o Edge recomendados).

- **Windows:** doble clic en `jugar.bat`.
- **macOS o Linux:** `./jugar.sh` o `python3 servidor.py`.

Se abre el navegador en `http://localhost:8000/codigo/frontend/`. Para cerrar el juego, cierra la ventana del servidor. No se puede abrir `codigo/frontend/index.html` con doble clic: el navegador bloquea la carga de archivos desde `file://`, por eso se usa el servidor local.

## Publicar en Netlify

El proyecto es una página estática y no necesita compilarse.

- **Con la CLI de Netlify**, desde la raíz del repositorio: `netlify deploy --prod --dir . --no-build`.
- **Conectando este repositorio** desde Netlify: el comando de build queda vacío y la carpeta a publicar es la raíz (`.`), como indica `netlify.toml`.
- **Arrastrando la carpeta** del proyecto a https://app.netlify.com/drop.

Después de la primera carga el juego queda guardado en el navegador (service worker `sw.js`), funciona sin conexión y se puede instalar en una tablet con «Agregar a la pantalla de inicio».

## Qué gana el estudiante

- Se juega por **aventuras** de 3, 5 u 8 adivinanzas en un mapa (5 por defecto; el educador lo cambia). Hay tres **niveles**, cada uno con su terreno: valle (4 dibujos), selva (6) y nevado (8). El director decide el nivel al empezar cada aventura y abre el siguiente cuando el estudiante juega muy bien.
- Cada acierto da una **figurita**: de oro al primer intento, de plata si acierta por sí mismo después de algún error y de bronce si necesitó «quedan dos» o «te lo muestro». Nadie se queda sin figurita y nunca hay pantalla de derrota. Cada acierto se celebra una sola vez: la voz confirma la respuesta y una tarjeta muestra la figurita ganada.
- Cada nivel tiene su **medalla** de bronce, plata u oro, que sale de su mejor aventura: oro si todas las figuritas fueron de oro y plata si ninguna fue de bronce. Con el botón «Niveles» del mapa se ve la medalla de cada nivel y se puede volver a jugar uno abierto para mejorarla.
- El **álbum** tiene 24 figuritas y 8 medallas; cada medalla le da una prenda a Yachi (chullo, moño, bufanda, lentes, sombrero de explorador, birrete, corona y capa de rey). Al ganarla, la misma tarjeta de la figurita lo avisa con un botón que lleva a Mi álbum, en Ropa de Yachi, para ponérsela; nunca se la pone sola. Al completar el álbum hay un diploma para imprimir.
- **Mejorar figuritas** arma una aventura corta con las de plata y bronce para intentar que sean de oro. Esas aventuras de repaso, y las de un nivel elegido a mano, no mueven la escalera del director.

## Qué hace la IA

1. **Director de la aventura:** fija el nivel con una escalera que mira los aciertos al primer intento de las últimas 5 partidas y elige la palabra de cada adivinanza con muestreo de Thompson sobre el dominio de cada palabra. El tablero sale de un banco de 216 escenarios validados.
2. **Baseline (ID3):** la ganancia de información elige qué pista dar; la ayuda sube un escalón por error (pista, pista fuerte, quedan dos, te lo muestro).
3. **Modelo principal (Q-learning):** decide qué ayuda dar (repetir, pista, pista fuerte, quedan dos o te lo muestro) según el perfil del jugador, cuántos errores lleva, la última ayuda y cómo se equivocó.
4. **Estimador de perfil:** un clasificador bayesiano estima si el estudiante necesita más o menos apoyo a partir de sus últimas 12 partidas.

El panel «Así decide la IA», que muestra las decisiones del agente durante la adivinanza, viene apagado para que el estudiante no lo vea; se activa para demostraciones en la zona del educador, en «Cómo decide la IA». La zona del educador (botón del birrete, se entra manteniendo presionado) tiene los estudiantes, la pestaña «Cómo va», los ajustes y la sección técnica «Cómo decide la IA». «Cómo va» resume a cada estudiante en palabras simples y con pictogramas: qué palabras ya reconoce, cuáles practicar, qué le ayuda e ideas para la próxima sesión. El botón «Descargar informe» baja ese resumen en un PDF de una página para el educador o la familia. Los gráficos y datos de la IA quedan en un «Detalle técnico» plegado.

## Accesibilidad

Pictogramas grandes con su palabra, alto contraste con borde negro, un solo botón principal por pantalla, voz en cada mensaje con botón para repetirla, pistas que quedan a la vista y error sin castigo. El **modo narrador** (activado por defecto) hace que la voz cuente lo que pasa en un recuadro de narrador, debajo de Yachi, mientras él responde con gestos; si se apaga en Ajustes, Yachi habla con globos y el pico sincronizado. La voz es la del dispositivo: el juego elige la más natural (en Microsoft Edge, las voces «Natural») y en Ajustes se puede escoger otra. Yachi también reacciona cuando lo tocan: guiña, se ríe, baila, saluda o salta según dónde lo toquen. La opción de animaciones suaves quita el confeti y los movimientos repetidos. Se juega con toques o con las teclas 1 a 8, en laptop, tablet o celular.

## Dónde se guardan los datos

Todo queda en el navegador de cada equipo, en su `localStorage` (clave `pictoadivina.v2`): estudiantes (apodo y dibujo), historial de partidas, aventura en curso, ropa de Yachi y ajustes. No hay servidor ni base de datos, y nada se envía por internet. Para llevar el historial a otro equipo se usa «Descargar copia» y «Restaurar copia» en los ajustes de la zona del educador.

## Pruebas

- Motor: `python -m pytest` desde `codigo/backend` (75 pruebas).
- Modelos: los notebooks de `codigo/ia_models/notebooks/` se ejecutan en orden y regeneran la tabla Q y los resultados.

## Créditos y derechos

- Pictogramas: Sergio Palao. Origen: ARASAAC (https://arasaac.org). Licencia: CC BY-NC-SA. Propiedad: Gobierno de Aragón (España). Se usan sin modificar y sin fines comerciales.
- Otros componentes de terceros (Pyodide, fuentes Fredoka y Nunito): ver [`AVISOS_DE_TERCEROS.md`](AVISOS_DE_TERCEROS.md).
- El código, los dibujos y el personaje Yachi son del Grupo 3. Se publican para la evaluación del curso; todos los derechos reservados.
