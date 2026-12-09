import HallClient from "../components/HallClient";
import { getGames } from "../data/games";
import { getScores } from "../data/scores";
import type { ScoreEntry } from "../data/types";

export default async function SalonPage() {
  const games = await getGames();
  const entries = await Promise.all(
    games.map(
      async (g) => [g.id, await getScores(g.id, 12, "hall")] as const,
    ),
  );
  const scores: Record<string, ScoreEntry[]> = Object.fromEntries(entries);

  return <HallClient games={games} scores={scores} />;
}
