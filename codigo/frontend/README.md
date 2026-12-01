# Interfaz web (frontend)

Página estática sin paso de compilación. Al abrirse carga Pyodide desde `vendor/pyodide`, copia el paquete `pictoadivina`, el catálogo, el banco de escenarios y la tabla Q al sistema de archivos del navegador y desde ahí llama a `pictoadivina.sesion`.

| Archivo | Qué hace |
|---|---|
| `index.html` | Contenedores de las pantallas y carga de estilos y módulos |
| `css/base.css` | Colores, tipografía, botones, Yachi y sus expresiones, figuritas |
| `css/mundo.css` | Inicio (noche y día), globo de Yachi, mapa de la aventura, premio, álbum y diploma |
| `css/juego.css` | Pantalla de la adivinanza y panel «Así decide la IA» |
| `css/docente.css` | Zona del educador (tema oscuro), resumen «Cómo va» y estilos de impresión |
| `js/main.js` | Arranque, ajustes globales y teclado |
| `js/arte.js` | Dibujos en SVG: Yachi (armado por partes, con articulaciones y párpados; las alas se calculan con `formaAla` y van pegadas al cuerpo), su ropa (chullo andino con orejeras, trenzas y pompones, cuya punta se dobla con `formaChullo`; moño, bufanda, lentes, sombrero de explorador, birrete, corona y capa de rey), íconos, medallas, figuritas y dibujos de los estudiantes |
| `js/titere.js` | Animación de Yachi: resortes de segundo orden, estados de ánimo, acciones (saludar, celebrar, despertar, saltar, guiñar, reír y bailar), parpadeo, mirada (solo mira algo cuando el juego se lo pide, por ejemplo la tarjeta elegida; no sigue el mouse), respiración, alas que se abren desde el hombro con la punta que se queda atrás al moverse, física de los adornos (orejas, punta y orejeras del chullo, trenzas, pompones, bufanda, moño, capa, borla del birrete, sombrero y corona) y gestos al hablar |
| `js/labios.js` | Sincronía de labios: convierte la frase en sílabas y formas del pico (abierto, redondo, cerrado en m, b y p) y la ajusta con las palabras que avisa la voz del navegador |
| `js/escenas.js` | Escenas en SVG: paisaje del inicio, árbol de Yachi y los tres terrenos del mapa (valle, selva y nevado) con su camino y la casa de Yachi |
| `js/motor.js` | Carga de Pyodide y llamadas al motor de Python |
| `js/datos.js` | Estudiantes, historial, ropa de Yachi por partes (cabeza, cuello y ojos) y ajustes en `localStorage` (con migración de las versiones anteriores) |
| `js/audio.js` | Voz y efectos de sonido. La voz es la síntesis en español del dispositivo (Web Speech API): se ordenan las voces por naturalidad (primero las «Natural» u «Online» de Edge y las de Google, luego por país) y el educador puede elegir otra; cada frase avisa cuándo empieza, cada palabra y cuándo termina, para que las animaciones no se crucen con la voz |
| `js/estado.js` | Cambio de pantalla, progreso del estudiante y ropa de Yachi |
| `js/ui.js` | Piezas comunes: pictograma, figurita, confeti, avisos y ventanas |
| `js/mundo.js` | Inicio (despertar a Yachi, saludo, consejos y reacciones al tocarlo), «¿Quién juega?», mapa con niveles y su medalla, premio (figurita, medalla y ropa nueva en una sola tarjeta), fin de la aventura, álbum, ropa de Yachi y diploma |
| `js/juego.js` | Pantalla de la adivinanza |
| `js/ia.js` | Panel «Así decide la IA» y gráficos de valores Q |
| `js/docente.js` | Zona del educador: estudiantes, «Cómo va» (con el detalle técnico plegado), ajustes y «Cómo decide la IA» |
| `js/informe.js` | Resumen en palabras simples de cada estudiante (estado, palabras que reconoce y que debe practicar, ayuda que le sirve e ideas para la próxima sesión) y el informe en PDF que se descarga con jsPDF (`vendor/jspdf`) |

- **Jugar:** un solo botón principal por pantalla; se responde tocando o con las teclas 1 a 8, y la tecla R repite la voz.
- **Accesibilidad:** pictogramas grandes con su palabra, alto contraste, voz en cada mensaje y opción de animaciones suaves. También respeta la preferencia de movimiento reducido del sistema.
- **Modo narrador:** está activado por defecto. La voz cuenta lo que pasa en un recuadro de narrador (con un parlante, sin cola hacia Yachi) y Yachi no mueve el pico: responde con gestos (asiente, celebra, anima). Si se apaga en Ajustes de la zona del educador, vuelven los globos y Yachi habla con el pico sincronizado (`labios.js`).
- **Panel de la IA:** el botón del cerebro de la adivinanza viene apagado; se activa en la zona del educador, en «Cómo decide la IA», solo para demostraciones.
- **Yachi animado:** cada Yachi grande (inicio, mapa, adivinanza, final y ropero) es un títere: `titere.animar(nodo)` lo arma desde los `data-h` (nombre de la pieza) y `data-p` (punto de giro) del SVG. Con animaciones suaves los movimientos grandes bajan a un tercio y no hay saltos. Los Yachi pequeños (botones, diploma) quedan quietos. Los gestos se pueden probar con `titere.de(nodo).accion("asiente")` desde la consola.
- **Voz:** el navegador no deja hablar a una página hasta que el usuario la toca. Por eso, al abrir el juego, Yachi duerme y el primer toque («Despertar a Yachi») lo despierta; desde ahí la voz narra sola.
- **Informe para el educador:** «Descargar informe» arma un PDF A4 con el resumen de «Cómo va» y los pictogramas con su atribución a ARASAAC. La librería jsPDF se carga solo cuando se usa y el service worker la guarda para que funcione sin conexión.
- **Datos:** todo se guarda en el `localStorage` del navegador (clave `pictoadivina.v2`), por estudiante (apodo o código, sin datos personales). Nada se envía a un servidor. Desde Ajustes se descarga y se restaura una copia.
- **Sin conexión:** el service worker `sw.js` (en la raíz del proyecto) guarda los archivos después de la primera carga; `manifest.webmanifest` permite instalar el juego.
- **Pruebas:** con `?prueba` al final de la dirección queda disponible `window.PICTOADIVINA` para las pruebas automáticas.

Se abre con el servidor local de la raíz (`jugar.bat` o `servidor.py`), no con doble clic.
