# Faro a Faro · revisión del reproductor

14 de diciembre de 2026 · Rama `spec-01-frogger-core` · Ruta `/juegos/frogger/jugar`

En el teléfono emulado el HUD ocupa 77 px menos y el tablero gana 16 px de ancho. Pausa y Salir alcanzan 44 px de altura. Las tres skins conservan la proporción 8:7, con una desviación horizontal del centro de 0 px y sin desplazamiento horizontal.

## Alcance y reproducción

Se revisó la web en Edge 159 para Windows con CDP y un perfil aislado de invitado. El servidor local de Next.js usó el catálogo de pruebas en PostgreSQL temporal. No se usaron cuentas reales ni se publicaron marcas. No se encontró un cliente nativo en el proyecto.

1. Abrir el reproductor como invitado en la ventana indicada. Para el teléfono, emular también el identificador de Android móvil y la entrada táctil.
2. Esperar a que se carguen el canvas y las fuentes. Comparar las tres opciones de Skin en el mismo estado de partida, a 950 ms de simulación, con tres vidas y cero puntos. El reloj de animación fue controlado desde la prueba para que las capturas coincidieran.
3. Medir HUD, controles y tablero con `getBoundingClientRect()`. Comparar los márgenes laterales y el ancho desplazable del documento con su ancho visible. La pila se alinea arriba, por lo que el centrado vertical de la página no es un criterio.

## Hallazgos corregidos

| Gravedad | Reproducción e impacto | Corrección en [player-frame.tsx](../../../components/player-frame.tsx) |
| --- | --- | --- |
| Media | En vertical a 375 px, el selector saltaba a otra fila y los botones medían 33 px de alto. | Se agruparon las tres acciones en una línea y se fijó una altura mínima de 44 px para los dos botones. El selector ya medía 44 px. |
| Media | La cabecera dejaba poco espacio para los datos y el tablero empezaba en Y = 260 px. | Título centrado y estadísticas distribuidas en una fila para el invitado. Se estrecharon los márgenes del marco. Ahora el tablero empieza en Y = 169 px. |
| Baja | El indicador del pie quedaba solo en su propia fila a 375 px. | El indicador comparte fila con la identificación del marco. Las instrucciones quedan debajo con más contraste. El pie pasa de 70 a 46 px. |

## Comparativas

Todas las medidas se expresan en píxeles CSS, a escala 1. Las capturas muestran la partida activa. Las columnas de medidas recogen alto del HUD y tamaño del tablero. Se inspeccionaron los doce PNG a escala natural.

| Web en Edge 159 · vista | Skin | Antes | Después | Resultado |
| --- | --- | --- | --- | --- |
| Teléfono emulado 375 × 812 vertical | Clásico | [208 · 315 × 275,63](antes-movil-classic.png) | [131 · 331 × 289,63](despues-movil-classic.png) | Aprobado |
| Teléfono emulado 375 × 812 vertical | Neón | [208 · 315 × 275,63](antes-movil-neon.png) | [131 · 331 × 289,63](despues-movil-neon.png) | Aprobado |
| Teléfono emulado 375 × 812 vertical | Retro | [208 · 315 × 275,63](antes-movil-retro.png) | [131 · 331 × 289,63](despues-movil-retro.png) | Aprobado |
| Escritorio 1120 × 900 horizontal | Clásico | [109 · 640,81 × 560,70](antes-escritorio-classic.png) | [97 · 640,81 × 560,70](despues-escritorio-classic.png) | Aprobado |
| Escritorio 1120 × 900 horizontal | Neón | [109 · 640,81 × 560,70](antes-escritorio-neon.png) | [97 · 640,81 × 560,70](despues-escritorio-neon.png) | Aprobado |
| Escritorio 1120 × 900 horizontal | Retro | [109 · 640,81 × 560,70](antes-escritorio-retro.png) | [97 · 640,81 × 560,70](despues-escritorio-retro.png) | Aprobado |

El tablero móvil pasó de 30 px por lado a 22 px por lado. En escritorio se mantuvo en 239,59 px por lado. Los márgenes del HUD móvil pasaron de 16 px por lado a 8 px. El excedente horizontal fue de 0 px en todas las comparativas.

## Interacciones y límites

- **Aprobado.** En el teléfono emulado, Pausa, Continuar y Salir respondieron al toque. El selector recibió foco con el toque y cambió de Clásico a Neón mediante flecha y Enter. Las capturas de las tres variantes usaron el evento de cambio del selector.
- **Aprobado.** Pasaron `npm run lint`, `npm run build` y `git diff --check`. La compilación habitual quedó restaurada.
- **Fuera de alcance.** La spec de este cartucho excluye controles táctiles de juego. El movimiento sigue necesitando teclado. No se añadieron paneles, gestos ni cambios al motor o al ranking.
- **Pendiente.** Sin autorización ampliada, la revisión se limitó a las dos vistas básicas. Quedan pendientes otros anchos, orientación horizontal del teléfono, giros, zoom, alias largos, estados de error, fin y revancha dentro de esta revisión. La legibilidad del texto integrado en el canvas a tamaños menores sigue siendo un riesgo. No se probaron equipos físicos, Chrome en Android ni Safari en iPhone.
