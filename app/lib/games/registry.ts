import { createAsteroidsEngine } from "./asteroids/engine";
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
};
