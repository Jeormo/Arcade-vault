export const REBOTE_WIDTH = 800;
export const REBOTE_HEIGHT = 600;
export const REBOTE_START = { score: 0, lives: 3, level: 1 };
export type ReboteStats = typeof REBOTE_START;
type Direction = -1 | 1;
type Brick = {
  row: number; column: number; x: number; y: number; color: string;
  kind: "normal" | "resistant" | "explosive";
  health: number;
};
const POWERS = ["wide", "slow"] as const;
type Power = (typeof POWERS)[number];
type Drop = { x: number; y: number; power: Power };
type Burst = { x: number; y: number; color: string; age: number };

const WIDTH = REBOTE_WIDTH;
const HEIGHT = REBOTE_HEIGHT;
const RADIUS = 8;
const PADDLE_Y = 550;
const PADDLE_WIDTH = 112;
const BRICK_WIDTH = 66;
const BRICK_HEIGHT = 22;
const COLORS = ["#3cf2e0", "#ff6098", "#f8d878"];
const STEP = 1 / 240;
const PATTERNS = [
  (_row: number, column: number) => column < 4 || column > 5,
  (row: number, column: number) =>
    [0, 4, 8].some((start, pair) => column >= start && column < start + 2 && row >= pair && row < pair + 4),
  (row: number, column: number) => (column + row) % 5 < 3 && (column + row * 2) % 4 !== 0,
  (row: number, column: number) => Math.round(Math.abs(column - 4.5) + 1.5 * Math.abs(row - 2.5)) === 5,
  (row: number, column: number) => column === row || column === row + 1 || column === 9 - row || column === 8 - row,
  (row: number, column: number) => (row < 2 || row >= 4) && (column < 3 || column >= 7),
];

function buildBricks(level: number): Brick[] {
  const bricks: Brick[] = [];
  const filled = PATTERNS[(level - 1) % PATTERNS.length];
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 10; column++) {
      if (!filled(row, column)) continue;
      const position = bricks.length + 1;
      const kind = level >= 3 && position % 7 === 0 ? "explosive"
        : level >= 2 && position % 5 === 0 ? "resistant" : "normal";
      bricks.push({
        row, column, kind, health: kind === "resistant" ? 2 : 1,
        x: 34 + column * 74, y: 70 + row * 31, color: COLORS[row % COLORS.length],
      });
    }
  }
  return bricks;
}

export function createReboteGame(
  canvas: HTMLCanvasElement,
  { onStats, onGameOver }: {
    onStats: (stats: ReboteStats) => void;
    onGameOver: (score: number) => void;
  },
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const context = ctx;
  const held = new Set<Direction>();
  let stats = { ...REBOTE_START };
  let bricks = buildBricks(stats.level);
  let paddle = WIDTH / 2;
  let ballX = paddle;
  let ballY = PADDLE_Y - RADIUS;
  let vx = 0;
  let vy = 0;
  let serve = 1;
  let paused = false;
  let finished = false;
  let disposed = false;
  let frame: number | null = null;
  let previous: number | null = null;
  let remainder = 0;
  let combo = 0;
  let destroyed = 0;
  let drops: Drop[] = [];
  const effects = { wide: 0, slow: 0 };
  let bursts: Burst[] = [];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function halfPaddle() {
    return PADDLE_WIDTH * (effects.wide > 0 ? 0.7 : 0.5);
  }

  function speed() {
    return 350 * Math.min(2, 1.1 ** (stats.level - 1));
  }

  function movePaddle(x: number) {
    if (paused || finished || disposed) return;
    const half = halfPaddle();
    paddle = Math.max(half, Math.min(WIDTH - half, x));
  }

  function resetServe() {
    combo = 0;
    drops = [];
    effects.wide = 0;
    effects.slow = 0;
    serve = 1;
    ballX = paddle;
    ballY = PADDLE_Y - RADIUS;
  }

  function damage(first: Brick) {
    const queue = [first];
    let points = 0;
    for (const brick of queue) {
      if (brick.health === 0) continue;
      brick.health--;
      if (brick.health > 0) continue;
      points += Math.min(30, 10 + 5 * combo);
      combo++;
      destroyed++;
      const x = brick.x + BRICK_WIDTH / 2;
      const y = brick.y + BRICK_HEIGHT / 2;
      bursts.push({ x, y, color: brick.color, age: 0 });
      if (destroyed % 8 === 0) {
        drops.push({ x, y, power: POWERS[(destroyed / 8 - 1) % POWERS.length] });
      }
      if (brick.kind === "explosive") {
        queue.push(...bricks.filter((neighbor) =>
          neighbor.health > 0 &&
          Math.abs(neighbor.row - brick.row) + Math.abs(neighbor.column - brick.column) === 1,
        ));
      }
    }
    if (points === 0) return;
    bricks = bricks.filter((brick) => brick.health > 0);
    stats = { ...stats, score: Math.min(2_147_483_647, stats.score + points) };
    if (bricks.length === 0) {
      stats.level++;
      bricks = buildBricks(stats.level);
      destroyed = 0;
      resetServe();
    }
    onStats(stats);
  }

  function update() {
    for (const power of POWERS) effects[power] = Math.max(0, effects[power] - STEP);
    for (const burst of bursts) burst.age += STEP;
    bursts = bursts.filter((burst) => burst.age < 0.22);
    movePaddle(paddle + 560 * STEP * (Number(held.has(1)) - Number(held.has(-1))));
    drops = drops.filter((drop) => {
      const previousY = drop.y;
      drop.y += 160 * STEP;
      if (previousY + 9 <= PADDLE_Y && drop.y + 9 >= PADDLE_Y &&
        Math.abs(drop.x - paddle) <= halfPaddle() + 9) {
        effects[drop.power] = 8;
        return false;
      }
      return drop.y < HEIGHT + 9;
    });
    movePaddle(paddle);
    if (serve > 0) {
      ballX = paddle;
      ballY = PADDLE_Y - RADIUS;
      serve -= STEP;
      if (serve <= 0) {
        vx = speed() * (stats.lives % 2 ? 0.45 : -0.45);
        vy = -Math.sqrt(speed() ** 2 - vx ** 2);
      }
      return;
    }

    const oldX = ballX;
    const oldY = ballY;
    const speedScale = effects.slow > 0 ? 0.75 : 1;
    ballX += vx * STEP * speedScale;
    ballY += vy * STEP * speedScale;
    if (ballX < RADIUS || ballX > WIDTH - RADIUS) {
      ballX = Math.max(RADIUS, Math.min(WIDTH - RADIUS, ballX));
      vx = -vx;
    }
    if (ballY < RADIUS) {
      ballY = RADIUS;
      vy = Math.abs(vy);
    }

    if (vy > 0 && oldY + RADIUS <= PADDLE_Y && ballY + RADIUS >= PADDLE_Y &&
      Math.abs(ballX - paddle) <= halfPaddle() + RADIUS) {
      combo = 0;
      const offset = Math.max(-1, Math.min(1, (ballX - paddle) / halfPaddle()));
      vx = speed() * 0.88 * offset;
      vy = -Math.sqrt(speed() ** 2 - vx ** 2);
      ballY = PADDLE_Y - RADIUS;
    }

    const brick = bricks.find(({ x, y }) =>
      ballX + RADIUS > x && ballX - RADIUS < x + BRICK_WIDTH &&
      ballY + RADIUS > y && ballY - RADIUS < y + BRICK_HEIGHT,
    );
    if (brick) {
      if (oldY + RADIUS <= brick.y || oldY - RADIUS >= brick.y + BRICK_HEIGHT ||
        (oldX + RADIUS > brick.x && oldX - RADIUS < brick.x + BRICK_WIDTH)) {
        ballY = oldY;
        vy = -vy;
      } else {
        ballX = oldX;
        vx = -vx;
      }
      damage(brick);
    }

    if (ballY - RADIUS > HEIGHT) {
      stats = { ...stats, lives: stats.lives - 1 };
      finished = stats.lives === 0;
      resetServe();
      onStats(stats);
      if (finished) onGameOver(stats.score);
    }
  }

  function draw() {
    context.fillStyle = "#0a1222";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    for (const { x, y, color, kind, health } of bricks) {
      context.fillStyle = color;
      context.fillRect(x, y, BRICK_WIDTH, BRICK_HEIGHT);
      context.fillStyle = "#0a1222";
      context.fillRect(x + 5, y + 5, BRICK_WIDTH - 10, 3);
      if (kind === "resistant") {
        context.fillRect(x + 25, y + 12, 16, 4);
        if (health === 1) {
          context.beginPath();
          context.moveTo(x + 33, y);
          context.lineTo(x + 29, y + 10);
          context.lineTo(x + 38, y + 15);
          context.lineTo(x + 34, y + BRICK_HEIGHT);
          context.strokeStyle = "#0a1222";
          context.lineWidth = 3;
          context.stroke();
        }
      } else if (kind === "explosive") {
        context.beginPath();
        context.moveTo(x + 34, y + 7);
        context.lineTo(x + 42, y + 14);
        context.lineTo(x + 34, y + 21);
        context.lineTo(x + 26, y + 14);
        context.fill();
      }
    }
    for (const { x, y, power } of drops) {
      context.fillStyle = power === "wide" ? "#3cf2e0" : "#f8d878";
      context.fillRect(x - 9, y - 9, 18, 18);
      context.font = "bold 13px monospace";
      context.textAlign = "center";
      context.fillStyle = "#0a1222";
      context.fillText(power === "wide" ? "A" : "L", x, y + 5);
    }
    for (const { x, y, color, age } of bursts) {
      context.fillStyle = color;
      if (reducedMotion.matches) {
        context.fillRect(x - 3, y - 3, 6, 6);
        continue;
      }
      context.globalAlpha = 1 - age / 0.22;
      for (let index = 0; index < 6; index++) {
        const angle = index * Math.PI / 3;
        context.fillRect(x + Math.cos(angle) * age * 130, y + Math.sin(angle) * age * 130, 4, 4);
      }
      context.globalAlpha = 1;
    }
    context.fillStyle = "#3cf2e0";
    context.fillRect(paddle - halfPaddle(), PADDLE_Y, halfPaddle() * 2, 12);
    context.fillStyle = "#fff3c4";
    if (!reducedMotion.matches && serve <= 0) {
      for (let index = 3; index > 0; index--) {
        context.globalAlpha = 0.26 / index;
        context.beginPath();
        context.arc(ballX - vx * index * 0.012, ballY - vy * index * 0.012, RADIUS - index, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    }
    context.beginPath();
    context.arc(ballX, ballY, RADIUS, 0, Math.PI * 2);
    context.fill();
    context.textAlign = "center";
    context.font = "bold 26px monospace";
    if (serve > 0 && !finished) context.fillText(`OLEADA ${stats.level}`, WIDTH / 2, 365);
    if (combo > 1) context.fillText(`COMBO ×${combo}`, WIDTH / 2, 42);
    context.font = "bold 16px monospace";
    const active = POWERS.filter((power) => effects[power] > 0).map((power) =>
      `${power === "wide" ? "Pala ancha" : "Pelota lenta"} ${Math.ceil(effects[power])} s`,
    );
    if (active.length) context.fillText(active.join(" · "), WIDTH / 2, 588);
  }

  function tick(now: number) {
    frame = null;
    if (paused || finished || disposed) return;
    remainder += previous === null ? 0 : Math.min((now - previous) / 1000, 0.05);
    previous = now;
    while (remainder >= STEP && !finished) {
      update();
      remainder -= STEP;
    }
    draw();
    if (!finished && !disposed && !paused) frame = requestAnimationFrame(tick);
  }

  function stop() {
    held.clear();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previous = null;
    remainder = 0;
  }

  draw();
  frame = requestAnimationFrame(tick);
  return {
    movePaddle,
    setDirection(direction: Direction, active: boolean) {
      if (!active) held.delete(direction);
      else if (!paused && !finished && !disposed) held.add(direction);
    },
    clearInput: () => held.clear(),
    setPaused(value: boolean) {
      if (paused === value || finished || disposed) return;
      paused = value;
      if (paused) stop();
      else frame = requestAnimationFrame(tick);
    },
    dispose() {
      disposed = true;
      stop();
    },
  };
}
