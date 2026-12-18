# SPEC 06 — Tabla de juegos y leaderboard en Supabase

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 04, SPEC 05
> **Date:** 2026-12-17
> **Objective:** Mover el catálogo de juegos a Supabase y guardar las puntuaciones de ASTEROIDS en un leaderboard real visible en el detalle y en el salón.

## Scope

**In:**

- Tablas `games` y `scores` con RLS, creadas por migración versionada en `supabase/migrations/`.
- Seed de los 9 juegos actuales, en el mismo orden.
- `app/data/games.ts` lee de `games` (mismas firmas `getGames` / `getGame`; `CATS` se mantiene).
- `app/data/scores.ts` lee de `scores`; se eliminan `seededScores` y `PLAYERS`.
- `best` y `plays` calculados desde `scores`.
- Guardado desde el modal de fin de juego de ASTEROIDS, con iniciales anónimas, vía Server Action.
- Estados: guardando, guardado, error con reintento, leaderboard vacío.
- Detalle (top 10) y salón (top 12, podio con menos de 3 filas).

**Out of scope (para futuras specs):**

- Autenticación (incluida la anónima de Supabase).
- Anti-trampas: validación de partida en servidor, rate limiting, moderación de nombres.
- Guardar puntuaciones de los juegos con placeholder.
- Realtime.
- Datos mock de la home en `app/data/home.ts` (actividad, top jugadores).
- Panel para administrar juegos.

## Data model

```sql
create table public.games (
  id       text primary key,              -- slug: "asteroids"
  title    text not null,
  short    text not null,
  long     text not null,
  cat      text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover    text not null,                 -- clase CSS
  color    text not null check (color in ('cyan','magenta','yellow','green')),
  position int  not null unique,          -- orden del catálogo
  playable boolean not null default false  -- true solo en asteroids
);

create table public.scores (
  id         bigint generated always as identity primary key,
  game_id    text not null references public.games(id),
  name       text not null check (name = btrim(name) and char_length(name) between 1 and 10),
  score      int  not null check (score > 0 and score <= 1000000),
  created_at timestamptz not null default now()
);

create index on public.scores (game_id, score desc, created_at);
```

- Vista `games_with_stats` (`security_invoker = true`): columnas de `games` más `best` (`max(score)`, 0 si no hay) y `plays` (`count(*)` de puntuaciones guardadas).
- RLS: `select` público en ambas tablas. `insert` en `scores` para `anon` solo si el juego tiene `playable = true`; solo columnas `game_id`, `name`, `score`. Sin `update` ni `delete`.
- Tipo `Game`: `plays` sigue siendo `string`, formateado al leer (`"0"`, `"950"`, `"1.2K"`). `best` 0 se muestra como `—`.
- `ScoreEntry` sin cambios: `rank` según orden (`score desc, created_at asc`), `date` en `dd/mm/yyyy`.
- Server Action `saveScore(gameId: string, name: string, score: number): Promise<{ ok: true } | { ok: false; error: string }>` en `app/games/actions.ts`.

## Implementation plan

1. Migración: tablas, índice, vista, RLS, grants y seed de juegos en `supabase/migrations/`; aplicarla con el MCP de Supabase. Generar tipos en `app/lib/supabase/database.types.ts`. Verificar: 9 filas en `games`, `get_advisors` sin alertas de seguridad.
2. Catálogo desde BD: cliente público sin cookies (`app/lib/supabase/public.ts`) y reescritura de `app/data/games.ts` sobre `games_with_stats`, con caché etiquetada según Cache Components (leer `node_modules/next/dist/docs/` antes). Verificar: `/`, `/games`, detalle, reproductor y `/salon` se ven igual, salvo `best`/`plays`.
3. Lectura del leaderboard: reescribir `app/data/scores.ts`; estado vacío "SIN PUNTUACIONES" en detalle y salón; podio tolerante a 0–2 filas; keys de fila que admitan nombres repetidos. Verificar: vacío correcto y filas de prueba bien ordenadas (borrarlas después).
4. Guardado: `saveScore` (valida, recorta nombre, inserta, invalida las etiquetas de scores y juegos) y conexión en `GamePlayer`, con botón deshabilitado al enviar y mensaje de error. En los juegos placeholder el modal no ofrece guardar. Verificar partida completa → aparece en detalle y salón.
5. Verificar con Playwright (capturas en `.playwright-screenshots/`), `npm run lint` y `npm run build`.

UI nueva (vacío, error, guardando) diseñada con `/frontend-design`.

## Acceptance criteria

- [x] La migración está en el repo y `games` tiene 9 filas; solo `asteroids` con `playable = true`.
- [x] `app/data/games.ts` no contiene el array de juegos; no quedan referencias a `seededScores`.
- [x] `/games` muestra 9 tarjetas en el mismo orden y los filtros funcionan.
- [x] Cambiar un `title` en la BD se refleja tras revalidar o reconstruir, sin tocar código.
- [x] Guardar una puntuación de ASTEROIDS crea una fila y aparece al recargar detalle y salón.
- [x] Dos partidas con el mismo nombre generan dos filas, sin warnings de keys.
- [x] `best` y `plays` de ASTEROIDS coinciden con el máximo y el número de filas.
- [x] Juegos sin puntuaciones muestran "SIN PUNTUACIONES", `—` en mejor y `0` partidas.
- [x] Salón con 0, 1 y 2 filas no falla.
- [x] Con nombre vacío o puntuación 0 no se puede guardar.
- [x] Doble clic en GUARDAR crea una sola fila.
- [x] Si el guardado falla, el modal muestra error, permite reintentar y "JUGAR DE NUEVO" sigue funcionando.
- [x] Con la publishable key: `insert` en un juego no `playable`, `update` y `delete` son rechazados.
- [x] El modal de los juegos placeholder no ofrece guardar.
- [x] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** un solo spec; `scores` depende de `games`.
- **Yes:** catálogo en tabla Supabase. **No:** solo un listado visual.
- **Yes:** iniciales anónimas. **No:** anonymous auth ni auth previa.
- **Yes:** solo ASTEROIDS guarda. **No:** puntuaciones simuladas ni seed de datos falsos.
- **Yes:** `best`/`plays` calculados. **No:** columnas mock.
- **Yes:** una fila por partida. **No:** deduplicar por nombre.
- **Yes:** refresco al cargar página. **No:** Realtime.
- **Yes:** Server Action para guardar (permite invalidar caché); RLS y checks son la barrera real.
- **Yes:** cliente sin cookies para lecturas públicas; `cookies()` impide cachear y usarlo en `generateStaticParams`.

## Risks

| Riesgo                                                            | Mitigación                                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Puntuaciones falsificables con la publishable key                 | Aceptado; checks y RLS limitan rango y juego. Anti-trampas en spec futura |
| Nombres ofensivos o spam                                          | Aceptado; borrado manual desde Supabase                                   |
| El build depende de Supabase                                      | Fallar con error claro; no publicar catálogo vacío en silencio            |
| Proyecto pausado (timeout en `list_tables` al escribir este spec) | Comprobar y reactivar antes del paso 1                                    |
| Leaderboard obsoleto por caché                                    | Invalidar etiquetas en `saveScore`; verificar tras guardar                |
