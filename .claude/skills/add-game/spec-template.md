# Plantilla de spec de juego

Referencia para `/add-game`. Respeta la forma; sustituye todo `{{...}}`. Formato idéntico a SPEC 05/06. El paso 0 y su criterio van **solo si no existe** `app/lib/games/registry.ts`.

---

````markdown
# SPEC {{NN}} — Juego jugable: {{TÍTULO}}

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06{{, SPEC NN del registro si ya existe}}
> **Date:** {{YYYY-MM-DD}}
> **Objective:** Portar el juego de `references/started-games/{{carpeta}}/` a la plataforma como entrada `{{id}}`, jugable en `/games/{{id}}/jugar` con HUD, pausa, modal de fin y leaderboard real.

## Scope

**In:**

- Entrada nueva `{{id}}` en `games` (migración versionada), categoría {{CAT}}, color {{color}}, `playable = true`, al final del orden. Los placeholders existentes no se tocan.
- Portada CSS `cover-{{id}}` en `app/globals.css` (diseñada con `/frontend-design`).
- Motor portado a TypeScript en `app/lib/games/{{id}}/engine.ts`, factoría sin globals ni listeners de módulo.
- Registro del juego en `app/lib/games/registry.ts`; `GamePlayer` y `GameCanvas` lo usan sin condicionales por id.
- Port fiel de las reglas: {{reglas, puntuación, niveles, estados}}.
- Controles: {{teclas}}. Se añaden `P`/`Escape` (pausa) y auto-pausa al perder foco.
- Resolución lógica {{800×600 | WxH con letterbox}} escalada al `.crt-screen` (4:3). {{Panel lateral dibujado en el canvas.}}
- Stats a React: `score`, `level`, `lives` ({{número | null → "—"}}), `over`.
- Guardado de puntuación con iniciales anónimas vía `saveScore` existente; aparece en detalle y salón.
- {{Assets/sonido: ruta en public/games/{{id}}/ | sin sonido}}.

**Out of scope (para futuras specs):**

- Controles táctiles o gamepad ({{REQUIERE TECLADO}} en puntero táctil).
- Anti-trampas, auth, Realtime.
- {{Mecánicas omitidas, sonido, recolor… según Fase 4}}
- Modificar `references/`.
- Tests automatizados (no hay runner).

## Data model

Fila nueva en `games` (migración `supabase/migrations/<timestamp>_add_{{id}}.sql`, solo `insert`):

```sql
insert into public.games (position, id, title, short, long, cat, cover, color, playable)
values ({{max+1}}, '{{id}}', '{{TÍTULO}}', '{{short}}', '{{long, sin mecánicas inexistentes}}',
        '{{CAT}}', 'cover-{{id}}', '{{color}}', true);
```

Contrato del motor (ver `integration-guide.md`):

```ts
export function create{{Nombre}}Engine(): GameEngine; // {{o async si precarga assets}}
```

{{Si no existe el registro: tipos GameStats/GameEngine/GameDefinition y `Game.playable` en el paso 0.}}

## Implementation plan

0. _(solo sin registro)_ **Generalizar plataforma:** `app/lib/games/types.ts`, `registry.ts`, `GameCanvas` (desde `AsteroidsCanvas`), `Game.playable` en `types.ts`/`games.ts`, `GamePlayer` sin `isAsteroids`. Migrar asteroids al registro. Verificar: asteroids idéntico (criterios de SPEC 05/06).
1. **Catálogo:** migración + aplicar con MCP Supabase + regenerar `app/lib/supabase/database.types.ts` + `cover-{{id}}`. Verificar: `/games` con {{N}} tarjetas en orden, detalle y tab en `/salon` con "SIN PUNTUACIONES"; `get_advisors` sin alertas.
2. **Motor:** port de `references/started-games/{{carpeta}}/` a `app/lib/games/{{id}}/engine.ts`{{ y assets a `public/games/{{id}}/`}}. Verificar: `tsc` y lint limpios.
3. **Integración:** registrar en `registry.ts`; HUD, pausa, FIN, modal y guardado funcionan. Verificar partida completa → fila en BD → visible en detalle y salón.
4. **Verificación final:** Playwright en `/games/{{id}}/jugar` (capturas en `.playwright-screenshots/`), `npm run lint`, `npm run build`; actualizar `CLAUDE.md` (Estado y Estructura).

Notas: leer `node_modules/next/dist/docs/` antes de codificar; `/frontend-design` para la UI nueva; seguir `.claude/skills/add-game/integration-guide.md`.

## Acceptance criteria

- [ ] La migración está en el repo; `games` tiene {{N}} filas; `{{id}}` con `playable = true`; los demás sin cambios.
- [ ] `/games` muestra {{N}} tarjetas; `{{id}}` con portada propia y filtro de categoría correcto.
- [ ] `/games/{{id}}` y `/games/{{id}}/jugar` responden 200; `/salon` tiene su tab.
- [ ] Los controles ({{teclas}}) mueven el juego y la página no hace scroll.
- [ ] {{Criterio por regla/puntuación/nivel/fin de partida}}
- [ ] El HUD de React coincide con el juego ({{score, nivel, vidas | "—"}}).
- [ ] Fin de partida abre el modal con la puntuación correcta y el juego queda detenido.
- [ ] En el input de iniciales se puede escribir `P` y espacios sin afectar al juego.
- [ ] "JUGAR DE NUEVO" empieza en score 0, nivel inicial{{, 3 vidas}}.
- [ ] Botón, `P` y `Escape` pausan y reanudan; cambiar de pestaña pausa solo.
- [ ] Tras clic en PAUSA/REANUDAR, `Espacio` no vuelve a accionar el botón.
- [ ] Salir y volver a entrar no duplica loops ni acelera el juego.
- [ ] Guardar crea una fila y aparece al recargar detalle y salón; doble clic crea una sola.
- [ ] Nombre vacío o puntuación 0 no se puede guardar; el error permite reintentar.
- [ ] `best` y `plays` de `{{id}}` coinciden con el máximo y número de filas.
- [ ] Con la publishable key, `insert` en juegos no `playable`, `update` y `delete` son rechazados.
- [ ] Los demás juegos mantienen su comportamiento (placeholder o jugable).
- [ ] _(solo sin registro)_ ASTEROIDS sigue funcionando tras migrarlo al registro.
- [ ] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** entrada nueva `{{id}}`; **No:** reemplazar o activar placeholders existentes.
- **Yes:** registro genérico `id → GameDefinition`; **No:** `if` por juego.
- **Yes:** port a módulo TS con factoría; **No:** cargar el JS original con `<script>` o iframe.
- **Yes:** iniciales anónimas y `saveScore` existente; **No:** auth, Realtime, anti-trampas.
- {{Decisiones de la Fase 4: estilo, sonido, HUD, adaptación de aspecto}}

## Risks

| Riesgo                                                                | Mitigación                                                                       |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `<Activity>` de Cache Components conserva estado y re-ejecuta efectos | Cleanup completo de RAF y listeners; `lastTime` al montar; probar salir y volver |
| StrictMode monta efectos dos veces → loop doble                       | Cancelar RAF en cleanup                                                          |
| `Math.random` en render → hydration mismatch                          | Crear el motor solo en `useEffect`                                               |
| Re-render por frame                                                   | `onStats` solo cuando cambia un valor                                            |
| {{Riesgos propios: assets, sonido, aspecto, rendimiento}}             | {{…}}                                                                            |
| Puntuaciones falsificables con la publishable key                     | Aceptado; checks y RLS limitan rango y juego                                     |
````
