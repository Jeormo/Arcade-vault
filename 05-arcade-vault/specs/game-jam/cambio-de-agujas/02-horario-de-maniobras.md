# Horario de maniobras

> **Status:** Borrador  
> **Depends on:** SPEC 04, SPEC 05  
> **Date:** 2026-12-10  
> **Objective:** Programar una secuencia de cambios y observar cómo se ejecuta con un convoy.

## Alcance

El panel muestra el destino de cada tren, el orden de paso por cada aguja y una fila editable por instante. Todas las agujas comienzan en la primera salida. En cada fila cabe una orden de alternar una de tres agujas o dejar su posición. Al despachar, se ejecuta primero la orden de la fila y después los cruces previstos para ese instante.

- Hay seis horarios fijos. Los dos primeros tienen dos trenes y cuatro instantes, los dos siguientes tres trenes y seis instantes, y los dos últimos cuatro trenes y ocho instantes. Cada nivel tiene una solución que entrega todos los trenes.
- Las flechas seleccionan la fila, 1, 2 y 3 asignan la aguja, 0 deja la fila vacía e Intro despacha. En móvil se toca una fila, una orden y «Despachar». Durante la reproducción se puede pausar para inspeccionar el recorrido.
- Cada tren correcto suma 100 puntos y un horario resuelto por completo añade 50. El resultado del horario se aplica una sola vez al último tren. Se pasa al horario siguiente incluso con errores. El sexto cierra la partida.

## Modelo de datos

Conservar los seis horarios, las posiciones iniciales, la lista editable de órdenes, la fase de edición o ejecución, los trenes y el índice del instante activo. El HUD muestra horario sobre seis, entregas correctas del horario y puntos acumulados. El ID `horario-de-maniobras` enlaza la ficha del catálogo, el motor y las marcas locales y públicas.

## Plan de implementación

1. Crear y verificar una solución para cada horario. Separar la edición de órdenes y la simulación por instantes. Mostrar en el canvas el panel de vías y en el reproductor la fila seleccionada, las órdenes y el botón de despacho.
2. Registrar el ID en `GameId` y `hasPlayableEngine`. Insertar «HORARIO DE MANIOBRAS» en `public.games` mediante una migración que incluya las reglas, los controles y el ranking habilitado. Montar el canvas desde `/juegos/horario-de-maniobras/jugar` y enlazarlo desde su ficha.
3. Conectar las estadísticas y el fin de partida al marco común. P, Escape y el botón de pausa congelan el motor y bloquean las entradas de juego. Reiniciar crea una partida nueva. Al salir, liberar listeners y animaciones y descartar las partidas incompletas.
4. Entregar una vez el resultado al modal común. Como invitado, guardarlo en `av_scores` bajo el ID del cartucho. Con sesión, reutilizar `publishGameScore` y la RPC `publish_game_score`. Ante un error, reintentar desde el modal con la misma puntuación.

## Criterios de aceptación

- [ ] Una fila admite una sola orden y conserva la última edición. Durante la ejecución, los trenes obedecen el programa despachado.
- [ ] Dos trenes correctos en el primer horario suman 250 puntos. Uno correcto suma 100. Una partida perfecta suma 2100.
- [ ] Se recorre la secuencia de seis horarios una vez y la revancha devuelve a la edición del primero.
- [ ] Abrir la ficha y la URL directa. Completar una partida con teclado y otra con tacto. Pausar, intentar una maniobra, continuar y verificar que el estado se conservó. Salir a mitad de partida y verificar que no se registró ninguna marca.
- [ ] Recargar tras terminar como invitado y comprobar la marca local. Con cuenta, verificar el resultado en la ficha y el Salón de la Fama. Reintentar tras un fallo temporal y comprobar que una marca igual o inferior conserva la mejor marca y su fecha.
- [ ] Ejecutar `npm run lint` y `npm run build`. Probar un cartucho anterior y la ficha de un juego simulado.

## Decisiones

Se propone hacer visible el horario completo para que el reto consista en anticipar cruces y corregir el programa antes del despacho.
