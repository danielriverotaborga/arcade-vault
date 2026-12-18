# SPEC 07 — Juego jugable: TETRIS

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 06
> **Date:** 2026-12-18
> **Objective:** Portar el juego de `references/started-games/03-tetris/` a la plataforma como entrada `tetris`, jugable en `/games/tetris/jugar` con HUD, pausa, modal de fin y leaderboard real.

## Scope

**In:**

- Entrada nueva `tetris` en `games` (migración versionada), categoría PUZZLE, color magenta, `playable = true`, posición 10. `caida` (`cover-tetro`) y los demás placeholders no se tocan.
- Portada CSS `cover-tetris` en `app/globals.css` (diseñada con `/frontend-design`).
- Motor portado a TypeScript en `app/lib/games/tetris/engine.ts`, factoría sin globals ni listeners de módulo.
- Paso 0: generalizar la plataforma (no existe `app/lib/games/registry.ts`): contrato `GameEngine`/`GameDefinition`, registro `id → GameDefinition`, `GameCanvas` genérico (desde `AsteroidsCanvas`), `Game.playable`. ASTEROIDS migra al registro sin cambios de lógica.
- Port fiel de las reglas:
  - Tablero 10×20, 8 piezas: I, O, T, S, Z, J, L y N (tuerca 3×3 hueca, presente en `game.js`).
  - Rotación horaria con wall kicks `[0, -1, 1, -2, 2]`.
  - Pieza fantasma (alpha 0.2) y siguiente pieza.
  - Puntuación: 1/2/3/4 líneas = 100/300/500/800 × nivel; soft drop +1 por fila; hard drop +2 por celda.
  - Nivel = `floor(líneas / 10) + 1`; intervalo de caída `max(100, 1000 − (nivel − 1) × 90)` ms.
  - Game over cuando la pieza nueva colisiona al aparecer.
- Controles: `←` `→` mover, `↑` o `X` rotar, `↓` soft drop, `Espacio` hard drop. `Espacio` o `Enter` tras game over reinicia. Se añaden `P`/`Escape` (pausa) y auto-pausa al perder foco.
- Resolución lógica 800×600 escalada al `.crt-screen` (4:3). Canvas primario (tablero 300×600) centrado horizontalmente en el canvas (x = 250). Canvas secundario (panel SCORE, LINES, LEVEL, NEXT, VIDAS y controles) dibujado a la derecha del tablero (desde x ≈ 580), sin alinearlo con el tablero.
- Una sola vida: `lives` empieza en 1 y pasa a 0 cuando la pieza nueva colisiona al aparecer; ahí termina la partida (`over: true`), sin continuar.
- Stats a React: `score`, `level`, `lives` (1 → 0 al perder), `over`.
- Recolor neón: paleta de piezas con hex tomados de las variables del tema (`app/globals.css`) sobre fondo oscuro.
- Guardado de puntuación con iniciales anónimas vía `saveScore` existente; aparece en detalle y salón.
- Sin assets externos ni sonido.

**Out of scope (para futuras specs):**

- Controles táctiles o gamepad ("REQUIERE TECLADO" en puntero táctil).
- Anti-trampas, auth, Realtime.
- Sonido y música (el original no tiene).
- Toggle tema claro/oscuro y `localStorage` (`tetris-theme`) del original.
- Hold piece, 7-bag, rotación SRS, ghost desactivable u otras mecánicas nuevas.
- Reemplazar o activar `caida`.
- Modificar `references/`.
- Tests automatizados (no hay runner).

## Data model

Fila nueva en `games` (migración `supabase/migrations/<timestamp>_add_tetris.sql`, solo `insert`):

```sql
insert into public.games (position, id, title, short, long, cat, cover, color, playable)
values (10, 'tetris', 'TETRIS', 'Encaja las piezas y limpia líneas.',
        'Piezas de siete formas clásicas y una tuerca hueca caen sobre un tablero de 10×20. Muévelas, rótalas y complétalas en líneas para sumar puntos. Cada 10 líneas sube el nivel y la caída se acelera.',
        'PUZZLE', 'cover-tetris', 'magenta', true);
```

Contrato del motor (paso 0, `app/lib/games/types.ts`; ver `integration-guide.md`):

```ts
export interface GameStats {
  score: number;
  level: number;
  lives: number | null; // tetris: 1 → 0
  over: boolean;
}
export interface GameEngine {
  update;
  draw;
  keyDown;
  keyUp;
  releaseKeys;
  end;
  getStats;
}
export interface GameDefinition {
  width: number;
  height: number;
  label: string;
  scrollKeys: string[];
  create(): GameEngine | Promise<GameEngine>;
}

export function createTetrisEngine(): GameEngine;
```

`tetris` en el registro: `width: 800`, `height: 600`, `scrollKeys: ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space"]`. `Game` (`app/data/types.ts`) gana `playable: boolean`. Las líneas (`LINES`) viven solo dentro del motor y se dibujan en el panel del canvas.

## Implementation plan

0. **Generalizar plataforma:** `app/lib/games/types.ts`, `registry.ts`, `GameCanvas` (desde `AsteroidsCanvas`), `Game.playable` en `types.ts`/`games.ts`, `GamePlayer` sin `isAsteroids`. Migrar asteroids al registro. Verificar: asteroids idéntico (criterios de SPEC 05/06).
1. **Catálogo:** migración + aplicar con MCP Supabase + regenerar `app/lib/supabase/database.types.ts` + `cover-tetris`. Verificar: `/games` con 10 tarjetas en orden, detalle y tab en `/salon` con "SIN PUNTUACIONES"; `get_advisors` sin alertas.
2. **Motor:** port de `references/started-games/03-tetris/game.js` a `app/lib/games/tetris/engine.ts` (tablero, piezas, colisión, rotación, línea, puntuación, fantasma, panel dibujado, reinicio con `Espacio`/`Enter`). Caída con `dt` acumulado, sin timers. Verificar: `tsc` y lint limpios.
3. **Integración:** registrar en `registry.ts`; HUD, pausa, FIN, modal y guardado funcionan. Verificar partida completa → fila en BD → visible en detalle y salón.
4. **Verificación final:** Playwright en `/games/tetris/jugar` (capturas en `.playwright-screenshots/`), `npm run lint`, `npm run build`; actualizar `CLAUDE.md` (Estado y Estructura).

Notas: leer `node_modules/next/dist/docs/` antes de codificar (`cacheComponents: true`); `/frontend-design` para la UI nueva; seguir `.claude/skills/add-game/integration-guide.md`.

## Acceptance criteria

- [ ] La migración está en el repo; `games` tiene 10 filas; `tetris` con `playable = true`; los demás sin cambios.
- [ ] `/games` muestra 10 tarjetas; `tetris` con portada propia; el chip "PUZZLE" lo incluye junto a `caida`.
- [ ] `/games/tetris` y `/games/tetris/jugar` responden 200; `/salon` tiene su tab.
- [ ] `←` `→` mueven, `↑` y `X` rotan, `↓` baja, `Espacio` hace hard drop, y la página no hace scroll.
- [ ] La rotación pegada a una pared aplica wall kick; si ningún kick cabe, no rota.
- [ ] La pieza fantasma se dibuja donde aterrizará la pieza actual; el panel muestra la siguiente pieza.
- [ ] Aparecen las 8 piezas, incluida la N (tuerca hueca).
- [ ] Limpiar 1, 2, 3 y 4 líneas a la vez suma 100, 300, 500 y 800 × nivel.
- [ ] Soft drop suma 1 por fila; hard drop suma 2 por celda recorrida.
- [ ] Cada 10 líneas sube el nivel (nivel 2 con 10 líneas) y la caída se acelera según `max(100, 1000 − (nivel − 1) × 90)` ms.
- [ ] El tablero está centrado horizontalmente en el canvas (x = 250 de 800) y el panel queda a su derecha, sin necesidad de alinearse verticalmente con el tablero.
- [ ] El panel del canvas muestra SCORE, LINES, LEVEL, NEXT y VIDAS, y SCORE/LEVEL/vidas coinciden con el HUD de React; la partida empieza con 1 vida.
- [ ] Si la pieza nueva colisiona al aparecer, las vidas pasan a 0, se abre el modal con la puntuación correcta y el juego queda detenido (sin segunda vida); pulsar FIN hace lo mismo.
- [ ] `Espacio` o `Enter` tras game over reinicia la partida y cierra el modal.
- [ ] En el input de iniciales se puede escribir `P` y espacios sin afectar al juego.
- [ ] "JUGAR DE NUEVO" empieza en score 0, líneas 0, nivel 01, 1 vida.
- [ ] Botón, `P` y `Escape` pausan y reanudan; la pieza no cae en pausa; cambiar de pestaña pausa solo.
- [ ] Tras clic en PAUSA/REANUDAR, `Espacio` no vuelve a accionar el botón.
- [ ] Salir y volver a entrar no duplica loops ni acelera la caída.
- [ ] Guardar crea una fila y aparece al recargar detalle y salón; doble clic crea una sola.
- [ ] Nombre vacío o puntuación 0 no se puede guardar; el error permite reintentar.
- [ ] `best` y `plays` de `tetris` coinciden con el máximo y número de filas.
- [ ] Con la publishable key, `insert` en juegos no `playable`, `update` y `delete` son rechazados.
- [ ] Los demás juegos mantienen su comportamiento (placeholder o jugable).
- [ ] ASTEROIDS sigue funcionando tras migrarlo al registro.
- [ ] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** entrada nueva `tetris`; **No:** reemplazar o activar `caida` (decisión del usuario, como `asteroids` con `rocas`).
- **Yes:** registro genérico `id → GameDefinition`; **No:** `if` por juego (segundo juego jugable).
- **Yes:** port a módulo TS con factoría; **No:** cargar el JS original con `<script>` o iframe.
- **Yes:** iniciales anónimas y `saveScore` existente; **No:** auth, Realtime, anti-trampas.
- **Yes:** letterbox con tablero 300×600 centrado y panel a la derecha dibujado en el canvas 800×600 (el tablero manda, el panel no se alinea); **No:** estirar el tablero a 4:3.
- **Yes:** una sola vida (`lives` 1 → 0, fin de partida al perderla); **No:** `lives: null`, vidas extra ni continuar. Todos los juegos tienen vidas (decisión del usuario).
- **Yes:** conservar la pieza N del código; **No:** reducir a 7 piezas (port fiel, aunque el README no la mencione).
- **Yes:** recolor neón con paleta del tema; **No:** pastel original ni toggle claro/oscuro.
- **Yes:** sin sonido, porque el original no lo tiene; **No:** añadirlo.
- **Yes:** reinicio con `Espacio`/`Enter` dentro del motor; el botón "Reiniciar" del original se sustituye por el modal de la plataforma.
- **Yes:** `P` y pausa gestionadas por la plataforma; **No:** pausa propia en el motor.

## Risks

| Riesgo                                                                | Mitigación                                                                       |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `<Activity>` de Cache Components conserva estado y re-ejecuta efectos | Cleanup completo de RAF y listeners; `lastTime` al montar; probar salir y volver |
| StrictMode monta efectos dos veces → loop doble                       | Cancelar RAF en cleanup                                                          |
| `Math.random` en render → hydration mismatch                          | Crear el motor solo en `useEffect`                                               |
| Re-render por frame                                                   | `onStats` solo cuando cambia un valor                                            |
| Generalizar la plataforma rompe ASTEROIDS                             | Paso 0 aislado; verificar sus criterios de SPEC 05/06 antes de seguir            |
| `Espacio` repetido (key repeat) encadena hard drops                   | Ignorar `keyDown` de `Espacio` repetido hasta `keyUp`                            |
| Soft drop depende del key repeat del SO                               | Aceptado: +1 por cada `keyDown` de `↓`, como el original                         |
| Caída por `dt` difiere del `setInterval`/ms original                  | Acumular `dt` en segundos y comparar con `dropInterval / 1000`                   |
| Puntuaciones falsificables con la publishable key                     | Aceptado; checks y RLS limitan rango y juego                                     |

## What is **not** in this spec

- Controles táctiles o gamepad.
- Sonido, tema claro/oscuro y mecánicas nuevas (hold, 7-bag, SRS).
- Anti-trampas, auth, Realtime.
- Otros juegos.

Cada uno, si llega, va en su propia spec.
