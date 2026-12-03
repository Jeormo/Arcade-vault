export const FOUNDRY_COLUMNS = 8;
export const FOUNDRY_ROWS = 16;
export const FOUNDRY_START = { score: 0, lines: 0, level: 1 };

const molds = [
  { color: "#ffc46b", shape: [[1, 1]] },
  { color: "#65e0cb", shape: [[1, 1, 1]] },
  { color: "#bda6ff", shape: [[1, 1], [1, 0]] },
  { color: "#ff858f", shape: [[1, 1, 1], [1, 0, 1]] },
  { color: "#8ebeff", shape: [[1, 1, 1], [0, 1, 0], [0, 1, 0]] },
];

export type FoundryAction = "left" | "right" | "rotate" | "down" | "drop";
export type FoundryStats = typeof FOUNDRY_START;
type Piece = (typeof molds)[number] & { x: number; y: number };

export function createFoundry() {
  const emptyRow = () => Array<string | null>(FOUNDRY_COLUMNS).fill(null);
  let board = Array.from({ length: FOUNDRY_ROWS }, emptyRow);
  let bag = [...molds];
  function drawPiece(): Piece {
    if (!bag.length) bag = [...molds];
    const [mold] = bag.splice(Math.floor(Math.random() * bag.length), 1);
    return { ...mold, x: Math.floor((FOUNDRY_COLUMNS - mold.shape[0].length) / 2), y: 0 };
  }

  let piece = drawPiece();
  let next = drawPiece();
  let stats = FOUNDRY_START;
  let streak = 0;
  let finished = false;
  let elapsed = 0;

  function fits({ shape, x, y }: Piece) {
    return shape.every((row, dy) => row.every((filled, dx) =>
      !filled || (x + dx >= 0 && x + dx < FOUNDRY_COLUMNS &&
        y + dy < FOUNDRY_ROWS && !board[y + dy][x + dx]),
    ));
  }

  function landing() {
    let y = piece.y;
    while (fits({ ...piece, y: y + 1 })) y++;
    return y;
  }

  function lock() {
    piece.shape.forEach((row, y) => row.forEach((filled, x) => {
      if (filled) board[piece.y + y][piece.x + x] = piece.color;
    }));
    const remaining = board.filter((row) => row.includes(null));
    const cleared = FOUNDRY_ROWS - remaining.length;
    streak = cleared ? streak + 1 : 0;
    const lines = stats.lines + cleared;
    stats = {
      score: Math.min(2_147_483_647, stats.score + cleared * (75 * cleared + 25 * streak) * stats.level),
      lines,
      level: 1 + Math.floor(lines / 6),
    };
    board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
    piece = next;
    next = drawPiece();
    elapsed = 0;
    finished = !fits(piece);
  }

  function stepDown() {
    const moved = { ...piece, y: piece.y + 1 };
    if (fits(moved)) piece = moved;
    else lock();
  }

  return {
    view: () => ({ board, piece, next, landing: finished ? piece.y : landing(), stats, finished }),
    tick(delta: number) {
      if (finished) return;
      elapsed += delta;
      if (elapsed < Math.max(130, 950 - (stats.level - 1) * 80)) return;
      elapsed = 0;
      stepDown();
    },
    act(action: FoundryAction) {
      if (finished) return;
      switch (action) {
        case "down":
          elapsed = 0;
          stepDown();
          break;
        case "drop":
          piece = { ...piece, y: landing() };
          lock();
          break;
        case "rotate": {
          const shape = piece.shape[0].map((_, x) => piece.shape.map((row) => row[x]).reverse());
          for (const offset of [0, -1, 1, -2, 2]) {
            const rotated = { ...piece, shape, x: piece.x + offset };
            if (!fits(rotated)) continue;
            piece = rotated;
            break;
          }
          break;
        }
        default: {
          const moved = { ...piece, x: piece.x + (action === "left" ? -1 : 1) };
          if (fits(moved)) piece = moved;
        }
      }
    },
  };
}
