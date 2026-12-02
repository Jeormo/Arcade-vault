# SPEC 04 — Integración de Asteroids en Arcade Vault

> **Status:** Implementado  
> **Depends on:** SPEC 01  
> **Date:** 2026-12-02  
> **Objective:** Integrar el juego de Asteroids de `refereces/Games/02-asteroids` en el reproductor de Arcade Vault con teclado, controles táctiles y guardado local automático de la puntuación.

## Alcance

**Dentro**

- Habilitar el juego desde la ficha existente y en `/juegos/asteroids/jugar`, dentro del marco CRT del reproductor.
- Conservar la física, la estética vectorial, la fragmentación, las oleadas, las tres vidas y la invencibilidad temporal de la referencia. Escalar el canvas manteniendo su proporción 4:3 y su espacio lógico de 800 × 600.
- Usar ← y → para girar, ↑ para propulsar y Espacio para disparar. Ofrecer botones táctiles para las cuatro acciones, con pulsaciones simultáneas para combinar giro, propulsión y disparo.
- Mostrar la puntuación, las vidas y el nivel reales en el HUD del reproductor. Pausar y reanudar con el botón, P o Escape.
- Guardar automáticamente la puntuación al perder la última vida. Reutilizar el modal de fin de partida para mostrar el resultado y ofrecer «JUGAR DE NUEVO» y «VOLVER AL VAULT».
- Actualizar la ficha y el texto de controles del catálogo para que coincidan con el juego.

**Fuera de alcance**

- Hiperespacio, ranking compartido, sincronización de puntuaciones con Supabase y adaptación de otros juegos.

## Modelo de datos

| Dato              | Ubicación                               | Regla                                                                                                                                                      |
| ----------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado de partida | `lib/games/asteroids.ts`                | Estado en memoria por partida. Comienza con `score: 0`, `lives: 3` y `level: 1`. El motor administra nave, disparos, asteroides, partículas y reaparición. |
| Estado del HUD    | `components/player-frame.tsx`           | Recibe `score`, `lives` y `level` del motor cuando cambian.                                                                                                |
| Puntuación final  | `av_scores.asteroids` en `localStorage` | Reutiliza `saveScore("asteroids", score)` y el tipo `ScoreEntry` existente. Guarda nombre, puntuación y fecha con la sesión local disponible en main.   |

## Plan de implementación

1. Portar a `lib/games/asteroids.ts` las entidades, el renderizado y las reglas de `game.js`. Recibir el canvas y las acciones desde el componente que monta el motor. Exponer las actualizaciones del HUD, la pausa y un evento de fin de partida que se emita una vez por ejecución.
2. Crear `components/asteroids-canvas.tsx` y montarlo desde `components/player-frame.tsx` para la entrada `asteroids`. Conectar el teclado, el HUD y la pausa. Liberar la animación y los listeners al salir o reiniciar. Mantener la pantalla de carga y mostrar el resultado real mediante el modal existente.
3. Añadir al componente del canvas los cuatro controles táctiles. Capturar cada puntero por separado y cancelar las acciones al soltar, cancelar la pulsación, perder el foco o pausar. Mantener el canvas adaptable dentro del marco CRT.
4. Guardar la puntuación desde el evento de fin de partida y adaptar `components/game-over-modal.tsx` para admitir guardado automático. En Asteroids, enfocar «JUGAR DE NUEVO» al abrir el modal y mostrar que la marca se registró en este dispositivo. Conservar el guardado manual en el flujo simulado de los demás juegos.
5. Actualizar la descripción y los controles de Asteroids en `lib/games.ts`. Describir el giro, la propulsión y el disparo por teclado o botones táctiles.

## Criterios de aceptación

- [ ] «JUGAR» desde la ficha y el acceso directo a `/juegos/asteroids/jugar` abren una partida real después de la carga. El botón «SIMULAR FIN DE PARTIDA» no aparece en Asteroids.
- [ ] Las flechas y Espacio permiten girar, propulsar y disparar sin desplazar la página durante el juego. En una pantalla táctil se puede mantener la propulsión mientras se gira o dispara. Soltar o cancelar un toque libera su acción.
- [ ] El canvas conserva la proporción 4:3 y los controles quedan dentro del ancho de la pantalla en móvil.
- [ ] Destruir un asteroide grande, mediano o pequeño suma 20, 50 o 100 puntos respectivamente. Los grandes y medianos se fragmentan y limpiar la oleada incrementa el nivel. El HUD refleja esos cambios y la pérdida de vidas.
- [ ] Al pausar desde el botón, P o Escape se congela la simulación. Al continuar no se aplican pulsaciones que se soltaron durante la pausa.
- [ ] Perder la última vida abre el modal con la puntuación real y añade exactamente una entrada local, incluso si el resultado es cero. La marca sigue visible tras recargar en el navegador, tanto como invitado como con un alias, cuando el almacenamiento está disponible.
- [ ] «JUGAR DE NUEVO» inicia una partida con 0 puntos, 3 vidas y nivel 1. Salir durante una partida vuelve a la biblioteca sin registrar esa partida incompleta. Volver a entrar no duplica la animación ni las acciones del teclado.
- [ ] La ficha y el reproductor describen las acciones disponibles. Otro juego sin motor sigue mostrando su simulación y permite guardar manualmente.
- [ ] `npm run lint` y `npm run build` terminan correctamente.

## Decisiones

- Integración nativa en TypeScript para conectar el motor con la pausa, el HUD y el modal de Arcade Vault. Se descartó incrustar el HTML original en un iframe.
- Teclado y controles táctiles para jugar con ambos tipos de entrada.
- Guardado local automático al finalizar para registrar la marca sin un paso adicional. Se reutilizan el formato y la clave actuales.
- La ficha describe las acciones de la referencia. El hiperespacio queda fuera de esta integración.

## Riesgos

| Riesgo                                                                        | Mitigación                                                                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Una pulsación queda activa al pausar, cambiar de pestaña o perder un puntero. | Limpiar las acciones al cancelar la entrada y en las transiciones de pausa o pérdida de foco.                |
| Una nueva partida conserva listeners o cuadros de animación anteriores.       | Limpiar los recursos del componente al desmontarlo y verificar varios ciclos de salida y reinicio.           |
| El navegador bloquea `localStorage`.                                          | Reutilizar el respaldo en memoria de `lib/session.ts` y comprobar que el juego pueda terminar y reiniciarse. |

## Fuera de esta especificación

- Hiperespacio, ranking compartido, sincronización con Supabase y adaptación de otros juegos.
