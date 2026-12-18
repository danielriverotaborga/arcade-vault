# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Arcade Vault: plataforma para jugar online y competir por puntos. Estética arcade neón (tema en CSS vars de `app/globals.css`, fuentes pixel/mono). Enfoque Spec Driven Design (`/spec`, `/spec-impl`, skills de `Klerith/fernando-skills` en `.claude/skills/`).

### Estado (specs en `specs/`)

1. `01-mvp-pantallas-visuales` — pantallas base (home, biblioteca, detalle, salón, auth).
2. `02-homepage`
3. `03-about-contacto-resend` — formulario de contacto vía Resend (`app/about/actions.ts`).
4. `04-supabase-base` — clientes Supabase + auth.
5. `05-juego-asteroids` — juego jugable en canvas.
6. `06-leaderboard-y-tabla-juegos` — catálogo y scores en Supabase (implementado).
7. `07-juego-tetris` — segundo juego jugable (`tetris`) y registro genérico de juegos.

Cada spec nueva: `specs/NN-nombre.md`; commit por paso (`spec-NN-step-MM`).

## Comandos

- `npm run dev` / `npm run build` / `npm start`
- `npm run lint` — ESLint 10 (flat config `eslint.config.mjs`)
- `npm run format` — Prettier
- No hay test runner configurado.
- Hook PostToolUse (`.claude/hooks/format-lint.mjs`) formatea/lintea tras Write/Edit.

## Stack / config

- Next.js 16.5 (App Router, `app/`), React 19, TypeScript strict, alias `@/*` → raíz.
- **Next.js con breaking changes**: leer `node_modules/next/dist/docs/` antes de escribir código (ver AGENTS.md).
- `next.config.ts`: `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true` — Cache Components cambia semántica de caching/datos dinámicos; consultar docs.
- Se usa `proxy.ts` (reemplaza middleware): llama `updateSession` de `app/lib/supabase/proxy.ts` para refrescar sesión Supabase.
- Tailwind 4 vía `@tailwindcss/turbopack` (regla de Turbopack para `*.css` en `next.config.ts`; no PostCSS). CSS entra con `@import "tailwindcss"` en `app/globals.css`.
- `AGENTS.md` lo reescribe `next dev`; incluye paso de feedback (`npx --no-install next internal agent-feedback-instructions`) antes de la respuesta final si hubo fricción con Next.

## Estructura

- `app/page.tsx`, `about/`, `auth/`, `games/` (`[id]`, `[id]/jugar`, `actions.ts`), `salon/` — rutas.
- `app/components/` — UI (Nav, Footer, GameCard, GamePlayer, GameCanvas, AuthForm, ContactForm, HallClient, LibraryClient…).
- `app/data/` — acceso a datos: `games.ts` (`getGames`/`getGame`, `CATS`), `scores.ts`, `home.ts`, `types.ts`.
- `app/lib/supabase/` — `client.ts`, `server.ts`, `public.ts`, `proxy.ts`, `database.types.ts` (tipos generados).
- `app/lib/games/` — `types.ts` (`GameEngine`/`GameDefinition`), `registry.ts` (id → definición de juego jugable), `asteroids/engine.ts` y `tetris/engine.ts` (motores).
- `supabase/migrations/` — esquema versionado (`games`, `scores`, RLS).
- `references/` — material de referencia (juegos originales, templates JSX); no es código de la app.
- `demos/` — demos sueltas.

## Supabase

- Tablas `games` y `scores` con RLS. Cambios de esquema: migración en `supabase/migrations/` y regenerar `database.types.ts`.
- MCP de Supabase configurado en `.mcp.json`.

## Variables de entorno (`.env.local`, plantilla `.env.example`)

`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, `SUPABASE_DB_PASSWORD`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Nunca commitear valores.

## Skills

Usa siempre /frontend-design para diseñar la interfaz de usuario.

`/add-game <carpeta>` (`.claude/skills/add-game/`): analiza un juego de `references/started-games/` y genera la spec para integrarlo (catálogo Supabase, leaderboard, HUD/pausa/modal). Luego `/spec-impl`.
