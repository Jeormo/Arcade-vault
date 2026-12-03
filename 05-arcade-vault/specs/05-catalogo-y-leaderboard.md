# SPEC 05 — Catálogo de juegos y ranking global

> **Status:** Aprobado  
> **Depends on:** SPEC 03, SPEC 04  
> **Date:** 2026-12-02  
> **Objective:** Servir el catálogo y el ranking global por juego desde Supabase y publicar la mejor marca de cada cuenta al terminar una partida de Asteroids.

## Alcance

**Dentro**

- Cargar los seis juegos actuales en Supabase. La biblioteca, las fichas, el selector del Salón de la Fama y el reproductor consultan el catálogo desde esa fuente. Los identificadores y las URL actuales se conservan. El motor sigue integrado en la aplicación.
- Mostrar puntuaciones reales a cualquier visitante en el Salón de la Fama, la ficha del juego y la portada. El Salón de la Fama y la ficha muestran el ranking del juego seleccionado. La portada muestra las mejores marcas publicadas más recientemente e identifica el juego de cada marca. Las tres pantallas consultan los datos al abrirlas o recargarlas.
- Guardar automáticamente la mejor marca de la cuenta al finalizar Asteroids. Los invitados pueden jugar y consultar el ranking. Las marcas anteriores permanecen en el navegador y el ranking compartido comienza vacío.
- Mostrar mensajes en español durante la carga, cuando aún no haya marcas y cuando falle una consulta. Si falla una publicación, el modal conserva la puntuación y permite reintentar mientras esté abierto.

**Fuera de alcance**

- Importación de marcas locales, historial de partidas, publicación como invitado, actualizaciones en tiempo real, panel de administración, verificación de la partida completa en servidor e integración de motores nuevos.

## Modelo de datos

| Dato | Ubicación | Regla |
| --- | --- | --- |
| Juego | `public.games` | `id text` es la clave primaria y coincide con el segmento de la URL. Cada fila incluye `title`, `category`, `color`, `shadow_color`, `glyph`, `description`, `long_description`, `controls`, `sort_order` y `ranking_enabled`. El orden reproduce el catálogo actual. Asteroids es la única fila con publicación habilitada. |
| Mejor marca | `public.game_scores` | Clave primaria compuesta `(game_id, user_id)`. `game_id` referencia `games.id` y `user_id` referencia `auth.users.id`. Incluye `score integer` no negativo, `display_name text` y `achieved_at timestamptz` generado por la base de datos. El alias es el vigente al publicar la marca. |
| Consultas públicas | Funciones de lectura en Supabase | Devuelven título o ID de juego, puesto cuando corresponda, alias, puntuación y fecha. La consulta autenticada del mejor resultado propio usa el UUID de la sesión. Los correos y los UUID de cuenta quedan fuera de las respuestas públicas. |
| Orden del ranking | Consulta por juego | Ordenar por puntuación descendente, fecha ascendente y UUID ascendente como desempate interno. El puesto personal se calcula sobre el ranking completo. En portada se ordena por fecha descendente con desempate estable. |

Las cuentas anónimas y autenticadas pueden leer `games`. Las escrituras de catálogo se administran mediante migraciones. La tabla `game_scores` tiene RLS habilitada y carece de permisos de escritura directa para clientes. La función de publicación solo se concede al rol autenticado. Obtiene la identidad desde la sesión, verifica que el juego acepta marcas y actualiza la fila de forma atómica solo si la nueva puntuación supera la existente. Una marca igual conserva la fecha anterior.

## Plan de implementación

1. Crear las migraciones versionadas en `supabase/migrations/` para crear y cargar `games`, crear `game_scores` y definir los permisos y las funciones de consulta y publicación. Verificar en el proyecto de desarrollo que el catálogo tiene seis filas, que el ranking empieza vacío y que los permisos se aplican. La app puede seguir usando sus pantallas actuales durante este paso.
2. Adaptar `lib/games.ts` como contrato del catálogo y añadir `lib/supabase/games.ts` para las lecturas del servidor. Conectar `app/(portal)/biblioteca/page.tsx`, `app/(portal)/juegos/[id]/page.tsx` y `app/(player)/juegos/[id]/jugar/page.tsx` al catálogo. Pasar el juego resuelto a `components/library.tsx` o `components/player-frame.tsx` según corresponda. Mantener el orden de las tarjetas y devolver 404 para IDs inexistentes.
3. Añadir las lecturas de `lib/supabase/scores.ts` y conectar `components/fame-board.tsx`, `components/score-table-compact.tsx` y `components/live-scoreboard.tsx` desde sus rutas del portal. Quitar del ranking público las puntuaciones de ejemplo, las marcas locales y la simulación de portada. Consultar el catálogo para el selector del Salón de la Fama.
4. Crear `app/(player)/juegos/[id]/jugar/actions.ts`. Validar la cuenta, el identificador de juego y que la puntuación sea un entero no negativo dentro del rango de PostgreSQL. En `components/player-frame.tsx` invocar la acción una vez por fin de partida de Asteroids con sesión. En `components/game-over-modal.tsx` distinguir guardando, publicada, mejor marca anterior conservada y error con reintento. Los invitados conservan el guardado local. Las partidas simuladas quedan fuera de la publicación.

## Criterios de aceptación

- [ ] La biblioteca carga los seis juegos en el orden actual y una edición de título en Supabase se refleja al consultar la biblioteca y la ficha. Las URL existentes siguen abriendo el juego correspondiente y un ID inexistente devuelve 404.
- [ ] Un visitante sin sesión puede abrir el Salón de la Fama, una ficha y la portada. Con la base de datos vacía, las pantallas muestran su estado vacío sin filas de ejemplo.
- [ ] Completar Asteroids con sesión publica la marca. Puede verse desde otro navegador en el ranking de Asteroids y en la portada al abrirlas o recargarlas. La ficha de otro juego conserva su propio estado.
- [ ] Una segunda partida con una marca menor o igual conserva el valor y la fecha anteriores. Una marca mayor sustituye ambos datos. Incluso con envíos concurrentes, queda una sola fila para la cuenta y el juego con el valor más alto.
- [ ] Dos cuentas con el mismo alias aparecen como jugadores distintos. La marca personal se identifica por la sesión y la consulta pública omite correos y UUID de cuenta.
- [ ] Invitados, partidas simuladas, juegos sin publicación habilitada y puntuaciones inválidas no generan filas públicas. Precargar puntuaciones en `av_scores` tampoco genera filas públicas.
- [ ] Si falla la publicación, el modal muestra la marca y permite reintentar. Un reintento de la misma marca no duplica la fila. Una consulta fallida muestra un mensaje distinto del estado vacío.
- [ ] `npm run lint` y `npm run build` terminan correctamente.

## Decisiones tomadas y descartadas

- El catálogo completo vive en Supabase para que las pantallas consulten los mismos datos. Los IDs actuales enlazan las filas con las rutas y el motor disponible.
- La lectura es pública y la publicación requiere una cuenta. La base de datos conserva una sola marca por cuenta y juego para responder directamente al ranking pedido.
- El ranking empieza con partidas nuevas. Las marcas locales se conservan en su almacenamiento actual.
- La portada muestra marcas reales al consultar la página. Se descarta el requisito de actualización en tiempo real para esta entrega.
- Se valida la sesión, el juego y la forma del resultado antes de publicarlo. El navegador calcula la puntuación y esta versión acepta ese resultado tras la validación básica.

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| El navegador puede enviar una puntuación inventada dentro del rango válido. | Registrar esta limitación de la validación básica. La comprobación del resultado a partir de la partida queda fuera de alcance. |
| Una respuesta se pierde después de guardar la marca. | Permitir reintentar y aplicar la comparación atómica en la base de datos. |
| El catálogo o el ranking no están disponibles temporalmente. | Mostrar un estado de error distinto del vacío y permitir volver a consultar. Si la partida ya terminó, conservar el resultado en el modal para reintentar la publicación. |
