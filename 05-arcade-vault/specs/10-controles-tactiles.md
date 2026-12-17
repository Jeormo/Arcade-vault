# SPEC 10 — Controles táctiles del reproductor

> **Status:** Aprobado  
> **Depends on:** SPEC 04, SPEC 06, SPEC 08, SPEC 09  
> **Date:** 2026-12-10  
> **Objective:** Colocar un panel de controles debajo de la pantalla de los cinco juegos con motor cuando se jueguen en un teléfono táctil en vertical.

## Alcance

- La ruta `/juegos/[id]/jugar` muestra el HUD, la pantalla y el panel en ese orden. El panel queda debajo del área jugable, sin cubrir el tablero ni alterar sus proporciones.
- El panel se muestra únicamente en teléfonos táctiles en vertical. En horizontal, en tablets y en PC queda oculto y no ocupa espacio. Reducir el ancho de una ventana de escritorio tampoco lo activa.
- En teléfonos, Rebote y Cambio de agujas reciben las acciones táctiles desde el panel. Los números de las agujas siguen visibles en la estación como referencia. El teclado y el ratón conservan su comportamiento de escritorio.
- El alcance se limita a la presentación y las entradas del reproductor. Los cartuchos simulados, las reglas de juego y el sistema de puntuaciones quedan fuera del cambio.

## Modelo de datos

El reproductor usa estado temporal para la visibilidad del panel y asocia cada puntero activo con su acción durante una pulsación sostenida. Reutiliza las acciones de los motores. No requiere persistencia ni migraciones.

## Plan de implementación

1. Partir de un reproductor compilable. Si sigue abierto el conflicto en `components/player-frame.tsx`, resolverlo conservando el selector de skins y las estadísticas de Cambio de agujas.
2. Añadir un panel compartido con botones de al menos 44 × 44 píxeles CSS, etiquetas accesibles y respuesta visual al pulsar. Detectar teléfonos Android y iPhone en el cliente mediante la identificación del navegador y su capacidad táctil. Combinar esa condición con la orientación vertical. Mantener el panel oculto durante la carga e inactivo durante la pausa y el fin de partida.
3. Dar a cada componente de juego el marco de pantalla con los efectos CRT y colocar su panel como hermano inmediatamente posterior a la pantalla, antes del pie de la carcasa. Migrar Asteroids, Snake y Fundición y retirar sus botones anteriores.
4. Conectar Rebote a la misma entrada direccional que usa el teclado y Cambio de agujas a la misma acción que alterna cada aguja. Desactivar en teléfonos el arrastre de la pala y los toques sobre las agujas.
5. Liberar únicamente la entrada del puntero que se suelta, se cancela o pierde la captura. Limpiar las entradas activas al perder el foco, ocultar la pestaña, girar a horizontal, pausar, terminar, salir o iniciar una revancha.

## Criterios de aceptación

- [ ] En Chrome para Android y Safari para iPhone, los cinco juegos muestran su panel debajo del tablero en vertical. En un ancho de 320 píxeles CSS, los botones caben sin solapamientos ni desplazamiento horizontal.
- [ ] Al girar el teléfono, el panel desaparece y vuelve al regresar a vertical. La partida no se reinicia y ninguna acción queda pulsada. Los paneles tampoco aparecen en tablets ni en PC, incluido un portátil táctil.
- [ ] Cada botón cumple el comportamiento indicado en la tabla de decisiones. Asteroids permite girar, acelerar y disparar a la vez. Soltar el disparo mientras se mantiene el giro detiene el disparo y conserva el giro.
- [ ] En teléfono, arrastrar sobre Rebote o tocar una aguja directamente no mueve la pala ni cambia la aguja. Los botones del panel sí ejecutan esas acciones.
- [ ] Pausar mientras se mantiene una pulsación y luego continuar no reactiva esa entrada. Cambiar de pestaña, terminar la partida, salir y jugar de nuevo tampoco deja entradas activas.
- [ ] En PC se puede jugar con los controles existentes. El fin de partida, el guardado y el acceso desde la ficha y la URL directa funcionan.
- [ ] `npm run lint` y `npm run build` terminan correctamente.

## Decisiones

- El panel se limita a teléfonos táctiles en vertical y cubre los cinco juegos con motor.
- Los dos grupos de Asteroids permiten girar con un pulgar y usar propulsión y disparo con el otro.
- El panel es la única superficie de entrada táctil para Rebote y Cambio de agujas en teléfonos.

| Juego | Panel | Comportamiento |
| --- | --- | --- |
| Asteroids | Giro a izquierda y derecha en un grupo. Acelerar y disparar en el otro. | Acciones sostenidas y simultáneas. |
| Snake | Cruceta de cuatro direcciones. | Un giro por toque, sujeto a las reglas del juego. La primera dirección válida inicia la partida. |
| Fundición | Izquierda, derecha, bajar, girar y caída rápida. | Mover y bajar repiten al mantener. Girar y caída rápida se ejecutan una vez por pulsación. |
| Rebote | Izquierda y derecha. | La pala se mueve mientras se mantiene pulsada una dirección. |
| Cambio de agujas | Botones 1, 2 y 3. | Cada toque alterna una vez la aguja correspondiente. |
