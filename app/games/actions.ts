"use server";

import { updateTag } from "next/cache";
import { createPublicClient } from "../lib/supabase/public";

export async function saveScore(
  gameId: string,
  name: string,
  score: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  // Los argumentos vienen del navegador: no fiarse de los tipos.
  const clean = typeof name === "string" ? name.trim() : "";
  if (clean.length < 1 || clean.length > 10) {
    return { ok: false, error: "Escribe entre 1 y 10 caracteres." };
  }
  if (!Number.isInteger(score) || score <= 0 || score > 1_000_000) {
    return { ok: false, error: "Puntuación no válida." };
  }

  // RLS solo admite inserts en juegos con playable = true.
  const { error } = await createPublicClient()
    .from("scores")
    .insert({ game_id: String(gameId), name: clean, score });

  if (error) {
    console.error("saveScore:", error.message);
    return { ok: false, error: "No se pudo guardar. Inténtalo de nuevo." };
  }

  updateTag("scores");
  updateTag("games");
  return { ok: true };
}
