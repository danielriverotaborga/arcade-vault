# SPEC 02 — Homepage (landing) de Arcade Vault

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-09
> **Objective:** Portar a Next.js el Home de `references/templates/home-about/` como landing en `/`, moviendo la Biblioteca a `/games` y agregando un link "Acerca de" a una página `/about` placeholder.

## Scope

**In:**

- Nueva landing en `/` (`app/page.tsx`), fiel a `references/templates/home-about/home.jsx`:
  - Hero (siluetas flotantes SVG, eyebrow, título 3 líneas, subtítulo, 2 CTAs, indicador "DESLIZA").
  - `// 01` ¿POR QUÉ ARCADE VAULT? (4 feature cards con icono SVG pixel).
  - `// 02` JUEGOS DISPONIBLES AHORA (rail de 6 mini-cards + botón "VER TODOS LOS JUEGOS →").
  - Stats (3 bloques).
  - `// 03` ACTIVIDAD EN VIVO (últimas puntuaciones + top jugadores hoy, con link "VER SALÓN →").
  - `// 04` PRECIOS (plan único + 3 FAQ).
  - CTA final "¿LISTO PARA JUGAR?".
- Rutas renombradas (la Biblioteca deja `/`):
  - `/` → Home (nuevo).
  - `/games` → Biblioteca (antes `/`).
  - `/games/[id]` → Detalle (antes `/juegos/[id]`).
  - `/games/[id]/jugar` → Reproductor (antes `/juegos/[id]/jugar`).
  - `/about` → página placeholder ("PRÓXIMAMENTE", sin contenido de la plantilla `about.jsx`).
- Nav (`app/components/Nav.tsx`): agrega "Inicio" (`/`) y "Acerca de" (`/about`) en escritorio y panel móvil; "Biblioteca" apunta a `/games`; el logo apunta a `/`.
- Actualizar todos los links/redirects internos a las rutas nuevas (tarjetas, "VOLVER AL VAULT", botones del detalle/reproductor, salón, redirect de `/auth` → `/games`).
- Estilos: copiar de `references/templates/home-about/styles.css` a `app/globals.css` solo las clases que el Home necesita y que no existan (`home-*`, `silo*`, `feature-*`, `mini-*`, `stat-*`, `activity-*`, `ticker`/`tick-*`, `top-*`/`tp-*`, `pricing-*`/`price-*`/`pc-*`/`faq-*`, `home-final`, `reveal`, `section-*`, `kicker`, `hero-*`) junto con sus media queries y keyframes. Lo nuevo sin clase previa, en Tailwind.
- Componente client `Reveal` (IntersectionObserver añade clase `in`, respeta `prefers-reduced-motion`) que envuelve las secciones; el Home sigue siendo server component.
- Datos mock del Home en `app/data/home.ts` con funciones async; mini-cards usan `getGames()`.

**Out of scope (para futuras specs):**

- Contenido real de About (`about.jsx`): solo placeholder.
- Datos reales/en vivo (actividad, top, stats): son mock estáticos.
- Auth real, sesión, DB, API.
- Cambios al diseño de Biblioteca, Detalle, Reproductor, Auth o Salón más allá de rutas/links.
- Tests automatizados, i18n.

## Data model

Archivo nuevo `app/data/home.ts` (tipos en `app/data/types.ts`):

```ts
// app/data/types.ts (añadir)
export interface ActivityEntry {
  player: string;    // "NEONFOX"
  game: string;      // "Caída"
  score: number;     // 184220
  ago: string;       // "hace 2 min"
  color: NeonColor;
}

export interface TopPlayer {
  rank: number;      // 1..5
  player: string;
  score: number;
}
```

- `app/data/home.ts`: `getRecentActivity()` (7 entradas de la plantilla), `getTopPlayersToday()` (5 entradas), ambas **async**.
- Contenido estático de marketing (features, stats, planes, FAQ) vive como constantes en `app/data/home.ts` o en el componente; no son datos de dominio.
- `GAMES` y `getGames()` de SPEC 01 se reutilizan sin cambios (el Home toma `slice(0, 6)`).

## Implementation plan

1. Migrar CSS del Home de `references/templates/home-about/styles.css` a `app/globals.css` (clases listadas en Scope). Verificar: `npm run build` sin errores y las clases existentes de SPEC 01 no cambian.
2. Renombrar rutas: mover `app/page.tsx` (Biblioteca) a `app/games/page.tsx`, `app/juegos/[id]/**` a `app/games/[id]/**`; actualizar `href`/`router.push` en `GameCard`, `GamePlayer`, `HallClient`, `AuthForm`, páginas de detalle y salón. Verificar: `/games`, `/games/bloque-buster`, `/games/bloque-buster/jugar` responden 200; `/juegos/...` da 404.
3. Crear `app/data/home.ts` y tipos `ActivityEntry`/`TopPlayer`. Verificar: `npm run lint` y `tsc` sin errores.
4. Crear `app/components/Reveal.tsx` (client) y `app/components/FloatingSilhouettes.tsx`, `FeatureIcon.tsx`, `MiniCard.tsx` (server, `MiniCard` como `Link` a `/games/[id]`). Verificar: compila sin importarse aún.
5. Escribir el nuevo `app/page.tsx` con las 6 secciones + CTA final usando `next/link` en lugar de `navigate`. Verificar: `/` muestra el Home completo con scroll reveal.
6. Actualizar `Nav.tsx` (Inicio, Biblioteca → `/games`, Salón, Acerca de; `isActive` nuevo: Inicio solo en `/`, Biblioteca en `/games*`) y crear `app/about/page.tsx` placeholder. Verificar: link activo correcto por ruta; `/about` responde 200.
7. Revisión responsive del Home (breakpoints del CSS migrado), `npm run lint` y `npm run build` limpios.

Notas de implementación: leer `node_modules/next/dist/docs/` antes de codificar (`cacheComponents: true`); usar `/frontend-design` para la UI; `"use client"` solo en `Reveal`, `Nav` y los componentes ya cliente de SPEC 01.

## Acceptance criteria

- [ ] `/` renderiza las 6 secciones del Home y el CTA final con 200.
- [ ] `/games` muestra la Biblioteca de SPEC 01 (8 tarjetas, filtros y búsqueda siguen funcionando).
- [ ] `/games/[id]` y `/games/[id]/jugar` responden 200 para los 8 ids; `/juegos/bloque-buster` devuelve 404.
- [ ] `/about` responde 200 y muestra el texto "PRÓXIMAMENTE".
- [ ] El rail "JUEGOS DISPONIBLES AHORA" muestra 6 mini-cards; clic en una navega a `/games/[id]`.
- [ ] "▶ EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS →" e "INSERTAR MONEDA →" navegan a `/games`.
- [ ] "✦ CREAR CUENTA" y "EMPEZAR GRATIS →" navegan a `/auth`; "VER SALÓN →" navega a `/salon`.
- [ ] "ÚLTIMAS PUNTUACIONES" muestra 7 filas y "TOP JUGADORES · HOY" 5 filas con top 3 resaltados.
- [ ] Hay 4 feature cards, 3 stat blocks, 1 price card y 3 FAQ.
- [ ] Las secciones `.reveal` reciben la clase `in` al entrar al viewport; con `prefers-reduced-motion: reduce` aparecen visibles sin animación.
- [ ] Nav (escritorio y panel móvil) muestra Inicio, Biblioteca, Salón de la Fama, Acerca de; "Inicio" activo solo en `/`; "Biblioteca" activo en `/games`, `/games/[id]` y `/games/[id]/jugar`.
- [ ] Submit de `/auth` e invitado redirigen a `/games`; "VOLVER AL VAULT" del reproductor va a `/games`.
- [ ] No quedan referencias a `/juegos` en `app/` (verificable con búsqueda).
- [ ] Los datos del Home se leen solo vía `app/data/*` (async); ningún `page.tsx` importa arrays directamente.
- [ ] En ancho ≤ 480 px el Home no tiene scroll horizontal.
- [ ] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** Home en `/` y Biblioteca en `/games`. Pedido del usuario; la landing es la puerta de entrada.
- **Yes:** renombrar también `/juegos/[id]` → `/games/[id]`. Consistencia de prefijo; evita mezclar `/games` y `/juegos`.
- **No:** mantener `/juegos/[id]`. Mezcla de idiomas en las rutas.
- **Yes:** `/about` placeholder en vez de dejar 404. Última decisión del usuario (antes había elegido 404); evita enlace roto en el nav.
- **No:** portar `about.jsx` ahora. Merece su propia spec.
- **Yes:** copiar clases de `styles.css` a `globals.css`. Mismo criterio que SPEC 01: fidelidad al diseño sin reescribir CSS.
- **No:** reescribir el CSS del Home en Tailwind. Riesgo de divergir de la plantilla.
- **Yes:** datos mock del Home en `app/data/home.ts` con funciones async. Convención de SPEC 01, listo para DB.
- **Yes:** `Reveal` como wrapper client pequeño. Mantiene el Home como server component.
- **No:** Home entero como client (port directo de `useReveal`). Pierde SSR sin necesidad.
- **Yes:** redirect de `/auth` a `/games`. Quien inicia sesión o entra de invitado quiere jugar.
- **Yes:** `Link` de Next en lugar de `navigate`/`onClick` en botones de navegación (los botones pasan a `<Link className="btn ...">`).

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| Renombrar rutas deja links rotos a `/juegos` o `/` (Biblioteca) | Búsqueda de `/juegos` y `href="/"`/`router.push("/")` en `app/` en el paso 2; criterio de aceptación explícito |
| `cacheComponents: true` con `params` dinámico en `/games/[id]` tras mover | Conservar `generateStaticParams` y la estructura de SPEC 01; leer docs de Next |
| Hydration mismatch por `toLocaleString("es-ES")` en server vs client | Formatear en server component (Home) con locale fijo `es-ES` |
| Colisión de nombres de clase CSS al copiar de la plantilla (`.btn`, `.section-*`) | Copiar solo clases inexistentes; diff contra `globals.css` antes de pegar |
| Contenido con elementos `.reveal` ocultos si JS falla | `Reveal` añade la clase de ocultamiento solo tras montar, o el CSS usa `@media (prefers-reduced-motion)` para forzar visibilidad |

## What is **not** in this spec

- Contenido real de About (solo placeholder).
- Datos en vivo, DB, API o auth real.
- Rediseño de Biblioteca, Detalle, Reproductor, Auth o Salón (solo cambian rutas/links).
- Ningún juego jugable.
- Tests automatizados e i18n.

Cada uno, si llega, va en su propia spec.
