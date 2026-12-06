# SPEC 06 — Rebote en Arcade Vault

> **Status:** Aprobado  
> **Depends on:** SPEC 04, SPEC 05  
> **Date:** 2026-12-03  
> **Objective:** Integrar un juego original de romper bloques con oleadas infinitas y ranking por juego.

## Alcance

- Usar la ficha existente, las rutas de `arkanoid` y el reproductor común.
- Empezar con tres vidas, nivel 1 y cero puntos. Sumar 10 puntos por bloque y pasar a la siguiente oleada al despejar el tablero. Alternar tres patrones originales y aumentar la velocidad un 10 % por oleada hasta el doble de la inicial.
- Lanzar automáticamente después de un segundo al empezar, avanzar o perder una vida. Permitir mover la pala con flechas, ratón o arrastre y usar la pausa común.
- Dibujar el juego en un canvas 800 × 600 con recursos originales. La primera versión es silenciosa y todas las partidas completadas cuentan para el guardado.

## Modelo de datos

- El motor mantiene la pala, la pelota, los bloques y el HUD `{ score, lives, level }` en memoria.
- El catálogo conserva el ID `arkanoid` y su orden. Los invitados guardan en `av_scores.arkanoid`. Las cuentas reutilizan `publish_game_score`.

## Plan de implementación

1. Crear el motor en `lib/games/rebote.ts` con pasos acotados de simulación y un único resultado por partida.
2. Conectar el canvas y el motor al reproductor. Liberar entradas y animación al pausar o desmontar. Reiniciar con estado nuevo y descartar las salidas anticipadas.
3. Habilitar el motor en el contrato compartido y actualizar la ficha y el ranking mediante una migración nueva.

## Criterios de aceptación

- [ ] La ficha y la ruta directa abren el juego y permiten jugar con teclado, ratón y tacto.
- [ ] La puntuación, las vidas y el nivel reflejan la partida. El último fallo abre un único modal, incluso con cero puntos.
- [ ] Pausar congela la partida. Reiniciar restablece el estado y salir no registra una partida incompleta.
- [ ] El invitado conserva su marca al recargar. Una cuenta publica y puede reintentar. Las marcas iguales o inferiores conservan la mejor marca y su fecha.
- [ ] Asteroids, Fundición y las fichas simuladas conservan sus flujos y pasan las comprobaciones de lint y build.

## Decisiones

- Integración nativa mediante Canvas y el reproductor común para compartir HUD, pausa y publicación.
- Oleadas infinitas y arrastre táctil. Cada partida empieza en el primer tablero.
- El ranking conserva la validación básica de SPEC 05 y admite la puntuación calculada por el navegador.
