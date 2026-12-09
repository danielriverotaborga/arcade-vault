"use client";

import { useMemo, useState } from "react";
import type { Category, Game } from "@/app/data/types";
import GameCard from "./GameCard";

type Filter = "TODOS" | Category;

export default function LibraryClient({
  games,
  cats,
}: {
  games: Game[];
  cats: Filter[];
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Filter>("TODOS");

  const filtered = useMemo(
    () =>
      games.filter(
        (g) =>
          (cat === "TODOS" || g.cat === cat) &&
          g.title.toLowerCase().includes(q.toLowerCase()),
      ),
    [games, q, cat],
  );

  return (
    <>
      <div className="av-filters">
        <div className="av-search">
          <span className="ico">⌕</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar un juego por nombre…"
          />
        </div>
        <div className="av-chips">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              className={"chip" + (cat === c ? " active" : "")}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="av-grid">
        {filtered.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full p-20 text-center text-(--ink-faint)">
            <div className="pixel mb-3 text-sm text-(--magenta)">
              NO HAY RESULTADOS
            </div>
            <div>Intenta otra búsqueda o categoría.</div>
          </div>
        )}
      </div>
    </>
  );
}
