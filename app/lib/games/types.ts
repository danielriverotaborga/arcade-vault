export interface GameStats {
  score: number;
  level: number;
  lives: number | null; // null → HUD muestra "—"
  over: boolean;
}
export interface GameEngine {
  update(dt: number): void; // segundos, máx. 0.05
  draw(ctx: CanvasRenderingContext2D): void;
  keyDown(code: string): void; // e.code; Espacio en game over puede reiniciar
  keyUp(code: string): void;
  releaseKeys(): void; // evita teclas pegadas al pausar/desmontar
  end(): void; // fuerza game over (botón FIN)
  getStats(): GameStats;
}
export interface GameDefinition {
  width: number; // resolución lógica
  height: number;
  label: string; // aria-label del canvas
  scrollKeys: string[]; // códigos con preventDefault
  create(): GameEngine | Promise<GameEngine>; // async si precarga assets
}
