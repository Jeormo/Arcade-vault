export const SNAKE_GRID = 20;
export const SNAKE_START = { score: 0, length: 3, level: 1 };
export type SnakeStats = typeof SNAKE_START;

const vectors = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

export type SnakeDirection = keyof typeof vectors;
type Cell = { x: number; y: number };

export function createSnakeGame(fruitKinds: number, random = Math.random) {
  const center = SNAKE_GRID / 2;
  let body = Array.from({ length: SNAKE_START.length }, (_, index) => ({
    x: center - index,
    y: center,
  }));
  let direction = vectors.ArrowRight;
  let pending: Cell | undefined;
  let started = false;
  let finished = false;
  let score = 0;
  let fruit = placeFruit();

  function placeFruit() {
    const occupied = new Set(body.map(({ x, y }) => y * SNAKE_GRID + x));
    const free = SNAKE_GRID ** 2 - occupied.size;
    if (free === 0) return null;

    let index = Math.floor(random() * free);
    for (let position = 0; position < SNAKE_GRID ** 2; position++) {
      if (occupied.has(position)) continue;
      if (index-- === 0) {
        return {
          x: position % SNAKE_GRID,
          y: Math.floor(position / SNAKE_GRID),
          kind: Math.floor(random() * fruitKinds),
        };
      }
    }
    return null;
  }

  function turn(key: SnakeDirection) {
    if (finished || pending) return;
    const next = vectors[key];
    if (next.x === -direction.x && next.y === -direction.y) return;
    if (started && next === direction) return;
    pending = next;
    started = true;
  }

  function step() {
    if (!started || finished) return;
    direction = pending ?? direction;
    pending = undefined;

    const x = body[0].x + direction.x;
    const y = body[0].y + direction.y;
    const eating = fruit?.x === x && fruit.y === y;
    const occupiedLength = body.length - (eating ? 0 : 1);
    const outside = x < 0 || x >= SNAKE_GRID || y < 0 || y >= SNAKE_GRID;
    if (outside || body.some((cell, index) => index < occupiedLength && cell.x === x && cell.y === y)) {
      finished = true;
      return;
    }

    body = [{ x, y }, ...body.slice(0, occupiedLength)];
    if (eating) {
      score += 10;
      fruit = placeFruit();
      finished = fruit === null;
    }
  }

  return {
    turn,
    step,
    clearInput() {
      pending = undefined;
    },
    get state() {
      const level = 1 + Math.floor(score / 50);
      return {
        body,
        direction,
        fruit,
        started,
        finished,
        stats: { score, length: body.length, level },
        stepMs: Math.max(70, 160 - (level - 1) * 15),
      };
    },
  };
}
