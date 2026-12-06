---
name: arcade-vault-games
description: Crea juegos originales, adapta referencias de refereces/Games o integra motores existentes en Arcade Vault con su reproductor, catálogo y ranking global por juego.
---

# Juegos de Arcade Vault

Trabaja desde la raíz de la app, donde están `package.json` y `specs/`. Lee [SPEC 04](../../../specs/04-integracion-asteroids.md) para el ciclo de partida y [SPEC 05](../../../specs/05-catalogo-y-leaderboard.md) para el catálogo y la publicación. Contrasta ambas con la implementación actual. Asteroids muestra cómo conectar el motor, pero sus controles, dimensiones y reglas son específicos de ese juego. Antes de editar código Next.js, lee la guía local pertinente en `node_modules/next/dist/docs/`, según `AGENTS.md`.

## Especificaciones

Cuando el usuario pida crear, adaptar o integrar un juego y todavía no exista una especificación para ese trabajo, empieza por definirla. Localiza `$spec` en el catálogo de habilidades y lee su `SKILL.md` y su `template.md` antes de redactar. Usa las specs 04 y 05 como referencias técnicas para la integración y los criterios de aceptación.

1. Revisa el proyecto y el origen del juego. Antes de redactar, presenta al usuario preguntas de selección simple sobre decisiones que cambien la especificación, como alcance, reglas, controles, puntuación o guardado. Omite lo que el usuario ya confirmó o puedas resolver leyendo el proyecto.
2. Usa la herramienta nativa de selección siempre para hacer mas intuitiva y facil las respuestas del usuario. Envía las decisiones juntas dentro del límite de la herramienta. Para cada tarjeta usa un encabezado breve, una pregunta directa y opciones excluyentes de una sola selección. Pon primero la recomendada y usa etiquetas cortas. Coloca los detalles de cada opción en su descripción. Si solo hay chat de texto, usa una pregunta breve con opciones A, B, C y sus detalles debajo. Espera las respuestas antes de redactar.

   Ejemplos de etiquetas para una integración de bloques:

   - **Partida** · «¿Qué formato tendrá la partida?» · «Campaña» o «Modo infinito». Describe los niveles o la dificultad, las vidas y la puntuación debajo de cada etiqueta.
   - **Control táctil** · «¿Cómo se moverá la pala en móvil?» · «Arrastrar» o «Botones». Describe el gesto o los botones disponibles.
   - **Práctica** · «¿Quieres un modo de práctica?» · «Solo ranking» o «Con práctica». Describe si habrá selector de nivel y cuándo se guarda la marca.
3. Cuando el alcance esté definido, sigue `$spec` para escribir el borrador completo en el siguiente `specs/NN-slug.md`. Verifica que el archivo exista y comparte su ruta. La fase de especificación termina con el borrador guardado para revisión. Continúa con la implementación cuando la especificación esté aprobada y el usuario la solicite.

## Origen del juego

- **Referencia local.** Localiza el proyecto solicitado en `refereces/Games`. Revisa su código, recursos, controles, puntuación y permisos de reutilización. Adapta el material autorizado. Si la referencia solo puede servir de inspiración, diseña un juego original con sus propios recursos.
- **Idea original.** Define las reglas, controles, puntuación y condición de fin de partida a partir del encargo. Aclara con el usuario las decisiones que cambien sustancialmente la experiencia cuando falte información.
- **Motor existente.** Revisa su interfaz, ciclo de vida y origen de la puntuación. Reutiliza el motor y adapta su conexión al reproductor.

## Reproductor y catálogo

1. Usa `lib/games/asteroids.ts`, `components/asteroids-canvas.tsx` y `components/player-frame.tsx` como referencia para integrar el motor de forma nativa en el marco compartido. Conecta las estadísticas reales al HUD, la pausa al control del reproductor y el resultado al modal común. Mantén la proporción propia del juego y adapta los controles al teclado y al tacto, con acciones simultáneas cuando la mecánica las requiera.
2. Limpia entradas activas al pausar, perder foco o cancelar una pulsación. Al desmontar o reiniciar, libera animación, temporizadores y listeners. Emite un solo resultado por partida completada, incluido cero. Salir durante una partida la descarta. Reiniciar crea estado nuevo.
3. Comparte el ID entre el motor, `/juegos/[id]`, `/juegos/[id]/jugar` y `public.games`. Conserva el ID y el orden de las fichas existentes. Añade un ID nuevo al contrato `GameId` cuando corresponda. Usa una migración nueva en `supabase/migrations/` para insertar o actualizar la fila, con textos de ficha y controles acordes al juego. Activa `ranking_enabled` cuando el motor real esté conectado a la publicación.

## Publicación y lectura

- Revisa el acoplamiento a Asteroids tanto en `PlayerFrame` como en la acción de servidor de `app/(player)/juegos/[id]/jugar/actions.ts`. Al incorporar otro motor, comparte el flujo de fin de partida y publicación. Sustituye las referencias fijas a Asteroids en la validación, el guardado local y la revalidación de la ficha por el ID admitido de la partida.
- El servidor valida la sesión, que el ID corresponda a un motor real admitido y que el resultado sea un entero entre 0 y 2 147 483 647. Reutiliza `publish_game_score` con la sesión del usuario. La RPC verifica `ranking_enabled` y conserva atómicamente la mejor marca por cuenta y juego. Una marca igual o inferior mantiene la fecha anterior. La validación básica acepta la puntuación calculada en el navegador.
- Guarda automáticamente el resultado de invitados en el almacenamiento local existente. Los resultados simulados y las marcas locales quedan fuera de la publicación. Para una cuenta, publica al terminar y reutiliza los estados del modal para guardado, publicación, mejor marca conservada y error con reintento de la misma puntuación. Mantén la respuesta de una publicación asociada a su partida.
- Reutiliza las consultas de Supabase que alimentan la ficha, el Salón de la Fama y la portada. Conserva la lectura pública, la separación por juego y los estados de carga, vacío y error. Las respuestas públicas muestran el alias y omiten correos e identificadores de cuenta.

## Comprobación de una integración

- Abre la partida desde la ficha y la URL directa. Comprueba teclado, táctil, HUD, pausa, reinicio y salida anticipada. Verifica que las partidas sucesivas no dupliquen entradas ni resultados.
- Termina como invitado y comprueba la marca local tras recargar. Con sesión, publica una marca, repite con valores iguales e inferiores y luego supera la marca. Comprueba el resultado desde otra sesión, la separación entre juegos, el resultado cero, el reintento tras un fallo y que la simulación no publique.
- Prueba Asteroids y una ficha que conserve el flujo simulado cuando exista. Ejecuta `npm run lint` y `npm run build`. Usa una base de desarrollo disponible para las pruebas de ranking y deja constancia de cualquier escenario que quede sin verificar.