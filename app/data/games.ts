import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "../lib/supabase/public";
import type { Category, Game, NeonColor } from "./types";

export const CATS: ("TODOS" | Category)[] = [
  "TODOS",
  "ARCADE",
  "PUZZLE",
  "SHOOTER",
  "VERSUS",
];

const formatPlays = (n: number) =>
  n < 1000 ? String(n) : `${(n / 1000).toFixed(1)}K`;

export async function getGames(): Promise<Game[]> {
  "use cache";
  cacheTag("games");
  cacheLife("minutes");

  const { data, error } = await createPublicClient()
    .from("games_with_stats")
    .select("*")
    .order("position");

  // Mejor romper el build que publicar un catálogo vacío.
  if (error) throw new Error(`No se pudo leer el catálogo: ${error.message}`);
  if (!data.length) throw new Error("El catálogo de juegos está vacío.");

  // Los tipos de una vista salen todos nullable; las columnas base son NOT NULL.
  return data.map((g) => ({
    id: g.id!,
    title: g.title!,
    short: g.short!,
    long: g.long!,
    cat: g.cat as Category,
    cover: g.cover!,
    color: g.color as NeonColor,
    best: g.best!,
    plays: formatPlays(g.plays!),
    playable: g.playable!,
  }));
}

export async function getGame(id: string): Promise<Game | undefined> {
  return (await getGames()).find((g) => g.id === id);
}
