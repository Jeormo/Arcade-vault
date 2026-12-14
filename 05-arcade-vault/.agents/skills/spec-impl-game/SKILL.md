---
name: spec-impl-game
description: Implementa una spec aprobada de Arcade Vault con $spec-impl y después delega, en orden, las skins y la adaptación móvil del juego. Solo por invocación explícita de $spec-impl-game.
---

# Implementación de juegos de Arcade Vault

Activa este flujo solo si el usuario invoca `$spec-impl-game`. Acepta el mismo número, slug o nombre de spec que `$spec-impl`. Trabaja en español desde `05-arcade-vault/`. Lee las guías `AGENTS.md` de la raíz y de la aplicación.

## 1. Implementar la spec

Localiza `$spec-impl` en el catálogo de skills y lee su `SKILL.md` completo. Si falta, busca `~/.agents/skills/spec-impl/SKILL.md`. Si no está disponible, detente e indica la dependencia que falta.

Ejecuta tú mismo sus cuatro fases en esta conversación, con el argumento recibido como `$ARGUMENTS`. Obtén el contexto real de Git, `specs/` y `specs/.spec-config.yml`. Conserva la validación de aprobación humana, las decisiones de rama y reanudación, las confirmaciones, la revisión de cada diff y la política de commits. Sigue [arcade-vault-games](../arcade-vault-games/SKILL.md) para el trabajo de juego.

Durante el resumen identifica los juegos afectados por ID y anuncia las dos fases adicionales. Si el alcance es ambiguo, acláralo antes de editar. La invocación autoriza completar las skins y corregir la interfaz móvil de esos juegos aunque la spec no lo mencione. Respeta sus exclusiones explícitas y reserva para las fases posteriores solo las mejoras adicionales.

Espera la conformidad del usuario con el último diff. Si la spec no está aprobada, hay una pausa, un error o quedan pasos pendientes, no lances agentes. Una vez aceptado el último paso, continúa automáticamente con las skins. Reserva el recordatorio de cierre de `$spec-impl` para el informe final.

## 2. Completar las skins

Delega mediante `spawn_agent` con `agent_type: "skin-designer"`, definido en [skin-designer.toml](../../../../.codex/agents/skin-designer.toml). Encárgale implementar lo que falte de Clásico (aspecto actual y predeterminado), Neón y Retro, integrar el selector compartido y comprobar las variantes con teclado y tacto. Conserva las variantes existentes, el estado de partida, las reglas y la puntuación.

Para ambos encargos, entrega la ruta de la spec, los IDs, las rutas de juego, las exclusiones, la rama activa y el resumen de cambios previos. Pide trabajar en el mismo árbol y rama, conservar los cambios ajenos y devolver archivos afectados, pruebas, resultados y bloqueos. Indica a los agentes que no cambien de rama ni hagan commits, publiquen cambios o modifiquen el estado de la spec.

Espera con `wait_agent` hasta recibir el resultado final satisfactorio de `skin-designer`. Un mensaje de progreso o un tiempo de espera agotado no completan la fase. Revisa su resultado y el diff antes de crear el siguiente agente. Nunca lances ambos en paralelo.

## 3. Corregir la interfaz móvil

Solo tras completar la fase 2, delega mediante `spawn_agent` con `agent_type: "mobile-porter"`, definido en [mobile-porter.toml](../../../../.codex/agents/mobile-porter.toml). Incluye el resultado de skins y pide corregir el centrado, las proporciones del tablero, el HUD y los controles táctiles del reproductor en los juegos afectados. Comprueba también el selector y las skins entregadas.

Pide capturas antes de editar y después de corregir, y el informe en `reports/mobile-porter/` según las instrucciones del agente. Si necesita autorización para pruebas ampliadas, traslada su solicitud al usuario y comunícale la respuesta. Sin permiso explícito para ese alcance, mantén solo las comprobaciones básicas permitidas. Espera su resultado final y revisa el diff y las evidencias.

## Bloqueos, reanudación y entrega

Si falta un rol, falla o queda bloqueada una fase, detén la secuencia sin sustituir agentes. Indica la spec, la rama, la última fase completada, el motivo y el punto de reanudación. Al reanudar, comprueba la aprobación, la rama, los cambios y los resultados anteriores. Retoma la fase pendiente sin duplicar trabajo ni saltar revisiones. Si no puedes confirmar el punto de reanudación, consúltalo con el usuario.

Resume las tres fases con archivos, pruebas realizadas, fallos y pendientes. Enlaza el informe móvil, las capturas y, si se integró un juego, el inventario actualizado. Distingue qué criterios de aceptación quedaron verificados y cuáles faltan. Mantén el cierre de `$spec-impl` y deja al usuario el cambio de estado y el commit final. Las fases adicionales no generan commits automáticos.
