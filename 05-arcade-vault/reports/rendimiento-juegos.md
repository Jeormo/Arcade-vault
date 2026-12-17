# Rendimiento de los juegos en Edge para Windows

Se compararon dos compilaciones de producción con un catálogo local de pruebas y un perfil aislado de invitado. Edge 159.0.4402.55 se ejecutó en modo headless con GPU desactivada y una ventana de 1120 × 900 píxeles CSS. Los tiempos dependen del equipo y del modo de prueba.

## Arranque de los seis juegos

Abrir `/juegos/<id>/jugar` directamente tres veces por condición. Desactivar la caché HTTP del navegador para las muestras frías y habilitarla para las calientes. Medir desde el comienzo de la navegación hasta la primera operación de dibujo del tablero. El catálogo simulado elimina la latencia de Supabase de la comparación.

| Juego | Fría antes (ms) | Fría después (ms) | Caliente antes (ms) | Caliente después (ms) |
| --- | --- | --- | --- | --- |
| Faro a Faro | 1783 / 1526 / 1847 | 647 / 303 / 867 | 1506 / 1473 / 1788 | 499 / 542 / 497 |
| Asteroids | 2409 / 2371 / 2144 | 383 / 416 / 560 | 2105 / 2084 / 2073 | 522 / 97 / 82 |
| Snake | 1483 / 1500 / 1182 | 382 / 103 / 77 | 1193 / 1174 / 1165 | 1467 / 420 / 390 |
| Rebote | 1232 / 1174 / 1223 | 3214 / 427 / 551 | 1175 / 1174 / 1158 | 892 / 575 / 454 |
| Fundición | 1512 / 1498 / 1207 | 287 / 304 / 384 | 1160 / 1176 / 1186 | 449 / 432 / 181 |
| Cambio de agujas | 1296 / 1512 / 1517 | 483 / 626 / 115 | 1205 / 1198 / 1484 | 64 / 64 / 48 |

La mediana mejoró en las dos condiciones en los seis juegos tras eliminar las esperas programadas de 1100 ms y 2000 ms. La muestra fría de Rebote de 3214 ms y la caliente de Snake de 1467 ms excedieron sus respectivas referencias.

## Dibujo, pausa y hallazgos por juego

Abrir una partida, escoger la skin y contar los dibujos durante 850 ms. En Snake, iniciar el movimiento con la flecha derecha y contar los pasos dibujados. Pulsar «Pausa», esperar 100 ms y contar el dibujo durante los 550 ms siguientes. Leer las tres muestras en el orden de ejecución.

| Juego y skin | Dibujos activos antes → después | Dibujos en pausa antes → después |
| --- | --- | --- |
| Faro a Faro · Clásico | 41/43/42 → 40/21/12 | 26/25/27 → 0/0/0 |
| Faro a Faro · Neón | 41/41/42 → 19/9/9 | 28/27/28 → 0/0/0 |
| Faro a Faro · Retro | 41/41/42 → 6/4/2 | 27/27/27 → 0/0/0 |
| Asteroids · Clásico | 41/40/43 → 1/41/45 | 0/0/0 → 0/0/0 |
| Asteroids · Neón | 41/40/41 → 41/43/43 | 0/0/0 → 0/0/0 |
| Asteroids · Retro | 41/42/41 → 37/43/41 | 0/0/0 → 0/0/0 |
| Snake · Clásico | 5/5/5 → 5/4/5 | 0/0/0 → 0/0/0 |
| Snake · Neón | 5/5/5 → 5/5/5 | 0/0/0 → 0/0/0 |
| Snake · Retro | 5/5/5 → 5/5/5 | 0/0/0 → 0/0/0 |
| Rebote | 40/39/41 → 41/43/43 | 0/0/0 → 0/0/0 |
| Fundición | 41/40/52 → 41/42/43 | 0/0/0 → 0/0/0 |
| Cambio de agujas | 43/47/44 → 40/40/40 | 0/0/0 → 0/0/0 |

- **Faro a Faro.** Se corrigió el dibujo continuo en pausa. La tanda de partida activa registró caídas también en Asteroids Clásico. Se repitió la medición de Faro alternando ambas compilaciones.
- **Asteroids.** La espera fija de dos segundos explicaba buena parte de la demora de arranque. La caída de cadencia de Clásico apareció en una sola muestra.
- **Snake.** El motor dibujó cuatro o cinco pasos por ventana. La espera común de arranque fue el único fallo reproducido.
- **Rebote.** La espera común fue el único fallo reproducido. El arranque frío de 3214 ms fue una muestra aislada.
- **Fundición.** Se reprodujo la espera común. Las muestras de partida activa y pausa no mostraron una regresión repetible.
- **Cambio de agujas.** Se reprodujo la espera común. La estación se dibuja inmediatamente al inicializarse. Las muestras de partida activa y pausa no mostraron una regresión repetible.

## Comparación controlada de Faro a Faro

Se alternaron las dos versiones y el orden de ejecución por pareja. En cada skin se fijó el tiempo de simulación al inicio de la partida para comparar exactamente el mismo tablero. Justo después de cambiar de skin se esperaron 200 ms y se midieron 850 ms de dibujo. El p95 es el intervalo que el 95 % de los fotogramas igualó o mejoró.

| Skin | Rectángulos por fotograma antes → después | Medianas de trabajo en el callback antes → después (ms) | p95 entre fotogramas antes → después (ms) |
| --- | --- | --- | --- |
| Clásico | 1901 → 1343 | 0,6/0,7/1,1 → 0,7/0,9/0,8 | 16,8/16,8/16,8 → 16,8/16,8/16,7 |
| Neón | 2029 → 1375 | 1,0/1,0/0,9 → 1,0/0,9/0,7 | 16,7/16,7/16,7 → 16,7/16,8/16,8 |
| Retro | 2718 → 1360 | 1,2/1,3/1,3 → 1,0/1,0/0,8 | 16,7/16,7/16,8 → 16,7/16,8/16,8 |

La capa estática se copia una vez por fotograma. El lienzo coincidió píxel a píxel en las nueve parejas. La prueba redujo el trabajo de dibujo y sirvió para comprobar que la caída de cadencia de la tanda anterior no se reprodujo en este escenario controlado.

## Respuesta de los controles

Alternar compilaciones con la skin predeterminada. En una partida recién iniciada, esperar 150 ms y medir desde el envío de la tecla hasta la primera operación de canvas que dibuja la respuesta. La prueba mide la respuesta del juego y excluye la presentación física del fotograma.

| Juego | Acción observada | Antes (ms) | Después (ms) |
| --- | --- | --- | --- |
| Faro a Faro | Primer desplazamiento hacia la izquierda | 1,7 / 7,9 / 14,2 | 8,0 / 8,3 / 2,9 |
| Asteroids | Primer dibujo del proyectil con Espacio | 13,0 / 1,4 / 9,5 | 4,7 / 10,7 / 1,0 |
| Snake | Primer paso al pulsar derecha | 168,5 / 164,6 / 171,2 | 161,0 / 162,7 / 161,8 |
| Rebote | Primer desplazamiento de la pala hacia la derecha | 7,5 / 14,2 / 19,6 | 5,8 / 4,2 / 2,8 |
| Fundición | Primer desplazamiento hacia la izquierda de la proyección de la pieza | 17,4 / 7,6 / 9,6 | 12,3 / 2,9 / 8,4 |
| Cambio de agujas | Cambio de color de la primera bifurcación al pulsar 1 | 3,0 / 16,9 / 10,1 | 13,7 / 5,1 / 4,7 |

La entrada no presentó una regresión repetible en estas muestras. En Snake, el primer paso está sujeto al intervalo de 160 ms del nivel inicial.

## Verificación funcional

- En Edge se comprobó el arranque, el teclado, la pausa, la reanudación, el fin de partida, la revancha y el guardado de invitado tras recargar en los seis juegos. Se aceleró la simulación para alcanzar el fin de partida y se fijó el azar de Asteroids en la prueba de colisiones.
- Faro a Faro cambió de skin con el tablero detenido. Al forzar un fallo de inicialización del canvas, el reproductor mostró el aviso de error.
- En la emulación de un teléfono Android de 390 × 844 píxeles CSS, los cinco juegos con panel táctil capturaron el toque. El panel se desactivó al pausar y se volvió a habilitar al reanudar.
- Una cuenta de pruebas terminó Faro a Faro y recibió la confirmación de publicación con la RPC simulada en el servidor local. La prueba no escribió marcas en Supabase.
- La compilación de producción y el análisis estático pasaron.
