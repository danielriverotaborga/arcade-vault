import { notFound } from "next/navigation";
import GamePlayer from "@/app/components/GamePlayer";
import { getGame, getGames } from "@/app/data/games";

export async function generateStaticParams() {
  const games = await getGames();
  return games.map((g) => ({ id: g.id }));
}

// Bloquea la navegación (sin shell instantáneo) para que notFound() devuelva 404 real.
export const instant = false;

export default async function PlayPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
