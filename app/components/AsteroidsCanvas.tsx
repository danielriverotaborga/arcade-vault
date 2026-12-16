"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import {
  createAsteroidsEngine,
  type AsteroidsEngine,
  type AsteroidsStats,
} from "@/app/lib/games/asteroids/engine";
const SCROLL_KEYS = [
  "Space",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
];
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));
interface Props {
  paused: boolean;
  onStats: (stats: AsteroidsStats) => void; // solo cuando cambia algún valor
  endSignal: number; // cada incremento fuerza el game over (botón FIN)
}
export default function AsteroidsCanvas({ paused, onStats, endSignal }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Sobrevive a <Activity> (cacheComponents), igual que el estado del HUD.
  const engineRef = useRef<AsteroidsEngine>(null);
  const lastStatsRef = useRef<AsteroidsStats>(null);
  const handledEndRef = useRef(endSignal);
  const emitStats = useEffectEvent((stats: AsteroidsStats) => {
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
    // Math.random solo en efectos (nunca en render) → sin hydration mismatch.
    const engine = (engineRef.current ??= createAsteroidsEngine());
    let lastTime: number | null = null;
    let frame = requestAnimationFrame(function loop(ts) {
      const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
      lastTime = ts;
      if (!isPaused()) engine.update(dt);
      engine.draw(ctx);
      emitStats(engine.getStats());
      frame = requestAnimationFrame(loop);
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (SCROLL_KEYS.includes(e.code)) e.preventDefault();
      if (!isPaused()) engine.keyDown(e.code);
    };
    // Sin filtros: soltar una tecla siempre debe liberarla.
    const onKeyUp = (e: KeyboardEvent) => engine.keyUp(e.code);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      engine.releaseKeys();
    };
  }, []);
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
      width={800}
      height={600}
      className="absolute inset-0 block h-full w-full"
      aria-label="Juego Asteroids"
    />
  );
}
