"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Game } from "@/app/data/types";
import GameCanvas from "@/app/components/GameCanvas";
import { saveScore } from "@/app/games/actions";
import { games } from "@/app/lib/games/registry";
import type { GameStats } from "@/app/lib/games/types";

export default function GamePlayer({ game }: { game: Game }) {
  const [{ score, level }, setStats] = useState({ score: 0, level: 1 });
  // Placeholders simulan 3 vidas; en juegos reales el motor informa las suyas.
  const def = game.playable ? games[game.id] : undefined;
  const playable = !!def;
  const initialLives = playable ? null : 3;
  const [lives, setLives] = useState<number | null>(initialLives);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [name, setName] = useState("INVITADO");
  const [save, setSave] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const runRef = useRef(0); // partida actual
  const savingRef = useRef(-1); // partida con guardado enviado (anti doble clic)
  const [runKey, setRunKey] = useState(0); // remonta el canvas
  const [endSignal, setEndSignal] = useState(0); // botón FIN

  // Math.random solo dentro del intervalo (nunca en render) → sin hydration mismatch.
  useEffect(() => {
    if (playable || over || paused) return;
    const t = setInterval(() => {
      const inc = Math.floor(10 + Math.random() * 90);
      setStats((s) => {
        const next = s.score + inc;
        // el nivel sube al cruzar cada ~2500 puntos (igual que la plantilla)
        const up = next > 0 && next % 2500 < 100;
        return { score: next, level: up ? s.level + 1 : s.level };
      });
    }, 220);
    return () => clearInterval(t);
  }, [playable, over, paused]);

  // Atajos P/Escape y auto-pausa. Sin efecto tras el fin: Espacio debe reiniciar.
  useEffect(() => {
    if (!playable || over) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "KeyP" && e.code !== "Escape") return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement) return;
      setPaused((p) => !p);
    };
    const pause = () => setPaused(true);
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [playable, over]);

  const onStats = (stats: GameStats) => {
    setStats({ score: stats.score, level: stats.level });
    setLives(stats.lives);
    setOver(stats.over);
    // Reinicio con Espacio: la nueva partida se puede volver a guardar.
    if (!stats.over) resetSave();
  };

  // Una respuesta que llegue tras reiniciar no debe marcar la partida nueva.
  const resetSave = () => {
    runRef.current += 1;
    setSave("idle");
    setError(null);
  };

  const canSave = name.trim().length > 0 && score > 0;
  const submit = async () => {
    const run = runRef.current;
    if (!canSave || savingRef.current === run) return;
    savingRef.current = run;
    setSave("saving");
    setError(null);
    const result = await saveScore(game.id, name, score).catch(() => ({
      ok: false as const,
      error: "Sin conexión. Inténtalo de nuevo.",
    }));
    if (runRef.current !== run) return;
    if (result.ok) {
      setSave("saved");
    } else {
      savingRef.current = -1;
      setSave("idle");
      setError(result.error);
    }
  };

  const endGame = () => {
    setOver(true);
    setPaused(false);
    if (playable) setEndSignal((n) => n + 1);
  };
  const restart = () => {
    setStats({ score: 0, level: 1 });
    setLives(initialLives);
    setPaused(false);
    setOver(false);
    resetSave();
    setRunKey((k) => k + 1);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div className="flex flex-wrap gap-6">
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v text-(--ink)">{name}</div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(lives ?? 0).trim() || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            onClick={(e) => {
              // Sin foco, Espacio dispara en vez de volver a pulsar el botón.
              e.currentTarget.blur();
              setPaused((p) => !p);
            }}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button type="button" className="btn magenta" onClick={endGame}>
            FIN
          </button>
          <Link href={`/games/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {def ? (
            <GameCanvas
              key={runKey}
              def={def}
              paused={paused}
              onStats={onStats}
              endSignal={endSignal}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {playable && (
            <div className="hidden pointer-coarse:block">
              <div className="crt-content z-6 bg-black/75">
                <div className="pixel neon-yellow text-[16px]">
                  REQUIERE TECLADO
                </div>
              </div>
            </div>
          )}
          {paused && (
            <div className="crt-content z-5 bg-black/60">
              <div>
                <div className="pixel neon-yellow text-[22px]">EN PAUSA</div>
                <div className="mono mt-2.5 text-[11px] tracking-[0.16em] text-(--ink-dim)">
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {playable &&
              (save !== "saved" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                  }}
                >
                  <div className="input-row">
                    <input
                      value={name}
                      onChange={(e) =>
                        setName(e.target.value.toUpperCase().slice(0, 10))
                      }
                      placeholder="TUS INICIALES"
                      aria-label="Tus iniciales"
                      disabled={save === "saving"}
                    />
                    <button
                      type="submit"
                      className="btn yellow"
                      disabled={!canSave || save === "saving"}
                    >
                      {save === "saving"
                        ? "GUARDANDO…"
                        : error
                          ? "REINTENTAR"
                          : "GUARDAR PUNTUACIÓN"}
                    </button>
                  </div>
                  {error && (
                    <div className="save-error" role="alert">
                      {error}
                    </div>
                  )}
                </form>
              ) : (
                <div className="toast-saved" role="status">
                  ▸ PUNTUACIÓN GUARDADA_
                </div>
              ))}
            <div className="actions">
              <button type="button" className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/games" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
