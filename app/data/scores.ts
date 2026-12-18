import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "../lib/supabase/public";
import type { ScoreEntry } from "./types";

const fmtDate = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

export async function getScores(
  gameId: string,
  count: number,
): Promise<ScoreEntry[]> {
  "use cache";
  cacheTag("scores");
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("scores")
    .select("name, score, created_at")
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(count);

  if (error) {
    throw new Error(`No se pudo leer el leaderboard: ${error.message}`);
  }

  return data.map((r, i) => ({
    rank: i + 1,
    name: r.name,
    score: r.score,
    date: fmtDate.format(new Date(r.created_at)),
  }));
}
