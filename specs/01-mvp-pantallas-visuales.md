# SPEC 01 — MVP visual de Arcade Vault (todas las pantallas)

> **Status:** Implementado
> **Depends on:** ninguna
> **Date:** 2026-12-07
> **Objective:** Portar a Next.js (App Router, Tailwind 4, datos mock en `app/data`) las 5 pantallas de `references/templates/` (biblioteca, detalle, reproductor placeholder, auth, salón de la fama) con nav y footer compartidos, sin implementar ningún juego.

## Scope

**In:**

- Rutas reales del App Router (reemplazan el hash-routing de la plantilla):
  - `/` → Biblioteca (hero, búsqueda, chips de categoría, grid de tarjetas con tilt).
  - `/juegos/[id]` → Detalle (portada, tags, stats, leaderboard top 10).
  - `/juegos/[id]/jugar` → Reproductor placeholder (copia fiel de `reproductor.jsx`: HUD, score simulado por intervalo, pausa, "FIN", modal fin de juego, CRT con arena decorativa).
  - `/auth` → Login / Crear cuenta (tabs, campos, invitado, botones sociales).
  - `/salon` → Salón de la Fama (tabs por juego, podio, tabla).
- Nav (con panel móvil/hamburguesa y contador de créditos) y footer en `app/layout.tsx`.
- Estilos: `app/globals.css` ya contiene los estilos migrados (clases `av-*`, variables neón); se reutilizan y solo se tocan si falta algo. Todo lo nuevo (layout, espaciados, componentes sin clase previa) en utilidades Tailwind.
- Datos mock en `app/data/` (futuro reemplazo por DB), tipados en TypeScript.
- Estados vacíos de la plantilla (búsqueda sin resultados) y `notFound()` para `id` inexistente.

**Out of scope (para futuras specs):**

- Cualquier juego real (el reproductor es solo placeholder).
- Auth real, sesiones, cookies, OAuth (Google/GitHub son botones inertes).
- Backend / base de datos / server actions / API routes.
- Persistir puntuaciones (ni localStorage ni servidor).
- Tests automatizados (no hay runner configurado).
- i18n (solo español).

## Data model

Archivos en `app/data/`:

```ts
// app/data/types.ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type NeonColor = "cyan" | "magenta" | "yellow" | "green";

export interface Game {
  id: string;        // slug: "bloque-buster"
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;     // clase CSS existente: "cover-bricks", ...
  color: NeonColor;
  best: number;
  plays: string;     // "12.4K"
}

export interface ScoreEntry {
  rank: number;
  name: string;
  score: number;
  date: string;      // "dd/mm/2026"
}
```

- `app/data/games.ts`: array `GAMES` (los 8 juegos de `data.jsx`), `CATS = ["TODOS", ...]`, y `getGames()` / `getGame(id)` **async**.
- `app/data/scores.ts`: `PLAYERS`, generador determinista `seededScores(seed, count)` portado de la plantilla, y `getScores(gameId, count)` **async**. Mismo seed que la plantilla para mismos resultados visuales.
- Convención: toda lectura de datos pasa por las funciones async para poder cambiarlas por DB sin tocar las páginas.
- Sin sesión: la fila "tu mejor marca" del salón no se muestra.

## Implementation plan

1. Crear `app/data/types.ts`, `games.ts`, `scores.ts` con datos y funciones async. Verificar: `npm run lint` y `tsc` sin errores.
2. Crear componentes compartidos `app/components/Nav.tsx` (client, estado del panel móvil, link activo con `usePathname`) y `Footer.tsx`; integrarlos en `app/layout.tsx` dentro de `<main className="av-main">`. Verificar: `/` muestra nav+footer, hamburguesa abre/cierra panel.
3. Biblioteca (`app/page.tsx`): hero + `LibraryClient` (client: búsqueda, chips, estado vacío) + `GameCard` (client: tilt, link a `/juegos/[id]`). Verificar: filtrar por texto y categoría.
4. Detalle (`app/juegos/[id]/page.tsx`): server component con `getGame`/`getScores`, `generateStaticParams`, `notFound()`. Botones a `/juegos/[id]/jugar` y `/`. Verificar: navegar desde una tarjeta; `/juegos/xxx` da 404.
5. Reproductor (`app/juegos/[id]/jugar/page.tsx` + `GamePlayer` client): HUD, intervalo de score, pausa, FIN, modal con input de iniciales y botón "GUARDAR PUNTUACIÓN" que solo muestra "PUNTUACIÓN GUARDADA_" (sin persistir), "JUGAR DE NUEVO", "VOLVER AL VAULT", SALIR → detalle. Verificar flujo completo.
6. Auth (`app/auth/page.tsx` + `AuthForm` client): tabs entrar/crear (campo email solo en "crear"), submit / "JUGAR COMO INVITADO" redirigen a `/` con `router.push`; botones sociales inertes. Verificar.
7. Salón (`app/salon/page.tsx` + `HallClient`): tabs por juego, podio top 3, tabla con animación escalonada, botón volver. Verificar cambio de tab.
8. Revisión responsive (≤ breakpoints del CSS migrado), `npm run lint` y `npm run build` limpios.

Notas de implementación: leer `node_modules/next/dist/docs/` antes de codificar (Next con breaking changes, `cacheComponents: true`); usar skill `/frontend-design` para la UI; marcar `"use client"` solo donde hay estado/eventos.

## Acceptance criteria

- [ ] Existen las 5 rutas: `/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/auth`, `/salon`, todas responden 200 con los 8 juegos mock.
- [ ] `/juegos/inexistente` y `/juegos/inexistente/jugar` devuelven 404.
- [ ] Biblioteca muestra 8 tarjetas; chip "PUZZLE" deja 1; chip "SHOOTER" deja 2; buscar "zzz" muestra "NO HAY RESULTADOS".
- [ ] Clic en tarjeta o en "JUGAR" navega a `/juegos/[id]`.
- [ ] Detalle muestra título, descripción larga, 3 stats, y 10 filas de leaderboard con top 3 resaltados.
- [ ] "JUGAR AHORA" lleva a `/juegos/[id]/jugar`; el score sube solo; "PAUSA" lo detiene y muestra "EN PAUSA"; "FIN" abre el modal con la puntuación final.
- [ ] "GUARDAR PUNTUACIÓN" muestra "PUNTUACIÓN GUARDADA_" y no escribe en localStorage ni hace requests.
- [ ] "JUGAR DE NUEVO" reinicia score/vidas/nivel; "SALIR" va al detalle; "VOLVER AL VAULT" va a `/`.
- [ ] Auth: el tab "CREAR CUENTA" muestra el campo correo; submit e invitado redirigen a `/`.
- [ ] Salón: 8 tabs (uno por juego); el podio y la tabla de 12 filas cambian al cambiar de tab; no hay fila "tu mejor marca".
- [ ] Nav: link activo correcto en cada ruta (Biblioteca activa también en detalle y reproductor); panel móvil abre y cierra con backdrop.
- [ ] Footer visible en todas las rutas.
- [ ] Fuentes Press Start 2P / JetBrains Mono aplicadas y fondo grid/scanlines visible.
- [ ] Datos solo se leen vía `app/data/*` (ningún componente importa arrays directamente en pages).
- [ ] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** rutas reales del App Router. Permite deep-link, 404 y SSR; el hash-JSON de la plantilla era solo para prototipo.
- **No:** SPA con hash. Anti-patrón en Next.
- **Yes:** reutilizar `globals.css` migrado (decisión del usuario) y Tailwind para el resto.
- **No:** reescribir los 950 líneas de CSS en utilidades. Riesgo de divergir del diseño.
- **Yes:** reproductor = copia de la plantilla como placeholder; luego se reemplaza por juegos reales en otra spec.
- **Yes (confirmado):** datos en `app/data` (`types.ts`, `games.ts`, `scores.ts`) con funciones async. Simula la futura DB y es compatible con Cache Components.
- **Yes (confirmado):** auth solo visual, sin sesión; el nav siempre muestra "Iniciar Sesión".
- **Yes (confirmado):** "guardar puntuación" solo visual. Ninguna otra pantalla lee scores guardados.
- **Yes (confirmado por el usuario):** incluir responsive y panel móvil (hamburguesa + backdrop) como en la plantilla.
- **Yes (confirmado):** componentes en `app/components/` plano; `"use client"` solo donde hay estado/eventos.
- **No:** localStorage (`av_user`, `av_scores`) de la plantilla. Sin consumidores en este MVP.

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| `cacheComponents: true` rompe páginas con `params`/datos dinámicos sin `Suspense` o `generateStaticParams` | Leer docs de Next antes; `generateStaticParams` con los 8 ids; datos mock estáticos |
| Hydration mismatch por `Math.random` en el score del reproductor | Solo calcular dentro de `useEffect`/intervalo, nunca en render |
| Clases en `globals.css` con selectores de `#root`/`html,body,#root{height:100%}` | `layout.tsx` ya tiene `<div id="root">`; no quitarlo |
| Plantilla usa `React` global/inline styles | Convertir a TSX con imports y Tailwind/clases existentes |

## What is **not** in this spec

- Ningún juego jugable.
- Autenticación o sesión real (ni OAuth).
- Backend, DB, API o persistencia de puntuaciones.
- Tests automatizados.
- i18n.

Cada uno, si llega, va en su propia spec.
