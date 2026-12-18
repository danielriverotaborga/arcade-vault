"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import type {
  GameDefinition,
  GameEngine,
  GameStats,
} from "@/app/lib/games/types";
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));
interface Props {
  def: GameDefinition;
  paused: boolean;
  onStats: (stats: GameStats) => void; // solo cuando cambia algún valor
  endSignal: number; // cada incremento fuerza el game over (botón FIN)
}
export default function GameCanvas({ def, paused, onStats, endSignal }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Sobrevive a <Activity> (cacheComponents), igual que el estado del HUD.
  const engineRef = useRef<GameEngine>(null);
  const lastStatsRef = useRef<GameStats>(null);
  const handledEndRef = useRef(endSignal);
  const emitStats = useEffectEvent((stats: GameStats) => {
    const last = lastStatsRef.current;
    if (
      last &&
      last.score === stats.score &&
      last.lives === stats.lives &&
      last.level === stats.level &&
      last.over === stats.over
    )
      return;
    lastStatsRef.current = stats;
    onStats(stats);
  });
  const isPaused = useEffectEvent(() => paused);
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let cancelled = false;
    let frame = 0;
    let engine: GameEngine | null = null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!engine) return;
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (def.scrollKeys.includes(e.code)) e.preventDefault();
      if (!isPaused()) engine.keyDown(e.code);
    };
    // Sin filtros: soltar una tecla siempre debe liberarla.
    const onKeyUp = (e: KeyboardEvent) => engine?.keyUp(e.code);
    // Math.random solo en efectos (nunca en render) → sin hydration mismatch.
    // Motor async: no se dibuja ni se emiten stats hasta tenerlo.
    Promise.resolve(engineRef.current ?? def.create()).then((created) => {
      if (cancelled) return;
      engine = engineRef.current = created;
      let lastTime: number | null = null;
      frame = requestAnimationFrame(function loop(ts) {
        const dt =
          lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
        lastTime = ts;
        if (!isPaused()) created.update(dt);
        created.draw(ctx);
        emitStats(created.getStats());
        frame = requestAnimationFrame(loop);
      });
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      engine?.releaseKeys();
    };
  }, [def]);
  useEffect(() => {
    if (paused) engineRef.current?.releaseKeys();
  }, [paused]);
  useEffect(() => {
    if (endSignal === handledEndRef.current) return;
    handledEndRef.current = endSignal;
    engineRef.current?.end();
  }, [endSignal]);
  return (
    <canvas
      ref={canvasRef}
      width={def.width}
      height={def.height}
      className="absolute inset-0 block h-full w-full"
      aria-label={def.label}
    />
  );
}
