# Arcade Vault · Guía para Codex

Arcade Vault es un portal en español para jugar en el navegador y competir por la mejor puntuación de cada cartucho. Las rutas y los comandos de esta guía parten de la carpeta que contiene `package.json`.

## Desarrollo local

- Instala las dependencias con `npm ci` y arranca el servidor con `npm run dev`.
- Configura `.env.local` a partir de [`.env.example`](.env.example). Supabase usa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Para recuperar contraseñas, ajusta `APP_URL`, las redirecciones y la plantilla de correo de Supabase según el [README](README.md). El formulario de contacto usa Resend con `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` y `CONTACT_TO_EMAIL`.
- Comprueba los cambios de código con `npm run lint` y `npm run build`. Usa `npm start` para servir la compilación. Los flujos de juego y de cuenta se comprueban manualmente.
- La aplicación usa Next.js 16 con App Router, React 19, TypeScript estricto y el alias `@/*` desde esta carpeta. `next.config.ts` activa `cacheComponents`, `partialPrefetching` y Tailwind CSS 4 mediante Turbopack. Consulta los bloques de Next.js al final de esta guía antes de editar código.

## Portal, cuentas y contacto

- `app/(portal)/` comparte la navegación. La portada muestra marcas recientes. En `/biblioteca` se buscan cartuchos por título o categoría y se filtran por categoría. Cada ficha en `/juegos/[id]` muestra los controles, el ranking y la entrada a la partida.
- `/salon-de-la-fama?juego=<id>` muestra el top 10 del juego y la mejor marca personal con su puesto cuando el jugador tiene una marca publicada. Las consultas de la portada, las fichas y el Salón están en `lib/supabase/scores.ts`.
- En la biblioteca, `components/library.tsx` calcula la marca de cada tarjeta con `topScores` de [`lib/scores.ts`](lib/scores.ts). Combina puntuaciones locales y de muestra. Cambio de agujas y Faro a Faro solo usan las locales y muestran cero si aún no hay partidas.
- `/acceso` permite registrarse con alias, iniciar sesión con correo y contraseña y acceder a la recuperación. Las acciones están en `app/(portal)/acceso/actions.ts`. `proxy.ts` renueva la sesión de Supabase mediante cookies. `/acceso/recuperar` inicia el restablecimiento y `/acceso/nueva-contrasena` recibe el enlace del correo.
- `/sobre-nosotros#contacto` contiene el formulario de contacto. `lib/contact.ts` valida sus campos y la acción de servidor en `app/(portal)/sobre-nosotros/actions.ts` gestiona el campo trampa y el envío mediante Resend.

## Juegos y reproductor

Cuando necesites consultar un juego, revisa primero el [inventario de juegos implementados](refereces/Implemented-games.md). Contrasta el ID con `hasPlayableEngine` en [`lib/games.ts`](lib/games.ts) y con los canvas conectados a [`PlayerFrame`](components/player-frame.tsx).

Hay seis motores integrados en el reproductor. Son Rebote (`arkanoid`), Snake (`snake`), Fundición (`tetris`), Asteroids (`asteroids`), Cambio de agujas (`cambio-de-agujas`) y Faro a Faro (`frogger`). Pac-Man (`pacman`) y Space Invaders (`invaders`) permiten simular el final de una partida.

Cada vez que crees o integres un juego y se pueda jugar desde el reproductor, añádelo al inventario en el mismo cambio. Sigue el formato de la tabla y actualiza el total de juegos. En la respuesta final, avisa al usuario de qué juego añadiste e incluye el enlace al inventario actualizado.

El catálogo procede de `public.games` mediante `lib/supabase/games.ts`. El ID enlaza la fila del catálogo, la URL, el motor y las puntuaciones. Conserva el ID cuando cambie el título visible.

`/juegos/[id]/jugar` usa el layout de `app/(player)/`. `PlayerFrame` coordina el HUD, la pausa, el fin de partida, el reintento de publicación y la revancha. Salir antes del final descarta la partida.

- Cada motor empieza en `loading`, también en la revancha. El canvas comunica `ready` o `error` mediante `onStartup`. [`PlayerScreen`](components/player-screen.tsx) muestra la carga o el error. La pausa se habilita cuando el motor está listo.
- Asteroids, Snake y Faro a Faro ofrecen un **selector de skins** con [Clásico, Neón y Retro](lib/game-skins.ts). Clásico es el valor inicial. Cambiar de skin debe conservar la partida y los puntos.
- [`TouchControls`](components/touch-controls.tsx) muestra el **panel táctil** en teléfonos iPhone o Android en vertical con soporte táctil. Lo usan cinco motores, incluido Asteroids con su Gamepad MK-II. [Faro a Faro](components/frogger-canvas.tsx) se juega con las flechas del teclado y carece de panel táctil.

## Guardado y ranking

- Al terminar una partida real como invitado, `lib/session.ts` guarda automáticamente el resultado en `localStorage` bajo `av_scores`. En una simulación el guardado es manual y local, incluso con sesión.
- Con sesión, `publishGameScore` en `app/(player)/juegos/[id]/jugar/actions.ts` valida el usuario, el ID admitido por `hasPlayableEngine` y una puntuación entera entre 0 y 2 147 483 647. La RPC `publish_game_score` comprueba `ranking_enabled` y conserva en `public.game_scores` la mejor marca por cuenta y juego. Un empate conserva la fecha anterior.
- Las [migraciones](supabase/migrations/) habilitan el ranking para los seis motores. El inventario recoge datos históricos de Supabase y aún indica que Rebote, Snake y Fundición lo tienen desactivado. Para confirmar el estado de un entorno, consulta `public.games.ranking_enabled` en ese entorno.
- Al integrar un motor, actualiza `lib/games.ts`, el reproductor y la ficha del catálogo con una migración nueva en `supabase/migrations/`. Prueba una partida como invitado y otra con sesión. Comprueba el guardado local tras recargar y la marca publicada desde la ficha y el Salón de la Fama.

## Agentes de Codex

Para delegar, usa el identificador exacto de la primera columna. Cada enlace abre la definición del agente en `../.codex/agents/`.

| Agente | Ejemplo de uso | Límites | Entregables |
| --- | --- | --- | --- |
| [`game_jam`](../.codex/agents/game-jam.toml) | «Usa game-jam con el tema piratas» | Genera tres mecánicas distintas y conserva los borradores previos. Solo una persona puede aprobar las specs. | Tres borradores nuevos en `specs/game-jam/<tema>/`, con enlaces y resumen de cada juego. |
| [`game_planner`](../.codex/agents/game-planner.toml) | «Usa game-planner para recomendar el próximo cartucho» | Recomienda un juego por consulta. Revisa el inventario y el historial para evitar repeticiones. | Propuesta o actualización del [historial de sugerencias](references/game-suggestions.md). También permite revisar o descartar ideas. |
| [`skin-designer`](../.codex/agents/skin-designer.toml) | «Usa skin-designer para añadir skins a Rebote» | Las auditorías son de solo lectura. Al implementar, limita los cambios a los juegos pedidos y conserva reglas, estado y puntuación. | Auditoría de variantes o selector con Clásico, Neón y Retro como mínimo, con pruebas de teclado y tacto. |
| [`mobile-porter`](../.codex/agents/mobile-porter.toml) | «Usa mobile-porter para adaptar Snake a móviles» | Al auditar, conserva el código. Para pruebas ampliadas requiere autorización explícita del alcance. Distingue emulación y dispositivos reales. | Informe y capturas en `reports/mobile-porter/<fecha-hora>-<alcance>/`. Si corrige la interfaz, compara el antes y el después. |
| [`game-performance`](../.codex/agents/game-performance.toml) | «Usa game-performance para revisar Faro a Faro» | Solo por petición expresa. Indica título, ID o contexto del juego. Con «solo diagnóstico» mide sin modificar el juego. | Medición en Edge para Windows según la SPEC 12, corrección de fallos reproducibles y nueva medición. Cada revisión genera `reports/game-performance/AAAA-MM-DD-HHmmss-<id>/informe.md`. |

Si el usuario pide «Usa game-performance para revisar el juego que acabamos de crear», identifica el juego por el contexto, la spec y el diff. Si el usuario exige solo lectura, `mobile-porter` y `game-performance` entregan el informe en la respuesta sin escribir en el proyecto.

## Skills y flujo de trabajo

| Skill | Ubicación | Cuándo usarla |
| --- | --- | --- |
| `$spec` | Global · `~/.agents/skills/spec/SKILL.md` | Acordar el alcance y redactar en español el siguiente borrador en `specs/NN-slug.md`. |
| `$spec-impl` | Global · `~/.agents/skills/spec-impl/SKILL.md` | Implementar paso a paso una spec aprobada cuando el usuario lo solicite. |
| [`$spec-impl-game`](.agents/skills/spec-impl-game/SKILL.md) | Local | Solo por invocación explícita, por ejemplo `$spec-impl-game 09`. Añade las fases de skins y adaptación móvil a `$spec-impl`. |
| [`$arcade-vault-games`](.agents/skills/arcade-vault-games/SKILL.md) | Local | Crear, adaptar o integrar juegos. Cubre reglas, controles, ciclo de partida, catálogo, publicación y pruebas con teclado y tacto. |

1. Si falta la spec de un juego, sigue `$arcade-vault-games` y `$spec`. Aclara las decisiones pendientes sobre reglas, controles, puntuación y guardado. Deja el borrador para revisión humana.
2. Antes de implementar, comprueba que la spec esté aprobada. El usuario decide los cambios de estado. [La configuración del proyecto](specs/.spec-config.yml) activa la creación automática de la rama `spec-NN-slug`. Revisa el diff de cada paso con el usuario y deja los commits a su cargo.
3. En `$spec-impl-game`, espera la aceptación del último diff de `$spec-impl` antes de delegar en `skin-designer`. Verifica que terminó con éxito y revisa su diff antes de lanzar `mobile-porter`. Si una fase se bloquea, detén la secuencia e indica dónde reanudarla. El análisis de rendimiento se solicita por separado.

## Índice de especificaciones

- **Portal y cuentas** · [01 Pantallas](specs/01-mvp-pantallas-visuales.md) · [02 Contacto](specs/02-sobre-nosotros-contacto-resend.md) · [03 Autenticación](specs/03-autenticacion-supabase.md).
- **Integración y ranking** · [04 Asteroids](specs/04-integracion-asteroids.md) · [05 Catálogo y ranking](specs/05-catalogo-y-leaderboard.md).
- **Juegos** · [06 Rebote](specs/06-integracion-rebote.md) · [07 Mejoras de Rebote](specs/07-mejoras-rebote.md) · [08 Snake](specs/08-integracion-snake.md) · [09 Cambio de agujas](specs/09-integracion-cambio-de-agujas.md).
- **Reproductor y rendimiento** · [10 Controles táctiles](specs/10-controles-tactiles.md) · [11 Gamepad MK-II de Asteroids](specs/11-gamepad-mk-ii-asteroids.md) · [12 Rendimiento de juegos](specs/12-rendimiento-de-juegos.md).

La SPEC 11 sigue en borrador, aunque [Asteroids](components/asteroids-canvas.tsx) ya usa el Gamepad MK-II. La [spec de Faro a Faro](game-jam/frogger/01-frogger-core.md) está fuera de la serie numerada. Para conocer el comportamiento actual, contrasta las specs con el código y las migraciones.

## Interfaz y referencias

Para cambios de interfaz, utiliza la skill de diseño frontend cuando esté disponible. Sigue los tokens de `app/globals.css`, las fuentes Press Start 2P y Courier Prime de `app/layout.tsx` y los componentes existentes.

- [`refereces/`](refereces/) contiene los prototipos de portada, portal y «Sobre nosotros», el inventario y las [referencias de juegos](refereces/Games/). Lee el README del paquete correspondiente y sigue las importaciones del HTML para reproducir su diseño en React.
- [`references/`](references/) contiene el historial de sugerencias de `game_planner` y los [recursos del Gamepad MK-II](references/gamepad-assets/README.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
