export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type NeonColor = "cyan" | "magenta" | "yellow" | "green";

export interface Game {
  id: string; // slug: "bloque-buster"
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string; // clase CSS existente: "cover-bricks", ...
  color: NeonColor;
  best: number;
  plays: string; // "12.4K"
  playable: boolean; // tiene motor en app/lib/games/registry.ts
}

export interface ScoreEntry {
  rank: number;
  name: string;
  score: number;
  date: string; // "dd/mm/2026"
}

export interface ActivityEntry {
  player: string; // "NEONFOX"
  game: string; // "Caída"
  score: number; // 184220
  ago: string; // "hace 2 min"
  color: NeonColor;
}

export interface TopPlayer {
  rank: number; // 1..5
  player: string;
  score: number;
}
