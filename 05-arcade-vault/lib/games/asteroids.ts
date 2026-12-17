import type { GameSkin } from "@/lib/game-skins";

export type AsteroidsAction = "left" | "right" | "thrust" | "fire";
export type AsteroidsStats = { score: number; lives: number; level: number };
type Position = { x: number; y: number };
type AsteroidsCallbacks = {
  onStats: (stats: AsteroidsStats) => void;
  onGameOver: (score: number) => void;
};
export const ASTEROIDS_WIDTH = 800;
export const ASTEROIDS_HEIGHT = 600;
export const ASTEROIDS_START: Readonly<AsteroidsStats> = {
  score: 0,
  lives: 3,
  level: 1,
};
const W = ASTEROIDS_WIDTH;
const H = ASTEROIDS_HEIGHT;
const wrap = (v: number, max: number) => ((v % max) + max) % max;
const dist = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_DURATION = 5;
const POWERUP_TTL = 12;
const TRIPLE_SPREAD = 0.18;
type AsteroidsPalette = {
  background: string;
  ship: string;
  shipFill: string | null;
  flame: string;
  rock: string;
  rockFill: string | null;
  rockDetail: string;
  shot: string;
  triple: string;
  shield: string;
  life: string;
  glow: number;
  lineWidth: number;
};
const PALETTES: Record<GameSkin, AsteroidsPalette> = {
  classic: {
    background: "#000",
    ship: "#fff",
    shipFill: null,
    flame: "rgba(255, 130, 0, 0.85)",
    rock: "#fff",
    rockFill: null,
    rockDetail: "#fff",
    shot: "#fff",
    triple: "#0ff",
    shield: "#9dff65",
    life: "#ff69bd",
    glow: 0,
    lineWidth: 1.5,
  },
  neon: {
    background: "#100b27",
    ship: "#9cfcff",
    shipFill: "#145864",
    flame: "#fa9fff",
    rock: "#ffa0e8",
    rockFill: "#381446",
    rockDetail: "#c664c2",
    shot: "#e6feff",
    triple: "#82efff",
    shield: "#abff95",
    life: "#fff39b",
    glow: 8,
    lineWidth: 2.5,
  },
  retro: {
    background: "#160e06",
    ship: "#fff2ae",
    shipFill: "#a16723",
    flame: "#ffb457",
    rock: "#ffac5f",
    rockFill: "#4b2818",
    rockDetail: "#a35a31",
    shot: "#fff2ae",
    triple: "#fff2ae",
    shield: "#c5ed9c",
    life: "#ffab96",
    glow: 0,
    lineWidth: 3,
  },
};

class Bullet {
  x: number;
  y: number;
  readonly vx: number;
  readonly vy: number;
  dead = false;
  readonly radius: number;
  ttl: number;
  constructor(x: number, y: number, angle: number) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl = 1.1;
    this.radius = 2;
  }
  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(ctx: CanvasRenderingContext2D, palette: AsteroidsPalette, skin: GameSkin) {
    ctx.fillStyle = palette.shot;
    if (skin === "retro") {
      ctx.fillRect(this.x - 2, this.y - 2, 4, 4);
      return;
    }
    ctx.beginPath();
    ctx.arc(this.x, this.y, skin === "neon" ? 3 : this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
const RADII = [0, 16, 30, 50]; // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32]; // velocidad base por tamaño
const POINTS = [0, 100, 50, 20]; // puntos por tamaño
class Asteroid {
  x: number;
  y: number;
  readonly vx: number;
  readonly vy: number;
  dead = false;
  readonly radius: number;
  readonly rotSpeed: number;
  rot: number;
  readonly verts: [number, number][] = [];
  readonly size: number;
  constructor(x: number, y: number, size = 3) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.radius = RADII[size];
    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);
    // Polígono irregular
    const n = randInt(8, 13);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }
  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }
  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }
  draw(ctx: CanvasRenderingContext2D, palette: AsteroidsPalette, skin: GameSkin) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = palette.rock;
    ctx.lineWidth = palette.lineWidth;
    ctx.lineJoin = skin === "retro" ? "bevel" : "round";
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    if (palette.rockFill) {
      ctx.fillStyle = palette.rockFill;
      ctx.fill();
    }
    ctx.shadowColor = palette.rock;
    ctx.shadowBlur = palette.glow;
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (skin === "neon") {
      const r = this.radius;
      ctx.strokeStyle = palette.rockDetail;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.12);
      ctx.lineTo(-r * 0.14, r * 0.28);
      ctx.lineTo(r * 0.32, r * 0.16);
      ctx.lineTo(r * 0.25, -r * 0.31);
      ctx.stroke();
    }
    if (skin === "retro") {
      const r = this.radius;
      ctx.fillStyle = palette.rockDetail;
      ctx.fillRect(-r * 0.35, -r * 0.32, r * 0.23, r * 0.18);
      ctx.fillRect(r * 0.13, -r * 0.03, r * 0.26, r * 0.21);
      ctx.fillRect(-r * 0.17, r * 0.21, r * 0.19, r * 0.15);
    }
    ctx.restore();
  }
}
const POWERUPS = {
  triple: "3x",
  shield: "ESC",
  life: "+1",
} as const;
type PowerUpKind = keyof typeof POWERUPS;
const MAX_DROPS_PER_LEVEL = 2;
const SHIELD_DURATION = 6;
class PowerUp {
  x: number;
  y: number;
  readonly vx: number;
  readonly vy: number;
  dead = false;
  readonly radius: number;
  ttl: number;
  readonly kind: PowerUpKind;
  constructor(x: number, y: number, kind: PowerUpKind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = 12;
    this.ttl = POWERUP_TTL;
  }
  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(ctx: CanvasRenderingContext2D, palette: AsteroidsPalette, elapsed: number, reducedMotion: boolean) {
    if (!reducedMotion && this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;
    const pulse = reducedMotion ? 1 : 0.85 + Math.sin(elapsed / 150) * 0.15;
    const color = palette[this.kind];
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const r = this.radius * pulse;
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = color;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(POWERUPS[this.kind], this.x, this.y);
  }
}
class Ship {
  x = W / 2;
  y = H / 2;
  angle = -Math.PI / 2;
  vx = 0;
  vy = 0;
  readonly radius = 12;
  thrusting = false;
  invincible = 3;
  shootCooldown = 0;
  tripleShot = 0;
  shield = 0;
  dead = false;
  reset() {
    this.x = W / 2;
    this.y = H / 2;
    this.angle = -Math.PI / 2;
    this.vx = 0;
    this.vy = 0;
    this.thrusting = false;
    this.invincible = 3;
    this.shootCooldown = 0;
    this.dead = false;
  }
  update(dt: number, held: ReadonlySet<AsteroidsAction>) {
    if (this.dead) return;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.tripleShot > 0) this.tripleShot -= dt;
    if (this.shield > 0) this.shield -= dt;
    const ROT = 3.5; // rad/s
    const THRUST = 260; // px/s²
    const DRAG = 0.987;
    if (held.has("left")) this.angle -= ROT * dt;
    if (held.has("right")) this.angle += ROT * dt;
    this.thrusting = held.has("thrust");
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }
    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }
  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      return [
        new Bullet(ox, oy, this.angle - TRIPLE_SPREAD),
        new Bullet(ox, oy, this.angle),
        new Bullet(ox, oy, this.angle + TRIPLE_SPREAD),
      ];
    }
    return [new Bullet(ox, oy, this.angle)];
  }
  draw(ctx: CanvasRenderingContext2D, palette: AsteroidsPalette, elapsed: number, reducedMotion: boolean) {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (!reducedMotion && this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0)
      return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = palette.ship;
    ctx.lineWidth = palette.lineWidth;
    ctx.lineJoin = "round";
    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo(20, 0); // nariz
    ctx.lineTo(-12, -9); // ala izquierda
    ctx.lineTo(-7, 0); // muesca trasera
    ctx.lineTo(-12, 9); // ala derecha
    ctx.closePath();
    if (palette.shipFill) {
      ctx.fillStyle = palette.shipFill;
      ctx.fill();
    }
    ctx.shadowColor = palette.ship;
    ctx.shadowBlur = palette.glow;
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (palette.shipFill) {
      ctx.fillStyle = palette.ship;
      ctx.fillRect(1, -2, 6, 4);
    }
    if (reducedMotion && this.invincible > 0) {
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Llama del propulsor
    if (this.thrusting) {
      const length = reducedMotion ? 10 : 10 + Math.sin(elapsed / 37) * 4;
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - length, 0);
      ctx.lineTo(-8, 4);
      ctx.strokeStyle = palette.flame;
      ctx.stroke();
    }
    ctx.restore();
  }
}
class Particle {
  x: number;
  y: number;
  readonly vx: number;
  readonly vy: number;
  dead = false;
  readonly life: number;
  ttl: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl = this.life;
  }
  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
  draw(ctx: CanvasRenderingContext2D, palette: AsteroidsPalette) {
    const alpha = this.ttl / this.life;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = palette.rock;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
export function createAsteroidsGame(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
  initialSkin: GameSkin = "classic",
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let { score, lives, level } = ASTEROIDS_START;
  let deadTimer = 0;
  let drops: PowerUpKind[] = [];
  let killsSinceSpawn = 0;
  let finished = false;
  let paused = false;
  let disposed = false;
  let fireQueued = false;
  let repeatFire = false;
  let skin = initialSkin;
  let reducedMotion = false;
  const held = new Set<AsteroidsAction>();
  function spawnAsteroids(count: number) {
    const SAFE_DIST = 130;
    for (let i = 0; i < count; i++) {
      let x, y;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }
  function nextLevel() {
    level++;
    bullets = [];
    particles = [];
    powerUps = [];
    drops = [];
    killsSinceSpawn = 0;
    ship.reset();
    spawnAsteroids(3 + level);
  }
  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }
  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    if (lives <= 0) {
      finished = true;
    } else {
      deadTimer = 2;
    }
  }
  function update(dt: number) {
    const shouldFire = fireQueued || repeatFire;
    fireQueued = false;
    if (ship.dead) {
      deadTimer -= dt;
      particles.forEach((p) => p.update(dt));
      particles = particles.filter((p) => !p.dead);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) ship.reset();
      return;
    }
    // Disparar
    if (shouldFire) {
      bullets.push(...ship.tryShoot());
    }
    ship.update(dt, held);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    particles.forEach((p) => p.update(dt));
    powerUps.forEach((p) => p.update(dt));
    bullets = bullets.filter((b) => !b.dead);
    particles = particles.filter((p) => !p.dead);
    powerUps = powerUps.filter((p) => !p.dead);
    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        switch (p.kind) {
          case "triple":
            ship.tripleShot = POWERUP_DURATION;
            break;
          case "shield":
            ship.shield = SHIELD_DURATION;
            break;
          case "life":
            lives++;
            break;
        }
      }
    }
    // Bala vs asteroide
    const newAsteroids = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newAsteroids.push(...a.split());
          if (drops.length < MAX_DROPS_PER_LEVEL) {
            killsSinceSpawn++;
            const guaranteed = killsSinceSpawn >= 5;
            if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
              const available = (Object.keys(POWERUPS) as PowerUpKind[]).filter(
                (kind) => !drops.includes(kind),
              );
              const kind = available[randInt(0, available.length - 1)];
              powerUps.push(new PowerUp(a.x, a.y, kind));
              drops.push(kind);
              killsSinceSpawn = 0;
            }
          }
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(newAsteroids);
    bullets = bullets.filter((b) => !b.dead);
    // Nave vs asteroide
    if (ship.invincible <= 0 && ship.shield <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }
    // Nivel completado
    if (asteroids.length === 0) nextLevel();
  }
  function draw(context: CanvasRenderingContext2D, elapsed: number) {
    const palette = PALETTES[skin];
    context.fillStyle = palette.background;
    context.fillRect(0, 0, W, H);
    if (skin === "neon") {
      // Campo fijo de estrellas, independiente del azar de la partida.
      for (let i = 0; i < 72; i++) {
        const size = i % 9 === 0 ? 2 : 1;
        context.fillStyle = size === 2 ? "#7763a0" : "#483863";
        context.fillRect((i * 137 + 29) % W, (i * i * 167 + 61) % H, size, size);
      }
    }
    if (skin === "retro") {
      context.fillStyle = "#322115";
      for (let x = 20; x < W; x += 40) {
        for (let y = 20; y < H; y += 40) context.fillRect(x, y, 2, 2);
      }
    }
    if (!reducedMotion) particles.forEach((particle) => particle.draw(context, palette));
    asteroids.forEach((asteroid) => asteroid.draw(context, palette, skin));
    for (const powerUp of powerUps) {
      if (!powerUp.dead) powerUp.draw(context, palette, elapsed, reducedMotion);
    }
    bullets.forEach((bullet) => bullet.draw(context, palette, skin));
    ship.draw(context, palette, elapsed, reducedMotion);
    if (ship.tripleShot > 0) {
      context.fillStyle = palette.triple;
      context.font = "15px monospace";
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      context.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 14, 26);
    }
    if (ship.shield > 0) {
      context.strokeStyle = palette.shield;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(ship.x, ship.y, 25, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = palette.shield;
      context.font = "15px monospace";
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      context.fillText(`ESCUDO  ${ship.shield.toFixed(1)}s`, 14, 48);
    }
  }
  let frame: number | null = null;
  let lastTime: number | null = null;
  let elapsed = 0;
  function loop(timestamp: number) {
    frame = null;
    if (disposed || paused || finished || !ctx) return;
    const dt =
      lastTime === null ? 0 : Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    elapsed += dt * 1000;
    const previousScore = score;
    const previousLives = lives;
    const previousLevel = level;
    update(dt);
    draw(ctx, elapsed);
    if (
      score !== previousScore ||
      lives !== previousLives ||
      level !== previousLevel
    )
      callbacks.onStats({ score, lives, level });
    if (finished) callbacks.onGameOver(score);
    else if (!disposed && !paused && frame === null)
      frame = requestAnimationFrame(loop);
  }
  function stopFrame() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastTime = null;
  }
  function clearInput() {
    held.clear();
    fireQueued = false;
    repeatFire = false;
  }
  canvas.width = W;
  canvas.height = H;
  spawnAsteroids(3 + level);
  draw(ctx, elapsed);
  frame = requestAnimationFrame(loop);
  return {
    setAction(action: AsteroidsAction, active: boolean, repeat = false) {
      if (disposed || paused || finished) return;
      if (action === "fire") repeatFire = active && repeat;
      if (active) {
        if (action === "fire" && !held.has(action)) fireQueued = true;
        held.add(action);
      } else {
        held.delete(action);
      }
    },
    clearInput,
    setSkin(nextSkin: GameSkin) {
      if (disposed || skin === nextSkin) return;
      skin = nextSkin;
      draw(ctx, elapsed);
    },
    setReducedMotion(nextReducedMotion: boolean) {
      if (disposed || reducedMotion === nextReducedMotion) return;
      reducedMotion = nextReducedMotion;
      draw(ctx, elapsed);
    },
    setPaused(nextPaused: boolean) {
      if (disposed || finished || paused === nextPaused) return;
      paused = nextPaused;
      clearInput();
      if (paused) stopFrame();
      else frame = requestAnimationFrame(loop);
    },
    dispose() {
      disposed = true;
      stopFrame();
      clearInput();
    },
  };
}
