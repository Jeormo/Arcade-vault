# Cambio de agujas

> **Status:** Borrador  
> **Depends on:** SPEC 04, SPEC 05  
> **Date:** 2026-12-10  
> **Objective:** Dirigir veinte trenes en tiempo real hacia el andén que lleva su símbolo.

## Alcance

Una vía de entrada se divide en dos en la aguja 1. Las agujas 2 y 3 dividen cada ramal en otros dos, hasta cuatro andenes. La locomotora muestra el símbolo de su destino antes del primer desvío. El trazado resalta el ramal activo en cada bifurcación.

- Pulsar 1, 2 o 3, o tocar directamente la aguja correspondiente, alterna sus dos salidas. Mantener una tecla cuenta como una sola pulsación. Cada tren toma el ramal activo cuando cruza la aguja y sigue por ese ramal aunque la palanca cambie después.
- Las partidas empiezan con las mismas tres posiciones, cero puntos y cero llegadas. Los veinte destinos y el horario son fijos. En los cuatro grupos de cinco trenes, el intervalo de salida baja de 5 a 4, 3 y 2 segundos. Varios trenes pueden estar en circulación a la vez.
- La primera llegada correcta de una racha suma 100 puntos. Cada acierto consecutivo a partir del segundo suma 125. Un error suma cero y rompe la racha. La vigésima llegada cierra el turno, incluso si hubo fallos.

## Modelo de datos

El motor mantiene el reloj de juego, el horario, la próxima salida, las tres agujas y la lista de trenes en marcha con destino, tramo y avance. La llegada de cada tren actualiza el HUD de puntos, llegados sobre 20 y racha. El ID `cambio-de-agujas` enlaza la ficha del catálogo, el motor y las marcas locales y públicas.

## Plan de implementación

1. Construir un motor de cruces y llegadas que procese los eventos en orden temporal. Dibujar en Canvas los cuatro símbolos, los números de aguja y las vías activas. Escalar las zonas táctiles con el tablero.
2. Registrar el ID en `GameId` y `hasPlayableEngine`. Insertar «CAMBIO DE AGUJAS» en `public.games` mediante una migración que incluya las reglas, los controles y el ranking habilitado. Montar el canvas desde `/juegos/cambio-de-agujas/jugar` y enlazarlo desde su ficha.
3. Conectar las estadísticas y el fin de partida al marco común. P, Escape y el botón de pausa congelan el motor y bloquean las entradas de juego. Reiniciar crea una partida nueva. Al salir, liberar listeners y animaciones y descartar las partidas incompletas.
4. Entregar una vez el resultado al modal común. Como invitado, guardarlo en `av_scores` bajo el ID del cartucho. Con sesión, reutilizar `publishGameScore` y la RPC `publish_game_score`. Ante un error, reintentar desde el modal con la misma puntuación.

## Criterios de aceptación

- [ ] Accionar cualquiera de las tres agujas antes y después del paso de una locomotora produce la salida prevista. Las cuatro estaciones se identifican también por su forma.
- [ ] La secuencia acierto, acierto, acierto, error, acierto suma 450 puntos. Veinte aciertos suman 2475. Se abre exactamente un resultado tras la última llegada, incluso con cero puntos.
- [ ] La revancha repite el horario, la disposición inicial y la secuencia de los veinte destinos.
- [ ] Abrir la ficha y la URL directa. Completar una partida con teclado y otra con tacto. Pausar, intentar una maniobra, continuar y verificar que el estado se conservó. Salir a mitad de partida y verificar que no se registró ninguna marca.
- [ ] Recargar tras terminar como invitado y comprobar la marca local. Con cuenta, verificar el resultado en la ficha y el Salón de la Fama. Reintentar tras un fallo temporal y comprobar que una marca igual o inferior conserva la mejor marca y su fecha.
- [ ] Ejecutar `npm run lint` y `npm run build`. Probar un cartucho anterior y la ficha de un juego simulado.

## Decisiones

Se propone una estación en árbol para que cada tren requiera dos decisiones visibles y cada aguja pueda volver a utilizarse en cuanto la locomotora la deja atrás.
