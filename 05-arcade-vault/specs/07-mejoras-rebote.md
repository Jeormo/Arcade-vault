# SPEC 07 — Más variedad y combos en Rebote

> **Status:** Aprobado  
> **Depends on:** SPEC 06  
> **Date:** 2026-12-03  
> **Objective:** Ampliar Rebote con más tableros, bloques especiales, potenciadores y combos.

## Alcance y reglas

- Alternar seis tableros originales en modo infinito. Mantener tres vidas, lanzamiento automático y el límite de velocidad existente.
- Desde la oleada 2, cada quinto bloque ocupado por orden de lectura es resistente y necesita dos impactos. Desde la oleada 3, cada séptimo bloque ocupado es explosivo y tiene prioridad sobre el resistente. Al romperse, daña a sus cuatro vecinos ortogonales y puede iniciar una cadena.
- Cada octava rotura deja caer un potenciador alterno. Pala ancha aumenta el ancho un 40 % y Pelota lenta reduce la velocidad un 25 %. Duran ocho segundos, pueden coexistir y se renuevan al recoger el mismo tipo. Pausar congela sus relojes. Perder una vida o avanzar de oleada elimina objetos y efectos.
- Los bloques encadenados valen 10, 15, 20, 25 y hasta 30 puntos por bloque. Tocar la pala, perder una vida y avanzar de oleada reinician el combo. El primer impacto a un bloque resistente no puntúa.
- Dibujar partículas, estela, anuncio de oleada e indicadores de potenciadores. Usar efectos estáticos con movimiento reducido. El juego sigue siendo silencioso.

## Implementación

1. Ampliar el motor con salud y tipo por bloque, una cola de explosiones, el contador de combo y temporizadores de simulación para los efectos.
2. Dibujar los tipos de bloque y el estado de los potenciadores en el canvas existente.
3. Actualizar el texto de catálogo mediante una migración. Conservar rutas, controles y marcas existentes. Las partidas con las nuevas reglas usan el mismo ranking.

## Criterios de aceptación

- [ ] Las seis oleadas se recorren en orden y vuelven a empezar. Una explosión puede completar el tablero sin contar dos veces un bloque.
- [ ] Los combos puntúan con el tope acordado. Los objetos se pueden recoger o dejar pasar y sus efectos se pausan, se renuevan y se limpian según las reglas.
- [ ] Los efectos visuales respetan la preferencia de movimiento reducido. El reinicio, la salida y el guardado reutilizan el reproductor.
- [ ] Lint y build pasan. Una marca anterior sigue visible en Supabase y una superior la sustituye.
