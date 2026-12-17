# SPEC 11 — Gamepad MK-II para Asteroids

> **Status:** Borrador
> **Depends on:** SPEC 10
> **Date:** 2026-12-12
> **Objective:** Usar el Gamepad MK-II como panel táctil predeterminado de Asteroids en teléfonos en vertical, con cualquier skin del tablero.

## Alcance

- Usar [Gamepad MK-II](../references/gamepad-assets/gamepad.html) como referencia visual para la carcasa, la cruceta y los botones luminosos del panel bajo la pantalla CRT en `/juegos/asteroids/jugar`.
- Mostrar las flechas izquierda y derecha para girar, B en cian para acelerar y A en magenta para disparar. La leyenda visible indica «← → Girar · B Acelerar · A Disparar».
- Limitar el cambio a Asteroids. La asignación A/B de Fundición queda fuera de esta spec.

## Modelo de datos

El panel reutiliza las acciones y la captura de punteros de la SPEC 10. El estado visual de cada botón se deriva de las pulsaciones activas. La integración prescinde de nuevas APIs, persistencia y migraciones.

## Plan de implementación

1. Adaptar el panel de Asteroids al MK-II con una hoja de estilos y clases exclusivas del mando. Colocar las flechas y el centro decorativo a la izquierda, y B y A a la derecha. Conservar los botones HTML, las etiquetas accesibles y las áreas táctiles de al menos 44 × 44 píxeles CSS.
2. Conectar los cuatro botones a las entradas actuales de Asteroids. Mostrar el realce mientras cada acción táctil esté activa y actualizar la ayuda móvil con la leyenda acordada.

## Criterios de aceptación

- [ ] En un teléfono en vertical, Asteroids muestra el MK-II por defecto con Clásico, Neón y Retro. A 320 píxeles CSS, el tablero, los cuatro botones y la leyenda se ven sin desplazamiento horizontal ni solapamientos.
- [ ] Se puede girar, acelerar con B y disparar con A a la vez. Soltar A detiene el disparo y conserva las demás pulsaciones.
- [ ] Pausar o girar a horizontal libera las entradas. Al volver a vertical reaparece el mando y continúa la misma partida.
- [ ] El teclado de Asteroids funciona en escritorio y los otros cuatro juegos conservan sus paneles actuales.
- [ ] `npm run lint` y `npm run build` pasan. Una captura a 320 píxeles CSS permite revisar el resultado.

## Decisiones

- El MK-II se activa por defecto en Asteroids. El selector de skin sigue controlando el aspecto del tablero.
- Las letras A y B reproducen la referencia visual. La leyenda y las etiquetas accesibles explican qué hace cada botón.
