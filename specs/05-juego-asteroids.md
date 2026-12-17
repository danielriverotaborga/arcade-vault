# SPEC 05 — Primer juego jugable: ASTEROIDS

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-16
> **Objective:** Portar el juego de `references/started-games/02-asteroids/` a la plataforma como nueva entrada `asteroids`, jugable en `/games/asteroids/jugar` con el HUD, la pausa y el modal de fin de juego de Arcade Vault.

## Scope

**In:**

- Nueva entrada `asteroids` en el catálogo (`app/data/games.ts`), categoría SHOOTER, al final del array. `rocas` se mantiene sin cambios.
- Portada CSS nueva `cover-asteroids` en `app/globals.css` (diseñada con `/frontend-design`).
- Motor del juego portado a TypeScript en `app/lib/games/asteroids/engine.ts`, sin globals ni listeners a nivel de módulo.
- Componente cliente `app/components/AsteroidsCanvas.tsx`: canvas, game loop, teclado y ciclo de vida.
- `GamePlayer` usa el juego real cuando `game.id === "asteroids"`; los demás juegos siguen con el placeholder simulado.
- El juego conserva su canvas, controles, HUD (score, nivel, vidas, `3x`) y overlay de GAME OVER. Además notifica a React, que refleja puntuación, vidas, nivel y fin de juego en el HUD y modal de la plataforma.
- Port fiel de las reglas: 3 vidas, invencibilidad al reaparecer, división de asteroides, puntos 20/50/100, niveles, partículas y power-up de disparo triple.
- Estilo original (trazo blanco sobre negro), resolución lógica 800×600 escalada al `.crt-screen` (4:3).
- Controles originales: `←` `→` rotar, `↑` propulsar, `Espacio` disparar y reiniciar tras GAME OVER. Se añaden `P`/`Escape` para pausar o reanudar.
- Auto-pausa al perder el foco la ventana o al ocultarse la pestaña.
- En dispositivos sin teclado (puntero táctil), aviso "REQUIERE TECLADO" sobre la pantalla.

**Out of scope (para futuras specs):**

- Guardar puntuaciones (localStorage o Supabase). El modal sigue siendo solo visual.
- Leaderboards reales: detalle y salón siguen con `seededScores`.
- Controles táctiles o gamepad.
- Sonido, OVNIs, hiperespacio u otras mecánicas nuevas.
- Recolorear el juego con el tema neón.
- Otros juegos, o un sistema genérico de plugins de juegos.
- Modificar `references/`.
- Tests automatizados (no hay runner).

## Data model

Entrada nueva (tipo `Game` existente, sin cambios):

```ts
{
  id: "asteroids",
  title: "ASTEROIDS",
  short: "...",          // texto en español
  long: "...",           // sin mencionar mecánicas que no existen
  cat: "SHOOTER",
  cover: "cover-asteroids",
  color: "cyan",
  best: 12840,           // mock
  plays: "0.9K",         // mock
}
```

Contrato del motor (`app/lib/games/asteroids/engine.ts`):

```ts
export interface AsteroidsStats {
  score: number;
  lives: number;
  level: number;
  over: boolean;
}

export interface AsteroidsEngine {
  update(dt: number): void; // dt en segundos, máx. 0.05
  draw(ctx: CanvasRenderingContext2D): void;
  keyDown(code: string): void;       // Espacio en game over reinicia
  end(): void;                       // fuerza game over (botón FIN)
  keyUp(code: string): void;
  releaseKeys(): void; // evita teclas "pegadas" al pausar
  getStats(): AsteroidsStats;
}

export function createAsteroidsEngine(): AsteroidsEngine;
```

Props de `AsteroidsCanvas`: `paused: boolean`, `onStats(stats: AsteroidsStats): void` (se llama solo cuando algún valor cambia) y una señal para FIN. `JUGAR DE NUEVO` remonta con una `key` nueva. Si el juego se reinicia con `Espacio`, `over: false` cierra el modal.

## Implementation plan

1. Añadir la entrada `asteroids` en `app/data/games.ts` y `cover-asteroids` en `app/globals.css`. Verificar: aparece en `/games`; detalle y reproductor placeholder responden 200.
2. Portar `game.js` a `app/lib/games/asteroids/engine.ts` (clases `Bullet`, `Asteroid`, `Ship`, `Particle`, `PowerUp` y `createAsteroidsEngine`), incluidos HUD, overlay y reinicio con `Espacio`. Verificar: `tsc` y lint limpios.
3. Crear `app/components/AsteroidsCanvas.tsx`: canvas 800×600 escalado, `requestAnimationFrame` con cleanup, listeners de teclado (ignoran eventos con foco en un input), `preventDefault` en flechas y `Espacio` salvo en inputs.
4. Integrar en `app/components/GamePlayer.tsx`: para `asteroids`, sustituir `.game-arena` por el canvas, desactivar el intervalo simulado, conectar HUD, `over` del motor y botón FIN al modal, y `JUGAR DE NUEVO` al remontaje. Verificar partida completa.
5. Pausa: atajos `P`/`Escape`, auto-pausa en `blur`/`visibilitychange`, quitar el foco del botón tras el clic para que `Espacio` no lo accione. Aviso de teclado en táctil.
6. Verificar con Playwright en `/games/asteroids/jugar` (capturas en `.playwright-screenshots/`), luego `npm run lint` y `npm run build`.

Notas: leer `node_modules/next/dist/docs/` antes de codificar (`cacheComponents: true`); usar `/frontend-design` para la UI.

## Acceptance criteria

- [ ] `/games` muestra 9 tarjetas; chip "SHOOTER" deja 3; ASTEROIDS tiene portada propia.
- [ ] `/games/asteroids` y `/games/asteroids/jugar` responden 200; `/salon` tiene tab ASTEROIDS.
- [ ] En el reproductor, `←` `→` `↑` y `Espacio` controlan la nave y la página no hace scroll.
- [ ] Destruir un asteroide grande, mediano y pequeño suma 20, 50 y 100 en el HUD.
- [ ] Al chocar baja una vida en el HUD y la nave reaparece parpadeando.
- [ ] Al limpiar todos los asteroides sube el nivel en el HUD.
- [ ] El power-up `3x` aparece, al recogerlo dispara 3 balas durante 5 s y muestra su temporizador.
- [ ] El canvas sigue mostrando score, nivel, vidas y GAME OVER, y coinciden con el HUD de React.
- [ ] `Espacio` tras GAME OVER reinicia la partida y cierra el modal.
- [ ] Perder la tercera vida o pulsar FIN abre el modal con la puntuación correcta, y el juego queda detenido.
- [ ] En el input de iniciales se puede escribir `P` y espacios sin afectar al juego.
- [ ] "JUGAR DE NUEVO" empieza con score 0, 3 vidas, nivel 01.
- [ ] Botón, `P` y `Escape` pausan y reanudan; cambiar de pestaña pausa solo.
- [ ] Pulsar `Espacio` tras hacer clic en PAUSA/REANUDAR dispara, no vuelve a pausar.
- [ ] Salir y volver a entrar no duplica loops ni acelera el juego.
- [ ] Los otros 8 juegos mantienen el placeholder simulado.
- [ ] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** entrada nueva `asteroids` conviviendo con `rocas` (decisión del usuario).
- **No:** reusar o renombrar `rocas`.
- **Yes:** dos HUD: el del canvas se mantiene y notifica a React (decisión del usuario).
- **No:** quitar HUD, overlay o reinicio del juego original.
- **Yes:** port a módulo TypeScript con factoría. El `game.js` original usa globals y listeners sin cleanup.
- **No:** cargar `game.js` con `<script>` o iframe. No integra HUD ni pausa.
- **Yes:** port fiel con power-up `3x`.
- **Yes:** estilo original y solo teclado.
- **No:** persistencia de puntuaciones; va en otra spec.
- **No:** registro genérico de juegos. Un `if` por id basta hasta el segundo juego.

## Risks

| Riesgo                                                                                                  | Mitigación                                                                                  |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Cache Components oculta rutas con `<Activity>`: el estado sobrevive y los efectos se vuelven a ejecutar | Cleanup completo del RAF y listeners; reiniciar `lastTime` al montar; probar salir y volver |
| StrictMode monta efectos dos veces → loop doble                                                         | Cancelar el RAF en el cleanup                                                               |
| `Math.random` en render → hydration mismatch                                                            | Crear el motor solo dentro de `useEffect`                                                   |
| Re-render de React en cada frame                                                                        | `onStats` solo cuando cambia un valor                                                       |

## What is **not** in this spec

- Persistencia de puntuaciones ni leaderboards reales.
- Controles táctiles o gamepad.
- Sonido ni mecánicas nuevas.
- Otros juegos.

Cada uno, si llega, va en su propia spec.
