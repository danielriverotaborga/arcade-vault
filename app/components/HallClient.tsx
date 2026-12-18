"use client";

import Link from "next/link";
import { useState } from "react";
import type { Game, ScoreEntry } from "@/app/data/types";

const fmt = (n: number) => n.toLocaleString("es-ES");

// Orden visual: plata, oro, bronce.
const PODIUM = [
  { place: 2, medal: "silver" },
  { place: 1, medal: "gold" },
  { place: 3, medal: "bronze" },
];

export default function HallClient({
  games,
  scores,
}: {
  games: Game[];
  scores: Record<string, ScoreEntry[]>;
}) {
  const [tab, setTab] = useState(games[0].id);
  const rows = scores[tab];

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel text-[10px]">
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs">
        {games.map((g) => (
          <button
            key={g.id}
            type="button"
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      <div className="podium">
        {PODIUM.map(({ place, medal }) => {
          const r = rows[place - 1];
          const champion = place === 1;
          return (
            <div
              key={place}
              className={`podium-slot ${medal}` + (r ? "" : " vacant")}
            >
              {champion && (
                <div className="pixel text-[9px] tracking-[0.18em] text-(--gold)">
                  CAMPEÓN
                </div>
              )}
              <div className={"rank-num" + (champion ? " mt-1 text-4xl" : "")}>
                {String(place).padStart(2, "0")}
              </div>
              <div className="name">{r?.name ?? "---"}</div>
              <div className={"score" + (champion ? " text-[20px]" : "")}>
                {r ? fmt(r.score) : "—"}
              </div>
              <div className="date">{r?.date ?? "--/--/----"}</div>
            </div>
          );
        })}
      </div>

      <div className="hall-table">
        <div className="th">
          <div>RANGO</div>
          <div>JUGADOR</div>
          <div>PUNTUACIÓN</div>
          <div>FECHA</div>
        </div>
        {rows.length === 0 && (
          <div className="lb-empty">SIN PUNTUACIONES</div>
        )}
        {rows.map((r, i) => (
          <div
            key={`${tab}-${r.rank}`}
            className={
              "tr" +
              (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")
            }
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
            <div className="pl">{r.name}</div>
            <div className="sc">{fmt(r.score)}</div>
            <div className="dt">{r.date}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link href="/games" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
