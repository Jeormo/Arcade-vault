# SPEC 09 — Integración de Cambio de agujas

> **Status:** Aprobado  
> **Depends on:** SPEC 04, SPEC 05  
> **Date:** 2026-12-10  
> **Objective:** Dirigir veinte trenes hacia cuatro andenes y competir por la mejor puntuación.

## Alcance
Una estación con tres agujas en árbol. Las teclas 1–3 y el toque directo alternan las salidas. Cada tren recuerda la salida al cruzar una aguja. Cuatro grupos de cinco trenes comparten un horario fijo con intervalos de 5, 4, 3 y 2 segundos. El turno acaba en la vigésima llegada.

## Modelo de datos
El motor guarda reloj, posiciones de agujas, destinos, decisiones de cada locomotora y estadísticas de llegadas, racha y puntos. El catálogo, la ruta y las marcas comparten el ID `cambio-de-agujas`.

## Plan de implementación
1. Crear el motor y dibujar la estación y las locomotoras en canvas.
2. Integrar entradas, HUD, pausa, revancha y fin de partida en el reproductor.
3. Añadir la migración del cartucho 07, activar su ranking y actualizar el inventario.

## Criterios de aceptación
- Tres aciertos, un fallo y otro acierto suman 450. Un turno perfecto suma 2475.
- La pausa congela el horario. La revancha restaura las agujas y repite los destinos.
- Salir descarta la partida. Terminar guarda incluso cero como invitado o publica con sesión y permite reintentar.
- Teclado y tacto alcanzan los cuatro andenes desde la ficha y la URL directa.
- Lint y build terminan correctamente.

## Decisiones
El primer acierto vale 100 y cada acierto consecutivo posterior vale 125. Los errores rompen la racha. La categoría es Puzle.
