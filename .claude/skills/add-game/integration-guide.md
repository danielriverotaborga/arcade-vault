# Guía técnica de integración de un juego

Referencia para quien implemente una spec de `/add-game` (`/spec-impl`). Resume SPEC 05 y 06. Antes de codificar: leer `node_modules/next/dist/docs/` (`cacheComponents: true`) y usar `/frontend-design` para UI nueva.

## 1. Contrato de motor (`app/lib/games/types.ts`)

```ts
export interface GameStats {
  score: number;
  level: number;
  lives: number | null; // null → HUD muestra "—"
  over: boolean;
}

export interface GameEngine {
  update(dt: number): void; // segundos, máx. 0.05
  draw(ctx: CanvasRenderingContext2D): void;
  keyDown(code: string): void; // e.code; Espacio en game over puede reiniciar
  keyUp(code: string): void;
  releaseKeys(): void; // evita teclas pegadas al pausar/desmontar
  end(): void; // fuerza game over (botón FIN)
  getStats(): GameStats;
}

export interface GameDefinition {
  width: number; // resolución lógica
  height: number;
  label: string; // aria-label del canvas
  scrollKeys: string[]; // códigos con preventDefault
  create(): GameEngine | Promise<GameEngine>; // async si precarga assets
}
```

Asteroids actual: `AsteroidsStats` / `createAsteroidsEngine()` en `app/lib/games/asteroids/engine.ts` (`lives` siempre número). Al migrarlo, mantener su lógica intacta; solo adaptar tipos.

## 2. Registro y canvas genérico

- `app/lib/games/registry.ts`: `export const games: Record<string, GameDefinition>` (`asteroids`, y cada juego nuevo).
- `app/components/GameCanvas.tsx`: generalización de `AsteroidsCanvas.tsx`. Conservar tal cual: `useEffectEvent` para `onStats`/`paused`, `engineRef ??= create()`, `lastTime = null` al montar, `dt = min(Δ, 0.05)`, `emitStats` solo si cambia algún valor, cleanup de RAF y listeners, `releaseKeys()` en cleanup y al pausar, `isTyping(e.target)` para ignorar input/textarea, `preventDefault` solo en `scrollKeys`, `keyUp` sin filtros, `endSignal` con `handledEndRef`. `width`/`height` del canvas salen de la definición.
- Motor async: crear en el efecto, no dibujar ni emitir stats hasta tenerlo.

## 3. GamePlayer (`app/components/GamePlayer.tsx`)

- `const def = games[game.id]`; jugable si `game.playable && def`. Sustituye `isAsteroids`.
- Jugable: `GameCanvas` en lugar de `.game-arena`, sin intervalo simulado, atajos P/Escape + auto-pausa (`blur`, `visibilitychange`), aviso `REQUIERE TECLADO` en `pointer-coarse`, modal con guardado.
- No jugable: placeholder simulado y modal sin guardar (comportamiento actual).
- HUD: `lives === null` → `—`. Nivel `padStart(2,"0")`.
- Guardado: ya genérico (`runRef`, `savingRef`, `resetSave`, `saveScore(game.id, name, score)`); no tocar salvo el flag. Reinicio con `Espacio` dentro del motor (`over:false`) cierra modal y rehabilita guardado.
- `JUGAR DE NUEVO` remonta el canvas con `key` nueva.
- Quitar el foco del botón PAUSA tras clic (`e.currentTarget.blur()`).

## 4. Datos y Supabase

- Añadir `playable: boolean` a `Game` (`app/data/types.ts`) y mapearlo en `app/data/games.ts` (`g.playable!`). `getGames`/`getGame` mantienen su firma.
- **Nunca editar migraciones ya aplicadas.** Nueva: `supabase/migrations/<timestamp>_add_<id>.sql`, solo `insert` en `public.games` (`position` = máx+1, `playable = true`, `cover = 'cover-<id>'`). Aplicar con MCP `apply_migration`, luego `generate_typescript_types` → `app/lib/supabase/database.types.ts`, `get_advisors` sin alertas de seguridad.
- RLS ya permite `insert` en `scores` para juegos con `playable = true`; `saveScore` (`app/games/actions.ts`) valida nombre (1–10) y puntuación (1–1.000.000) y hace `updateTag("scores")`/`updateTag("games")`. No requiere cambios por juego.
- Si la puntuación máxima razonable del juego supera 1.000.000, es un cambio de esquema → spec aparte.
- Lecturas públicas con `createPublicClient()` (sin cookies); jamás `cookies()` en datos cacheados ni en `generateStaticParams`.
- Pruebas: borrar filas de prueba de `scores` al terminar.

## 5. Portada

`.cover-<id>` en `app/globals.css`: SVG inline como `.cover-asteroids` (fondo oscuro, trazos de la paleta neón). Diseñar con `/frontend-design`.

## 6. Port del juego de referencia

- `references/` es solo lectura. Reescribir en TS dentro de `app/lib/games/<id>/engine.ts` como factoría `create<Nombre>Engine()`.
- Sin globals, sin listeners de módulo, sin `setInterval`/`setTimeout` sueltos (usar `dt` acumulado), sin `requestAnimationFrame` propio (lo lleva `GameCanvas`).
- `Math.random` solo dentro del motor creado en un efecto, nunca en render.
- Entrada por `keyDown`/`keyUp` con `e.code`; el motor no toca `window` ni `document`.
- Resolución lógica 800×600 (4:3). Otro aspecto → centrar con letterbox y dibujar paneles (siguiente pieza, líneas) dentro del canvas.
- Reinicio tras game over por la tecla original (Espacio/Enter) → `getStats().over` pasa a `false`.
- `end()` fuerza `over = true`; idempotente.
- Estilo original por defecto; recolor neón solo si la spec lo pide.
- Assets en `public/games/<id>/`; precargar antes del primer `draw` (motor async). Sonido: solo tras gesto del usuario, silenciado en pausa y al desmontar; si la spec lo omite, no portarlo.
- Victoria final (p. ej. todos los niveles) → `over = true` con la puntuación.

## 7. Trampas conocidas

| Trampa                                                               | Qué hacer                                                     |
| -------------------------------------------------------------------- | ------------------------------------------------------------- |
| `<Activity>` (Cache Components) conserva estado y re-ejecuta efectos | Cleanup completo; reiniciar `lastTime`; probar salir y volver |
| StrictMode monta efectos dos veces                                   | Cancelar RAF en cleanup; motor en `ref` con `??=`             |
| Re-render por frame                                                  | `onStats` solo si cambia un valor                             |
| Hydration mismatch por `Math.random`/`Date` en render                | Solo en efectos                                               |
| Teclas pegadas tras pausa/blur                                       | `releaseKeys()`                                               |
| Espacio acciona el botón enfocado                                    | `blur()` tras clic                                            |
| Respuesta tardía de `saveScore` tras reiniciar                       | `runRef` comparado antes de aplicar                           |
| Doble clic en GUARDAR                                                | `savingRef` por partida                                       |
| Build depende de Supabase                                            | Fallar con error claro, nunca catálogo vacío                  |

## 8. Verificación (siempre)

1. Playwright en `/games/<id>/jugar`: jugar, pausar, FIN, guardar, reintentar; capturas en `.playwright-screenshots/`.
2. Recargar `/games/<id>` y `/salon`: fila nueva, orden `score desc, created_at asc`, `best`/`plays` correctos.
3. Con la publishable key: `insert` en juego no jugable, `update` y `delete` rechazados.
4. Comprobar que los demás juegos siguen igual (asteroids incluido).
5. `npm run lint` y `npm run build`.
6. Actualizar `CLAUDE.md` (Estado y Estructura) y marcar la spec `Implementado` solo si todos los criterios pasan.
