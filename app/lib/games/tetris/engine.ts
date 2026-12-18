// Port de references/started-games/03-tetris/game.js, sin globals ni listeners.
import type { GameEngine, GameStats } from "../types";
const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
// Lienzo lógico 800×600: tablero centrado y panel a su derecha.
const W = 800;
const H = 600;
const BOARD_X = (W - COLS * BLOCK) / 2; // 250
const PANEL_X = 580;
const NEXT_Y = 330;
const NEXT_SIZE = 120;
const LINE_SCORES = [0, 100, 300, 500, 800];
// Paleta neón del tema (índice 1–8 = tipo de pieza).
const COLORS = [
  "",
  "#00f5ff", // I
  "#f5ff00", // O
  "#b45cff", // T
  "#00ff88", // S
  "#ff006e", // Z
  "#4d7cff", // J
  "#ff9500", // L
  "#c8d0e0", // N (tuerca)
];
type Shape = number[][];
const PIECES: Shape[] = [
  [],
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], // I
  [
    [2, 2],
    [2, 2],
  ], // O
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ], // T
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ], // S
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ], // Z
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ], // J
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ], // L
  [
    [8, 8, 8],
    [8, 0, 8],
    [8, 8, 8],
  ], // N (tuerca)
];
interface Piece {
  shape: Shape;
  x: number;
  y: number;
}
const rotateCW = (shape: Shape): Shape => {
  const rows = shape.length;
  const cols = shape[0].length;
  const result = Array.from({ length: cols }, () =>
    new Array<number>(rows).fill(0),
  );
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) result[c][rows - 1 - r] = shape[r][c];
  return result;
};
const createBoard = () =>
  Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
const randomPiece = (): Piece => {
  const type = Math.floor(Math.random() * 8) + 1;
  const shape = PIECES[type].map((row) => [...row]);
  return {
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
    y: 0,
  };
};
function drawBlock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  colorIndex: number,
  size: number,
  alpha = 1,
) {
  if (!colorIndex) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = COLORS[colorIndex];
  ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(px + 1, py + 1, size - 2, 4);
  ctx.globalAlpha = 1;
}
// ── Motor ────────────────────────────────────────────────────────────────────
export function createTetrisEngine(): GameEngine {
  const held = new Set<string>(); // teclas de un solo disparo, sin repetición
  let board = createBoard();
  let current: Piece = randomPiece();
  let next: Piece = randomPiece();
  let score = 0;
  let lines = 0;
  let level = 1;
  let lives = 1;
  let over = false;
  let dropAccum = 0; // segundos
  const dropInterval = () => Math.max(100, 1000 - (level - 1) * 90) / 1000;
  const collide = (shape: Shape, ox: number, oy: number) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = ox + c;
        const ny = oy + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
    }
    return false;
  };
  const ghostY = () => {
    let gy = current.y;
    while (!collide(current.shape, current.x, gy + 1)) gy++;
    return gy;
  };
  const endGame = () => {
    if (over) return;
    over = true;
    lives = 0;
  };
  const spawn = () => {
    current = next;
    next = randomPiece();
    if (collide(current.shape, current.x, current.y)) endGame();
  };
  const clearLines = () => {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((v) => v !== 0)) {
        board.splice(r, 1);
        board.unshift(new Array<number>(COLS).fill(0));
        cleared++;
        r++;
      }
    }
    if (cleared) {
      lines += cleared;
      score += (LINE_SCORES[cleared] || 0) * level;
      level = Math.floor(lines / 10) + 1;
    }
  };
  const lockPiece = () => {
    for (let r = 0; r < current.shape.length; r++)
      for (let c = 0; c < current.shape[r].length; c++)
        if (current.shape[r][c])
          board[current.y + r][current.x + c] = current.shape[r][c];
    clearLines();
    spawn();
  };
  const tryRotate = () => {
    const rotated = rotateCW(current.shape);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collide(rotated, current.x + kick, current.y)) {
        current.shape = rotated;
        current.x += kick;
        return;
      }
    }
  };
  const hardDrop = () => {
    const gy = ghostY();
    score += (gy - current.y) * 2;
    current.y = gy;
    lockPiece();
  };
  const softDrop = () => {
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      score += 1;
    } else {
      lockPiece();
    }
  };
  const reset = () => {
    board = createBoard();
    score = 0;
    lines = 0;
    level = 1;
    lives = 1;
    over = false;
    dropAccum = 0;
    current = randomPiece();
    next = randomPiece();
  };
  const text = (
    ctx: CanvasRenderingContext2D,
    str: string,
    x: number,
    y: number,
    font: string,
    color: string,
  ) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  };
  return {
    update(dt) {
      if (over) return;
      dropAccum += dt;
      if (dropAccum >= dropInterval()) {
        dropAccum = 0;
        if (!collide(current.shape, current.x, current.y + 1)) current.y++;
        else lockPiece();
      }
    },
    draw(ctx) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#07070f";
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      // Tablero
      ctx.fillStyle = "#0d0d1a";
      ctx.fillRect(BOARD_X, 0, COLS * BLOCK, ROWS * BLOCK);
      ctx.strokeStyle = "rgba(255,0,110,0.16)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let c = 1; c < COLS; c++) {
        ctx.moveTo(BOARD_X + c * BLOCK, 0);
        ctx.lineTo(BOARD_X + c * BLOCK, ROWS * BLOCK);
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.moveTo(BOARD_X, r * BLOCK);
        ctx.lineTo(BOARD_X + COLS * BLOCK, r * BLOCK);
      }
      ctx.stroke();
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          drawBlock(ctx, BOARD_X + c * BLOCK, r * BLOCK, board[r][c], BLOCK);
      // Fantasma y pieza actual
      const gy = ghostY();
      for (let r = 0; r < current.shape.length; r++)
        for (let c = 0; c < current.shape[r].length; c++)
          if (current.shape[r][c])
            drawBlock(
              ctx,
              BOARD_X + (current.x + c) * BLOCK,
              (gy + r) * BLOCK,
              current.shape[r][c],
              BLOCK,
              0.2,
            );
      ctx.shadowBlur = 12;
      for (let r = 0; r < current.shape.length; r++)
        for (let c = 0; c < current.shape[r].length; c++)
          if (current.shape[r][c]) {
            ctx.shadowColor = COLORS[current.shape[r][c]];
            drawBlock(
              ctx,
              BOARD_X + (current.x + c) * BLOCK,
              (current.y + r) * BLOCK,
              current.shape[r][c],
              BLOCK,
            );
          }
      ctx.shadowBlur = 0;
      // Marco del tablero
      ctx.strokeStyle = "#ff006e";
      ctx.lineWidth = 2;
      ctx.strokeRect(BOARD_X - 1, 0, COLS * BLOCK + 2, ROWS * BLOCK);
      if (over) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(BOARD_X, 0, COLS * BLOCK, ROWS * BLOCK);
        ctx.textAlign = "center";
        text(
          ctx,
          "GAME OVER",
          W / 2,
          H / 2 - 4,
          "bold 30px monospace",
          "#ff006e",
        );
        text(
          ctx,
          "ESPACIO PARA REINICIAR",
          W / 2,
          H / 2 + 24,
          "13px monospace",
          "#e0e0e0",
        );
        ctx.textAlign = "left";
      }
      // Panel: SCORE, LINES, LEVEL, VIDAS
      const stat = (label: string, value: string, y: number, color: string) => {
        text(ctx, label, PANEL_X, y, "bold 12px monospace", "#7a7a99");
        text(ctx, value, PANEL_X, y + 28, "bold 24px monospace", color);
      };
      stat("SCORE", score.toLocaleString("es-ES"), 40, "#00f5ff");
      stat("LINES", String(lines), 110, "#00f5ff");
      stat("LEVEL", String(level).padStart(2, "0"), 180, "#f5ff00");
      stat("VIDAS", lives > 0 ? "♥".repeat(lives) : "—", 250, "#ff006e");
      // NEXT
      text(ctx, "NEXT", PANEL_X, NEXT_Y - 10, "bold 12px monospace", "#7a7a99");
      ctx.fillStyle = "#0d0d1a";
      ctx.fillRect(PANEL_X, NEXT_Y, NEXT_SIZE, NEXT_SIZE);
      ctx.strokeStyle = "#2a2a3a";
      ctx.lineWidth = 1;
      ctx.strokeRect(PANEL_X + 0.5, NEXT_Y + 0.5, NEXT_SIZE - 1, NEXT_SIZE - 1);
      const shape = next.shape;
      const offX = Math.floor((4 - shape[0].length) / 2);
      const offY = Math.floor((4 - shape.length) / 2);
      for (let r = 0; r < shape.length; r++)
        for (let c = 0; c < shape[r].length; c++)
          drawBlock(
            ctx,
            PANEL_X + (offX + c) * BLOCK,
            NEXT_Y + (offY + r) * BLOCK,
            shape[r][c],
            BLOCK,
          );
      // Controles
      text(ctx, "CONTROLES", PANEL_X, 490, "bold 12px monospace", "#7a7a99");
      [
        "← →  mover",
        "↑ X  rotar",
        "↓    bajar",
        "ESP  caída",
        "P    pausa",
      ].forEach((line, i) =>
        text(ctx, line, PANEL_X, 512 + i * 16, "12px monospace", "#9a9ab5"),
      );
    },
    keyDown(code) {
      if (over) {
        // Sin repetición: mantener pulsada la tecla del último hard drop no reinicia.
        if ((code === "Space" || code === "Enter") && !held.has(code)) {
          held.add(code);
          reset();
        }
        return;
      }
      switch (code) {
        case "ArrowLeft":
          if (!collide(current.shape, current.x - 1, current.y)) current.x--;
          break;
        case "ArrowRight":
          if (!collide(current.shape, current.x + 1, current.y)) current.x++;
          break;
        case "ArrowDown":
          softDrop();
          break;
        case "ArrowUp":
        case "KeyX":
          tryRotate();
          break;
        case "Space":
          if (held.has(code)) break;
          held.add(code);
          hardDrop();
          break;
      }
    },
    keyUp(code) {
      held.delete(code);
    },
    releaseKeys() {
      held.clear();
    },
    end() {
      endGame();
    },
    getStats(): GameStats {
      return { score, level, lives, over };
    },
  };
}
