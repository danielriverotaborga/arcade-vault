import { createAsteroidsEngine } from "./asteroids/engine";
import { createTetrisEngine } from "./tetris/engine";
import type { GameDefinition } from "./types";
// id del catálogo → definición del juego jugable.
export const games: Record<string, GameDefinition> = {
  asteroids: {
    width: 800,
    height: 600,
    label: "Juego Asteroids",
    scrollKeys: ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
    create: createAsteroidsEngine,
  },
  tetris: {
    width: 800,
    height: 600,
    label: "Juego Tetris",
    scrollKeys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"],
    create: createTetrisEngine,
  },
};
