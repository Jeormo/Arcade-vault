// Faro a Faro conserva el ID de catálogo «frogger».
export const COLS = 16;
export const ROWS = 14;
export const CELL = 40;
export const CANVAS_W = COLS * CELL;
export const CANVAS_H = ROWS * CELL;

export const ROW_LIGHTHOUSES = 0;
export const ROW_BAY_TOP = 1;
export const ROW_BAY_BOTTOM = 6;
export const ROW_BREAKWATER = 7;
export const ROW_DOCK_TOP = 8;
export const ROW_DOCK_BOTTOM = 12;
export const ROW_START = ROWS - 1;

// Primera columna de cada embarcadero de dos casillas.
export const LIGHTHOUSE_COLS = [1, 4, 7, 10, 13] as const;
export const LIGHTHOUSE_COUNT = LIGHTHOUSE_COLS.length;
export const JUMP_MS = 120;
export const INITIAL_TIME_MS = 15_000;
const MIN_TIME_MS = 12_000;
export const FARO_START = { score: 0, lives: 3, level: 1 };
export type FaroStats = typeof FARO_START;

export type Direction = "up" | "down" | "left" | "right";

type Position = { col: number; row: number };
type Spark = Position & {
  jump: { target: Position; elapsedMs: number } | null;
};

// Posición y ancho en casillas. Solo las boyas pueden sumergirse.
type Entity = { col: number; width: number } & (
  | { type: "crane" | "cart" | "pontoon" }
  | { type: "buoy"; cycleMs: number; submerged: boolean }
);

type Lane = {
  row: number;
  cellsPerSecond: number;
  dir: 1 | -1;
  entities: Entity[];
};

export type FaroState = {
  stats: FaroStats;
  spark: Spark;
  lanes: Lane[];
  litLighthouses: boolean[];
  scoredCells: Set<number>;
  loss: "machine" | "water" | "edge" | "lighthouse" | "timeout" | null;
  timeLimitMs: number;
  remainingMs: number;
  pendingDir: Direction | null;
};

export const BUOY_VISIBLE_MS = 3_000;
const BUOY_CYCLE_MS = BUOY_VISIBLE_MS + 1_500;

type LanePattern = {
  speedPxPer16Ms: number;
  columns: number[];
} & (
  | { type: "pontoon"; width: 2 | 3 | 4 }
  | { type: "buoy"; width: 2 | 3 }
  | { type: "crane"; width: 2 | 3 }
  | { type: "cart"; width: 1 | 2 }
);

// Un mismo ancho por carril mantiene los huecos al reaparecer por el otro borde.
const BAY: LanePattern[] = [
  { type: "pontoon", width: 4, speedPxPer16Ms: 1.5, columns: [0, 6, 11] },
  { type: "buoy", width: 3, speedPxPer16Ms: 2, columns: [1, 6, 11] },
  { type: "pontoon", width: 2, speedPxPer16Ms: 3, columns: [0, 4, 9, 13] },
  { type: "pontoon", width: 3, speedPxPer16Ms: 1, columns: [1, 5, 12] },
  { type: "buoy", width: 2, speedPxPer16Ms: 2.5, columns: [0, 4, 8, 13] },
  { type: "pontoon", width: 4, speedPxPer16Ms: 1.25, columns: [0, 5, 11] },
];

const DOCK: LanePattern[] = [
  { type: "cart", width: 1, speedPxPer16Ms: 4, columns: [1, 5, 9, 14] },
  { type: "crane", width: 3, speedPxPer16Ms: 1.5, columns: [2, 10] },
  { type: "cart", width: 2, speedPxPer16Ms: 3, columns: [0, 6, 12] },
  { type: "crane", width: 2, speedPxPer16Ms: 2.5, columns: [2, 7, 13] },
  { type: "cart", width: 1, speedPxPer16Ms: 2, columns: [1, 5, 11, 15] },
];

export function buildLanes(level: number): Lane[] {
  const speedScale = (1.15 ** (level - 1) * 1_000) / (16 * CELL);

  function buildLane(row: number, pattern: LanePattern): Lane {
    const { type, width, columns, speedPxPer16Ms } = pattern;
    const entities = columns.map((col, index): Entity => {
      if (type !== "buoy") return { type, col, width };
      // Escalonar las inmersiones para que siempre quede algún grupo a flote.
      const cycleMs = (index * BUOY_CYCLE_MS) / columns.length;
      return { type, col, width, cycleMs, submerged: cycleMs >= BUOY_VISIBLE_MS };
    });
    return { row, dir: row % 2 === 0 ? 1 : -1, cellsPerSecond: speedPxPer16Ms * speedScale, entities };
  }

  return [
    ...BAY.map((pattern, index) => buildLane(ROW_BAY_TOP + index, pattern)),
    ...DOCK.map((pattern, index) => buildLane(ROW_DOCK_TOP + index, pattern)),
  ];
}

function startingSpark(): Spark {
  return { col: Math.floor(COLS / 2), row: ROW_START, jump: null };
}

export function createFaroGame(): FaroState {
  return {
    stats: { ...FARO_START },
    spark: startingSpark(),
    lanes: buildLanes(FARO_START.level),
    litLighthouses: Array<boolean>(LIGHTHOUSE_COUNT).fill(false),
    scoredCells: new Set(),
    loss: null,
    timeLimitMs: INITIAL_TIME_MS,
    remainingMs: INITIAL_TIME_MS,
    pendingDir: null,
  };
}

const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;

function beginJump(game: FaroState) {
  const { spark, pendingDir } = game;
  if (spark.jump || !pendingDir) return;
  game.pendingDir = null;
  const [dx, dy] = offsets[pendingDir];
  const col = spark.col + dx;
  const row = spark.row + dy;
  if (col + 0.5 < 0 || col + 0.5 >= COLS || row < 0 || row >= ROWS) return;
  spark.jump = { target: { col, row }, elapsedMs: 0 };
}

function advanceLane(lane: Lane, elapsedMs: number) {
  const delta = (lane.cellsPerSecond * lane.dir * elapsedMs) / 1_000;
  for (const entity of lane.entities) {
    entity.col += delta;
    // Conservar el desplazamiento sobrante al cruzar un borde.
    const span = COLS + entity.width;
    if (entity.col >= COLS) entity.col -= span;
    if (entity.col <= -entity.width && lane.dir < 0) entity.col += span;
    if (entity.type === "buoy") {
      entity.cycleMs = (entity.cycleMs + elapsedMs) % BUOY_CYCLE_MS;
      entity.submerged = entity.cycleMs >= BUOY_VISIBLE_MS;
    }
  }
  return delta;
}

// La chispa puede quedar entre dos casillas al viajar sobre una plataforma.
function entityAt(lane: Lane, center: number) {
  return lane.entities.find(entity => center >= entity.col && center < entity.col + entity.width);
}

function getSupport(lane: Lane, center: number) {
  const entity = entityAt(lane, center);
  if (entity?.type === "pontoon" || (entity?.type === "buoy" && !entity.submerged)) return entity;
  return null;
}

function completeRound(game: FaroState) {
  game.stats.score += 200;
  game.stats.level++;
  game.litLighthouses.fill(false);
  game.scoredCells.clear();
  game.lanes = buildLanes(game.stats.level);
  // En dificultad intermedia se conserva el 85 % del margen sobre 12 s.
  const margin = (INITIAL_TIME_MS - MIN_TIME_MS) * 0.85 ** (game.stats.level - 1);
  game.timeLimitMs = MIN_TIME_MS + margin;
  game.remainingMs = game.timeLimitMs;
}

function checkPosition(game: FaroState, advanced: boolean) {
  const { spark, lanes, litLighthouses, scoredCells, stats } = game;
  const center = spark.col + 0.5;
  if (center < 0 || center >= COLS) {
    game.loss = "edge";
    return;
  }
  const lane = lanes.find(lane => lane.row === spark.row);
  if (lane && lane.row >= ROW_DOCK_TOP && entityAt(lane, center)) {
    game.loss = "machine";
    return;
  }
  if (lane && lane.row <= ROW_BAY_BOTTOM && !getSupport(lane, center)) {
    game.loss = "water";
    return;
  }
  if (spark.row === ROW_LIGHTHOUSES) {
    const index = LIGHTHOUSE_COLS.findIndex(col => center >= col && center < col + 2);
    if (index < 0 || litLighthouses[index]) {
      game.loss = "lighthouse";
      return;
    }
    litLighthouses[index] = true;
    stats.score += 50 + 10 * Math.ceil(game.remainingMs / 1_000);
  }
  const cell = spark.row * COLS + Math.floor(center);
  if (advanced && !scoredCells.has(cell)) {
    scoredCells.add(cell);
    stats.score += 10;
  }
  if (spark.row === ROW_LIGHTHOUSES) {
    game.spark = startingSpark();
    game.pendingDir = null;
    if (litLighthouses.every(Boolean)) completeRound(game);
  }
}

function loseLife(game: FaroState) {
  game.stats.lives--;
  game.pendingDir = null;
  if (game.stats.lives === 0) return;

  game.spark = startingSpark();
  game.remainingMs = game.timeLimitMs;
  game.loss = null;
}

export function advanceFaro(game: FaroState, elapsedMs: number) {
  if (game.stats.lives === 0) return;
  // Dividir el cuadro al aterrizar para que el salto dure exactamente 120 ms.
  while (elapsedMs > 0 && !game.loss) {
    const { spark } = game;
    beginJump(game);
    const { jump } = spark;
    const currentLane = jump ? undefined : game.lanes.find(lane => lane.row === spark.row);
    // Evitar que una máquina rápida atraviese la chispa entre dos cuadros.
    const maxStep = currentLane ? 500 / currentLane.cellsPerSecond : Infinity;
    const dt = Math.min(100, elapsedMs, game.remainingMs, maxStep, jump ? JUMP_MS - jump.elapsedMs : Infinity);
    for (const lane of game.lanes) {
      const riding = lane === currentLane && getSupport(lane, spark.col + 0.5);
      const delta = advanceLane(lane, dt);
      if (riding) spark.col += delta;
    }
    game.remainingMs -= dt;
    elapsedMs -= dt;
    if (game.remainingMs <= 0) {
      game.loss = "timeout";
      break;
    }
    let advanced = false;
    if (jump) {
      jump.elapsedMs += dt;
      if (jump.elapsedMs < JUMP_MS) continue;
      advanced = jump.target.row < spark.row;
      spark.col = jump.target.col;
      spark.row = jump.target.row;
      spark.jump = null;
    }
    checkPosition(game, advanced);
  }
  // Resolver una única pérdida aunque el cuadro abarque varios pasos.
  if (game.loss) loseLife(game);
}
