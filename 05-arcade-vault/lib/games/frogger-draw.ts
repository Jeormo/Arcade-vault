import type { GameSkin } from "../game-skins";
import {
  BUOY_VISIBLE_MS, CANVAS_H, CANVAS_W, CELL, FARO_START, JUMP_MS, LIGHTHOUSE_COLS,
  ROW_BAY_TOP, ROW_BREAKWATER, ROW_DOCK_TOP, ROW_START, type FaroState,
} from "./frogger";

type Context = CanvasRenderingContext2D;
const ink = "#081127";

const palettes = {
  classic: {
    sea: ["#083f63", "#075072"], wave: ["#187295", "#36a3ba"],
    dock: ["#171831", "#201d38"], lane: "#52506b", rivet: "#32304e",
    quay: ["#173c48", "#285663", "#63cfc1", "#68b4ae"],
    deck: ["#8b472d", "#ed9952", "#ffc079", "#ffe2a1", "#bb643d"],
    buoy: "#43e5da", warning: "#ff7262", underwater: "#4692ac",
    crane: "#ffac37", cart: "#ff547b", stripe: "#ffcf59", glass: "#70dcff",
    spark: "#c2ff48", tower: "#ff6070", light: "#ffcc6a", platform: "#344164", lit: "#477832",
  },
  neon: {
    sea: ["#091344", "#0b1c52"], wave: ["#184291", "#3279bf"],
    dock: ["#1a0a32", "#110921"], lane: "#773bbd", rivet: "#482375",
    quay: ["#101431", "#1b164e", "#b37cff", "#8979ff"],
    deck: ["#12ecee", "#073565", "#085381", "#a8ffff", "#0bdce8"],
    buoy: "#34ffca", warning: "#ff375b", underwater: "#3682ac",
    crane: "#ff6858", cart: "#ff24ab", stripe: "#ff9447", glass: "#ffdbff",
    spark: "#fcff50", tower: "#ffa4ff", light: "#38f9ff", platform: "#252166", lit: "#68532d",
  },
  retro: {
    sea: ["#24616a", "#1c4953"], wave: ["#438784", "#7fb999"],
    dock: ["#482537", "#371c32"], lane: "#ac6e54", rivet: "#743f43",
    quay: ["#542d3e", "#8f584c", "#ffd381", "#f2aa63"],
    deck: ["#733747", "#e7a961", "#ffdf9d", "#fff2be", "#8f584c"],
    buoy: "#9ce4ac", warning: "#ff683d", underwater: "#64aa99",
    crane: "#fa7749", cart: "#ff4f43", stripe: "#ffda85", glass: "#ffedbd",
    spark: "#fff38b", tower: "#ef6437", light: "#ff975a", platform: "#763e44", lit: "#936138",
  },
} as const satisfies Record<GameSkin, object>;
type Palette = (typeof palettes)[GameSkin];

function rect(ctx: Context, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function diamond(ctx: Context, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.fill();
}

function drawHarbour(ctx: Context, p: Palette) {
  rect(ctx, ink, 0, 0, CANVAS_W, CANVAS_H);
  for (let row = ROW_BAY_TOP; row < ROW_BREAKWATER; row++) {
    const y = row * CELL;
    rect(ctx, p.sea[row % 2], 0, y, CANVAS_W, CELL);
    if (p === palettes.neon) {
      rect(ctx, p.wave[0], 0, y, CANVAS_W, 1);
      for (let x = CELL; x < CANVAS_W; x += CELL) rect(ctx, p.wave[0], x, y, 1, CELL);
    }
  }
  for (let row = ROW_DOCK_TOP; row < ROW_START; row++) {
    const y = row * CELL;
    rect(ctx, p.dock[row % 2], 0, y, CANVAS_W, CELL);
    for (let x = 0; x < CANVAS_W; x += CELL) {
      rect(ctx, p.lane, x + 10, y, 20, 2);
      rect(ctx, p.rivet, x + 19, y + 19, 3, 3);
      if (p === palettes.retro) {
        for (let dx = 0; dx < CELL; dx += 8) {
          rect(ctx, p.rivet, x + dx, y + 4, 4, 3);
          rect(ctx, p.rivet, x + dx + 4, y + 7, 4, 3);
        }
      }
    }
  }
  for (const row of [ROW_BREAKWATER, ROW_START]) {
    const y = row * CELL;
    rect(ctx, p.quay[0], 0, y, CANVAS_W, CELL);
    for (let x = 0; x < CANVAS_W; x += CELL) {
      rect(ctx, p.quay[1], x + 1, y + 4, 38, 31);
      rect(ctx, p.quay[2], x + 1, y + 3, 38, 2);
      rect(ctx, "#153344", x + 5, y + 30, 3, 3);
      rect(ctx, "#153344", x + 32, y + 30, 3, 3);
      for (let i = 0; i < 4; i++) {
        rect(ctx, p.quay[3], x + 18 - i * 2, y + 13 + i * 2, 4, 4);
        rect(ctx, p.quay[3], x + 18 + i * 2, y + 13 + i * 2, 4, 4);
      }
    }
  }
}

function drawWaves(ctx: Context, time: number, p: Palette) {
  for (let row = ROW_BAY_TOP; row < ROW_BREAKWATER; row++) {
    for (let i = 0; i < 26; i++) {
      const x = (i * 83 + row * 47 + Math.round(5 * Math.sin(time / 550 + i))) % CANVAS_W;
      const waveY = row * CELL + 4 + (i * 17 + row * 7) % 32;
      rect(ctx, p.wave[0], x, waveY, 14, 2);
      rect(ctx, p.wave[1], x + 9, waveY - 2, 7, 2);
    }
  }
}

export function createFaroPainter(ctx: Context) {
  const background = ctx.canvas.ownerDocument.createElement("canvas");
  background.width = CANVAS_W;
  background.height = CANVAS_H;
  const backgroundContext = background.getContext("2d");
  let paintedSkin: GameSkin | undefined;

  return (game: FaroState, skin: GameSkin, reducedMotion: boolean) => {
    const palette = palettes[skin];
    if (backgroundContext) {
      if (paintedSkin !== skin) {
        drawHarbour(backgroundContext, palette);
        paintedSkin = skin;
      }
      ctx.drawImage(background, 0, 0);
    } else {
      drawHarbour(ctx, palette);
    }
    drawFaro(ctx, game, skin, reducedMotion);
  };
}

function drawPontoon(ctx: Context, width: number, p: Palette) {
  const [base, plank, alternate, highlight, nail] = p.deck;
  rect(ctx, ink, 0, 4, width, 33);
  rect(ctx, base, 2, 6, width - 4, 28);
  for (let x = 3; x < width - 4; x += 10) {
    rect(ctx, x % 20 === 3 ? plank : alternate, x, 7, 8, 22);
    rect(ctx, highlight, x, 7, 8, 3);
    rect(ctx, nail, x + 2, 23, 3, 3);
  }
  for (const x of [9, width - 15]) {
    rect(ctx, "#29354a", x, 4, 6, 31);
    rect(ctx, "#a6d8da", x, 6, 6, 6);
  }
  rect(ctx, "#71d3dd", 5, 37, width - 10, 1);
}

function drawBuoys(ctx: Context, width: number, submerged: boolean, warning: boolean, p: Palette) {
  rect(ctx, "#58aac4", 10, 19, width - 20, 2);
  for (let x = CELL / 2; x < width; x += CELL) {
    ctx.beginPath();
    if (p === palettes.retro) ctx.roundRect(x - 14, 6, 28, 28, 4);
    else ctx.arc(x, 20, 15, 0, Math.PI * 2);
    ctx.strokeStyle = submerged ? p.underwater : ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (submerged) {
      rect(ctx, "#69c6da", x - 5, 16, 4, 4);
      rect(ctx, "#69c6da", x + 2, 10, 3, 3);
      continue;
    }
    ctx.fillStyle = warning ? p.warning : p.buoy;
    ctx.fill();
    rect(ctx, "#e4ffff", x - 14, 17, 28, 6);
    diamond(ctx, x, 20, 11, "#13435c");
    if (warning) {
      rect(ctx, "#ffdc63", x - 2, 13, 4, 8);
      rect(ctx, "#ffdc63", x - 2, 23, 4, 3);
    } else {
      diamond(ctx, x, 20, 5, "#a5ffed");
    }
  }
}

function drawMachine(ctx: Context, w: number, crane: boolean, p: Palette) {
  const paint = crane ? p.crane : p.cart;
  rect(ctx, "#090b1c", 1, 5, w - 2, 30);
  for (const x of [6, w - 16]) {
    rect(ctx, "#080c1c", x, 2, 10, 36);
    rect(ctx, "#61718a", x + 2, 3, 6, 3);
  }
  rect(ctx, paint, 3, 7, w - 6, 23);
  rect(ctx, "#ffde9b", 4, 7, w - 8, 3);
  rect(ctx, "#9a3750", 3, 29, w - 6, 4);
  rect(ctx, ink, w - 24, 11, 15, 16);
  rect(ctx, p.glass, w - 20, 13, 9, 9);
  rect(ctx, "#fffed2", w - 5, 12, 4, 5);
  rect(ctx, "#fffed2", w - 5, 22, 4, 5);
  if (crane) {
    rect(ctx, "#5c3444", 7, 12, w - 34, 14);
    for (let x = 8; x < w - 36; x += 12) {
      for (let i = 0; i < 6; i++) rect(ctx, p.stripe, x + i, 13 + 2 * i, 5, 2);
    }
    rect(ctx, "#ffe799", 6, 10, 4, 19);
  } else {
    for (let x = 6; x < w - 28; x += 7) rect(ctx, "#ab2352", x, 13, 4, 12);
  }
  if (p === palettes.neon) {
    ctx.shadowColor = paint;
    ctx.shadowBlur = 5;
    rect(ctx, paint, 0, 31, w, 3);
    rect(ctx, "#fff0eb", 1, 31, w - 2, 1);
  }
}

function drawHud(ctx: Context, game: FaroState, p: Palette) {
  for (const [i, col] of LIGHTHOUSE_COLS.entries()) {
    const x = (col + 1) * CELL;
    const lit = game.litLighthouses[i];
    const light = lit ? p.spark : p.light;
    rect(ctx, lit ? p.lit : p.platform, x - 39, 26, 78, 13);
    rect(ctx, light, x - 39, 37, 78, 3);
    rect(ctx, "#eff9ff", x - 6, 27, 12, 10);
    rect(ctx, p.tower, x - 6, 29, 12, 4);
    rect(ctx, "#eff9ff", x - 8, 34, 16, 3);
    rect(ctx, light, x - 4, 21, 8, 5);
    rect(ctx, ink, x - 8, 26, 16, 2);
    rect(ctx, p.tower, x - 7, 19, 14, 2);
    rect(ctx, p.tower, x - 4, 17, 8, 2);
    for (const side of [-1, 1]) {
      if (lit) {
        ctx.fillStyle = p.spark;
        ctx.beginPath();
        ctx.moveTo(x, 23);
        ctx.lineTo(x + side * 38, 17);
        ctx.lineTo(x + side * 38, 26);
        ctx.fill();
      }
      diamond(ctx, x + side * 25, 31, 4, light);
    }
  }
  const fraction = game.remainingMs / game.timeLimitMs;
  const color = fraction > 0.5 ? "#c2ff48" : fraction > 0.2 ? "#ffcd52" : "#ff5264";
  ctx.font = "bold 16px monospace";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(game.stats.score).padStart(6, "0"), 24, 14);
  ctx.fillText("NIVEL " + game.stats.level, 280, 14);
  ctx.fillText(Math.ceil(game.remainingMs / 1000) + " s", 493, 14);
  rect(ctx, "#263951", 374, 6, 110, 6);
  rect(ctx, color, 374, 6, 110 * fraction, 6);
  ctx.fillStyle = "#7adfeb";
  ctx.fillText("FAROS " + game.litLighthouses.filter(Boolean).length + "/" + LIGHTHOUSE_COLS.length, 134, 14);
  for (let i = 0; i < FARO_START.lives; i++) {
    diamond(ctx, 566 + i * 21, 10, 8, i < game.stats.lives ? p.spark : "#32405a");
  }
}

function drawFaro(ctx: Context, game: FaroState, skin: GameSkin, reducedMotion: boolean) {
  const p = palettes[skin];
  const time = reducedMotion ? 0 : game.timeLimitMs - game.remainingMs;
  drawWaves(ctx, time, p);
  drawHud(ctx, game, p);
  for (const lane of game.lanes) {
    for (const entity of lane.entities) {
      const width = entity.width * CELL;
      ctx.save();
      ctx.translate(Math.round(entity.col * CELL) + (lane.dir < 0 ? width : 0), lane.row * CELL);
      ctx.scale(lane.dir, 1);
      if (entity.type === "pontoon") drawPontoon(ctx, width, p);
      else if (entity.type === "buoy") drawBuoys(ctx, width, entity.submerged, entity.cycleMs >= BUOY_VISIBLE_MS - 650, p);
      else drawMachine(ctx, width, entity.type === "crane", p);
      ctx.restore();
    }
  }

  const { col, row, jump } = game.spark;
  const t = jump ? jump.elapsedMs / JUMP_MS : 0;
  const x = Math.round((col + 0.5 + (jump ? (jump.target.col - col) * t : 0)) * CELL);
  const y = Math.round((row + 0.5 + (jump ? (jump.target.row - row) * t : 0)) * CELL);
  const lift = reducedMotion ? 0 : Math.round(Math.sin(t * Math.PI) * 9);
  rect(ctx, "#06132599", x - 10, y + 11, 20, 5);
  ctx.save();
  ctx.translate(x, y - lift);
  if (skin === "retro") {
    for (let i = -4; i <= 4; i++) {
      const half = 18 - 3 * Math.abs(i);
      rect(ctx, ink, -half, 4 * i - 2, half * 2, 4);
      if (i > -4 && i < 4) rect(ctx, p.spark, 4 - half, 4 * i - 2, 2 * half - 8, 4);
    }
    rect(ctx, "#ffffff", -4, -10, 8, 4);
  } else {
    ctx.shadowColor = p.spark;
    ctx.shadowBlur = 9 + 3 * Math.sin(time / 155);
    if (skin === "neon") diamond(ctx, 0, 0, 20, "#ffffff");
    diamond(ctx, 0, 0, 18, ink);
    ctx.shadowBlur = 0;
    diamond(ctx, 0, 0, 15, p.spark);
    diamond(ctx, 0, -4, 9, "#fbffd3");
  }
  rect(ctx, ink, -6, -3, 4, 7);
  rect(ctx, ink, 2, -3, 4, 7);
  ctx.restore();
}
