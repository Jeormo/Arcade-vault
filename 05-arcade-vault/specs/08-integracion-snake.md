# SPEC 08 — Snake en Arcade Vault

> **Status:** Aprobado  
> **Depends on:** SPEC 04, SPEC 05  
> **Date:** 2026-12-03  
> **Objective:** Integrar un Snake original con dificultad progresiva, controles de teclado y táctiles, y ranking global.

## Alcance

- Una partida individual en un tablero de 20 × 20. La serpiente empieza cerca del centro con tres segmentos y espera la primera dirección válida. Chocar con una pared o con el cuerpo termina la partida. La cola puede dejar libre su celda en el mismo paso.
- Cada fruta aparece en una celda libre y vale 10 puntos y un segmento. Su aspecto se elige del atlas autorizado. Llenar el tablero completa la partida.
- El nivel inicial es 1 y cada paso tarda 160 ms. Cada cinco frutas sube el nivel y el intervalo disminuye 15 ms hasta un mínimo de 70 ms.
- La entrega incluye un único modo con una sola vida, sin niveles seleccionables ni importación de marcas locales al ranking global.

## Modelo de datos

El motor conserva en memoria el cuerpo, la dirección, el giro pendiente, la fruta y el estado de la partida. El HUD recibe puntuación, longitud y nivel. El ID existente `snake` identifica la ficha, la ruta de juego y las marcas locales y públicas.

## Plan de implementación

1. Implementar las reglas en `lib/games/snake.ts` y montar un canvas cuadrado en el reproductor CRT. Servir el atlas desde `public/games/snake/` y dibujar una fruta de respaldo si la imagen no está disponible.
2. Conectar flechas, cruceta táctil, HUD y pausa compartida. Limpiar la entrada pendiente al pausar o perder el foco. Cancelar temporizadores y listeners al desmontar. Reiniciar con un estado nuevo y descartar la partida si se sale antes del final.
3. Habilitar el ID en la lista de motores y actualizar por migración la ficha existente de Supabase. Guardar automáticamente la marca del invitado en el dispositivo y publicar la mejor marca de cada cuenta mediante el flujo compartido, con reintento en el modal.

## Criterios de aceptación

- [ ] La ficha y el acceso directo abren el juego real. El tablero guarda su proporción y la cruceta cabe en móvil.
- [ ] Las flechas y la cruceta permiten girar una vez por paso sin invertir la dirección. Pausar congela la partida y continuar reinicia el intervalo.
- [ ] Comer suma 10 puntos y un segmento. Cinco frutas suben un nivel. Se respetan el ritmo mínimo, las colisiones y el fin al llenar el tablero.
- [ ] Cada partida completada emite un resultado, incluido cero. Salir antes de terminar descarta la partida y reiniciar restablece las estadísticas.
- [ ] El invitado conserva su marca al recargar. Con sesión, una marca superior reemplaza la anterior y una igual o inferior conserva la marca y su fecha. El error de publicación permite reintentar el mismo resultado.
- [ ] Las consultas públicas presentan las marcas de Snake separadas por juego. Asteroids, Rebote y los cartuchos simulados conservan su flujo.
- [ ] `npm run lint` y `npm run build` terminan correctamente.

## Decisiones

- Clásico progresivo con paredes y cruceta táctil, confirmado en la planificación.
- Atlas local de frutas autorizado por el usuario y aspecto propio para el tablero y la serpiente. El atlas de referencia atribuye las frutas a Google Snake.
