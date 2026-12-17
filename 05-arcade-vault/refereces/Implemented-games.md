# Juegos implementados en Arcade Vault

Arcade Vault tiene seis juegos con motor propio integrado en el reproductor. La tabla sigue el orden de la biblioteca y recoge los títulos y el estado del ranking en Supabase al 6 de diciembre de 2026 para los cuatro primeros cartuchos.

| Juego | Título en el catálogo | ID | Mecánica principal | Ranking en Supabase |
| --- | --- | --- | --- | --- |
| [Rebote](../lib/games/rebote.ts) | ARKANOID | `arkanoid` | Mueve la pala para romper oleadas de bloques y encadena roturas para sumar puntos. | Desactivado |
| [Snake](../lib/games/snake.ts) | SNAKE | `snake` | Come fruta para crecer. La serpiente acelera cada cinco frutas. | Desactivado |
| [Fundición](../lib/games/foundry.ts) | TETRIS | `tetris` | Gira y encaja moldes en un tablero de 8 × 16 para completar filas. | Desactivado |
| [Asteroids](../lib/games/asteroids.ts) | ASTEROIDS | `asteroids` | Gira la nave, acelera y dispara para fragmentar asteroides. | Activado |
| [Cambio de agujas](../lib/games/cambio-de-agujas.ts) | CAMBIO DE AGUJAS | `cambio-de-agujas` | Dirige 20 trenes a cuatro andenes mediante tres agujas. | Habilitado por migración |
| [Faro a Faro](../lib/games/frogger.ts) | FARO A FARO | `frogger` | Esquiva las máquinas del muelle y cruza la bahía sobre pontones y boyas para encender cinco faros a contrarreloj. | Habilitado por migración |

El catálogo también contiene fichas de Pac-Man y Space Invaders. Ambas abren una partida simulada en el [reproductor](../components/player-frame.tsx).
