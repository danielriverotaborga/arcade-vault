# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Arcade Vault: plataforma para jugar online y competir por puntos. Estado: scaffold inicial de Create Next App (solo `app/layout.tsx`, `app/page.tsx`, `app/globals.css`). README indica enfoque Spec Driven Design (`/spec`, `/spec-impl`), skills de `Klerith/fernando-skills`.

## Comandos

- `npm run dev` — dev server
- `npm run build` / `npm start`
- `npm run lint` — ESLint 10 (flat config `eslint.config.mjs`)
- No hay test runner configurado.

## Stack / config

- Next.js 16.5 (App Router, `app/`), React 19, TypeScript strict, alias `@/*` → raíz.
- **Next.js con breaking changes**: leer `node_modules/next/dist/docs/` antes de escribir código (ver AGENTS.md).
- `next.config.ts`: `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true` — Cache Components cambia semántica de caching/datos dinámicos; consultar docs.
- Tailwind 4 vía `@tailwindcss/turbopack` (regla de Turbopack para `*.css` en `next.config.ts`; no PostCSS). CSS entra con `@import "tailwindcss"` en `app/globals.css`.
- `AGENTS.md` lo reescribe `next dev`; incluye paso de feedback (`npx --no-install next internal agent-feedback-instructions`) antes de la respuesta final si hubo fricción con Next.
