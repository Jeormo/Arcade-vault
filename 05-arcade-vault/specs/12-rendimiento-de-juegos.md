# SPEC 12 — Rendimiento de los juegos de Arcade Vault

> **Status:** Aprobado  
> **Date:** 2026-12-16  
> **Objective:** Medir y corregir los problemas de carga, fluidez y respuesta de los controles en los seis juegos con motor, empezando por Faro a Faro.

## Alcance

- Probar Faro a Faro, Asteroids, Rebote, Snake, Fundición y Cambio de agujas en Edge sobre Windows, con todas las skins disponibles.
- Corregir los problemas de rendimiento reproducibles y publicar las mediciones y los hallazgos en [el informe de rendimiento](../reports/rendimiento-juegos.md).
- Mostrar la partida en cuanto el primer tablero esté listo. Conservar el indicador durante la carga real.
- Preservar las reglas, la dificultad, los controles y las puntuaciones. Los cambios de datos y la telemetría quedan fuera del alcance.

## Modelo de datos

El reproductor mantiene el estado de arranque de la partida en memoria. Los motores señalan que el primer tablero está listo o que ha fallado la inicialización del canvas. No se necesita persistir este estado.

## Plan de implementación

1. Medir la carga con caché fría y caliente, la cadencia de dibujo, la respuesta visible a los controles y el dibujo en pausa desde una compilación de producción con un catálogo de pruebas. Repetir tres veces por escenario en el mismo entorno. En Snake, medir los pasos según el ritmo de su motor.
2. Sustituir las esperas programadas del reproductor por el indicador ligado al arranque. Comprobar la entrada, la revancha y el estado de error.
3. Detener el bucle de Faro a Faro durante la pausa. Redibujar cuando cambie la skin o la preferencia de movimiento. Reutilizar las capas estáticas cuyo coste se confirme al medir.
4. Corregir los hallazgos reproducibles en los demás juegos. Repetir las mediciones y registrar los resultados y los límites de verificación.

## Criterios de aceptación

- [ ] Los seis juegos muestran el tablero en cuanto está listo al entrar y al jugar de nuevo.
- [ ] El informe recoge todas las muestras antes y después de cada escenario. Cada corrección mejora el síntoma reproducido de forma repetible.
- [ ] Faro a Faro conserva la partida al pausar y reanudar. Cambiar de skin en pausa actualiza el tablero.
- [ ] Los controles, el HUD, el fin de partida, el guardado como invitado y la revancha funcionan en los seis juegos. Los cambios compartidos que afecten a entradas o puntuaciones se comprueban también con los controles táctiles aplicables y una cuenta de pruebas donde el ranking esté activo.
- [ ] Las skins preservan las señales jugables. Cualquier simplificación de efectos secundarios se documenta con la medición que la motivó y una comparación visual.
- [ ] `npm run lint` y `npm run build` terminan correctamente.

## Decisiones

- Edge en Windows es el entorno de referencia. Las comparativas repetidas en el mismo equipo permiten evaluar mejoras sin imponer un objetivo global de FPS.
- La optimización interna tiene prioridad sobre los cambios visibles. Los efectos secundarios pueden simplificarse si las mediciones justifican hacerlo.
