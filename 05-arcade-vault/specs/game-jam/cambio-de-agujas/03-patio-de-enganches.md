# Patio de enganches

> **Status:** Borrador  
> **Depends on:** SPEC 04, SPEC 05  
> **Date:** 2026-12-10  
> **Objective:** Reordenar vagones trasladándolos entre tres apartaderos con una locomotora.

## Alcance

Tres vías sin salida conectan con una vía de maniobra. Desde la cabecera de cada vía solo se puede recoger el vagón más próximo o depositar delante de los demás el vagón remolcado. La locomotora arrastra uno cada vez. El diagrama del pedido muestra el orden exacto exigido en las tres vías, desde la cabecera hasta el tope.

- Se juegan seis patios fijos, todos con una solución dentro del presupuesto. Los dos primeros usan tres vagones y doce acciones, los dos siguientes cuatro y dieciséis, y los últimos cinco y veinte. Cada vagón lleva un símbolo único. La locomotora empieza vacía.
- Las teclas 1, 2 y 3 o un toque en una vía eligen el apartadero y realizan la maniobra. Con el enganche vacío se recoge el primer vagón. Con un vagón enganchado se deposita. Cada maniobra válida consume una acción. Elegir una vía vacía con el enganche libre conserva el contador.
- Cumplir el pedido con la locomotora vacía suma 200 puntos más 10 por acción sobrante. Agotar las acciones con el pedido incompleto suma cero. Primero se comprueba el pedido para reconocer una solución en la última acción. Se avanza al siguiente patio y la partida termina al resolver o agotar el sexto.

## Modelo de datos

Conservar el pedido, tres listas ordenadas de vagones, el vagón enganchado, el presupuesto y la puntuación acumulada. El HUD muestra patio sobre seis, acciones restantes y puntos. El ID `patio-de-enganches` enlaza la ficha del catálogo, el motor y las marcas locales y públicas.

## Plan de implementación

1. Crear los seis patios y comprobar una secuencia de solución para cada uno. Dibujar cabeceras, símbolos y enganche en el canvas. Asignar una sola acción por pulsación física o toque.
2. Registrar el ID en `GameId` y `hasPlayableEngine`. Insertar «PATIO DE ENGANCHES» en `public.games` mediante una migración que incluya las reglas, los controles y el ranking habilitado. Montar el canvas desde `/juegos/patio-de-enganches/jugar` y enlazarlo desde su ficha.
3. Conectar las estadísticas y el fin de partida al marco común. P, Escape y el botón de pausa congelan el motor y bloquean las entradas de juego. Reiniciar crea una partida nueva. Al salir, liberar listeners y animaciones y descartar las partidas incompletas.
4. Entregar una vez el resultado al modal común. Como invitado, guardarlo en `av_scores` bajo el ID del cartucho. Con sesión, reutilizar `publishGameScore` y la RPC `publish_game_score`. Ante un error, reintentar desde el modal con la misma puntuación.

## Criterios de aceptación

- [ ] Recoger y depositar respeta el orden de los demás vagones. Una selección sin vagón disponible y con enganche vacío conserva tablero y presupuesto.
- [ ] Resolver con cuatro acciones restantes suma 240 puntos y resolver en la última suma 200. Agotar las acciones con un pedido incorrecto conserva la puntuación previa.
- [ ] Tras el sexto patio se emite un solo resultado. En la revancha se recuperan el reparto inicial y las doce acciones.
- [ ] Abrir la ficha y la URL directa. Completar una partida con teclado y otra con tacto. Pausar, intentar una maniobra, continuar y verificar que el estado se conservó. Salir a mitad de partida y verificar que no se registró ninguna marca.
- [ ] Recargar tras terminar como invitado y comprobar la marca local. Con cuenta, verificar el resultado en la ficha y el Salón de la Fama. Reintentar tras un fallo temporal y comprobar que una marca igual o inferior conserva la mejor marca y su fecha.
- [ ] Ejecutar `npm run lint` y `npm run build`. Probar un cartucho anterior y la ficha de un juego simulado.

## Decisiones

Se proponen vagones identificados por símbolos y tres vías de capacidad suficiente para los cinco vagones. La dificultad depende del orden de los traslados y del presupuesto.
