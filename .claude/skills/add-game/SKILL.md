---
name: add-game
description: Analiza un juego de references/started-games/ y escribe la spec (Borrador) para portarlo a Arcade Vault con catálogo en Supabase, leaderboard y HUD/pausa/modal de la plataforma. Úsalo antes de integrar un juego nuevo.
disable-model-invocation: true
argument-hint: "<carpeta de references/started-games, p.ej. 03-tetris>"
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*)
---

# /add-game — Spec para integrar un juego de referencia

## Contexto de sesión

Fecha de hoy (úsala en la cabecera de la spec, nunca la adivines):
!`date +%F`

Specs existentes:
!`ls specs/ 2>/dev/null || echo "No existe specs/"`

Juegos de referencia disponibles:
!`ls references/started-games/ 2>/dev/null || echo "No existe references/started-games/"`

Migraciones existentes:
!`ls supabase/migrations/ 2>/dev/null || echo "No hay migraciones"`

Registro genérico de juegos (`app/lib/games/registry.ts`):
!`ls app/lib/games/registry.ts 2>/dev/null || echo "NO EXISTE → la spec debe incluir el paso 0 (generalizar plataforma)"`

---

Este skill **no escribe código**. Convierte un juego de `references/started-games/` en una spec lista para `/spec-impl`, empaquetando lo aprendido en SPEC 05 (port de ASTEROIDS) y SPEC 06 (catálogo + leaderboard en Supabase). La implementación sigue `integration-guide.md` (mismo directorio que este skill).

Responde en español, igual que las specs existentes. Respuestas concisas.

## Fases (en orden estricto)

### Fase 1 — Localizar el juego

`$ARGUMENTS` puede ser `03-tetris`, `03` o `tetris`. Resuelve contra el listado de arriba.

- Vacío o sin coincidencia → muestra los juegos disponibles y pregunta cuál. Para y espera.
- Si el juego ya tiene spec (`ls specs/`, buscar su slug) → avisa y pregunta si continuar.

### Fase 2 — Contexto del proyecto

Lee, en este orden:

1. `CLAUDE.md`.
2. `specs/05-juego-asteroids.md` y `specs/06-leaderboard-y-tabla-juegos.md` (convenciones, lenguaje, estados).
3. `integration-guide.md` y `spec-template.md` de este skill. (El skill `/spec` se lee en la Fase 5, antes de escribir.)
4. Última migración con seed de `games`: ids existentes, `position` máxima, covers usadas, colores.
5. `app/data/types.ts`.

Si existe `app/lib/games/registry.ts`, léelo: la spec **no** incluye el paso 0. Si no existe, el paso 0 es obligatorio.

### Fase 3 — Analizar el juego de referencia

Lee **todos** los archivos del juego (README, CLAUDE.md, HTML, JS, CSS, assets, `levels.js`…). Extrae y apunta:

- Resolución del canvas y canvases extra (p. ej. preview de siguiente pieza).
- Controles y teclas que hacen scroll (flechas, Espacio).
- Reglas, puntuación, niveles. Qué stats existen: `score`, `level`, `lives` (puede no haber → `null`).
- Estados (jugando, pausa, game over, victoria) y cómo se reinicia.
- Globals, listeners sin cleanup, `setInterval`/`setTimeout`, `Math.random` en carga (a eliminar al portar).
- Assets (sprites, sonidos), cómo se cargan, tamaño.
- HUD/overlays propios del juego (DOM o canvas).
- Aspecto del canvas frente al 4:3 de `.crt-screen`.

### Fase 4 — Preguntas

Usa `AskUserQuestion` en bloques de 3–5, recomendación primero y marcada. Nunca asumas. Cubre siempre:

1. **Identidad:** `id` (slug, no puede chocar con ids existentes), título, categoría (`ARCADE|PUZZLE|SHOOTER|VERSUS`), color (`cyan|magenta|yellow|green`). **Siempre entrada nueva** en el catálogo: no reemplazar ni activar placeholders existentes (CAÍDA, BLOQUE BUSTER…), igual que `asteroids` convive con `rocas`.
2. **Lo que no encaja:** aspecto distinto de 4:3 → letterbox dentro de 800×600 con panel lateral dibujado en el canvas; sin vidas → `lives: null` y HUD "—"; victoria final → fin de partida con su puntuación; varios niveles → mapear a `level`.
3. **Alcance del port:** estilo original o recolor neón; sonido sí/no; mecánicas a omitir; HUD propio del canvas se conserva (como en 05) o se elimina.
4. **Fuera de alcance:** si surge algo grande (multijugador, táctil, gamepad, anti-trampas) → propón spec aparte.

Para cuando puedas responder sin asumir: qué archivos cambian, cuál es el primer y último paso, cómo se verifica.

### Fase 5 — Escribir la spec

**Antes de escribir, lee el skill `/spec` como referencia** (obligatorio, cada vez, aunque ya lo conozcas):

- `.claude/skills/spec/SKILL.md`: reglas de Fase 3 y 4 (orden de secciones, errores comunes, numeración, slug, fecha, estado por defecto, validación de `Depends on`, siembra de `specs/.spec-config.yml`, mensaje de confirmación).
- `.claude/skills/spec/template.md`: forma de cada sección (cabecera, Scope, Data model, Implementation plan, Acceptance criteria, Decisions, Risks).

Si `/spec` y este skill difieren, **gana `/spec`** en estructura y flujo; este skill solo aporta el contenido específico de juegos (`spec-template.md`, `integration-guide.md`). Si no puedes leer esos archivos, para y avisa; no escribas la spec de memoria.

Luego:

1. Número = máximo existente + 1, dos dígitos. Archivo `specs/NN-juego-<id>.md`.
2. Parte de `spec-template.md` (contenido de juego) respetando la estructura de `/spec` y `template.md`: sin huecos `{{...}}` ni placeholders. Estado `Borrador` (mismo idioma que las specs existentes), `Depends on: SPEC 05, SPEC 06` (+ la del registro si ya existe), fecha del contexto. Verifica que cada spec referenciada existe en `specs/`.
3. Incluye el paso 0 solo si no existe el registro genérico.
4. Criterios de aceptación booleanos y verificables; añade los específicos del juego (reglas, puntos, niveles, fin de partida). Sin criterios aspiracionales; nada en el plan que no esté en el alcance.
5. Escribe directamente, sin pedir permiso. Si el archivo existe, pregunta.
6. Si `specs/.spec-config.yml` no existe, créalo con el contenido por defecto de la Fase 4 de `/spec`. Si existe, no lo toques.
7. Confirma: ruta, estado `Borrador`, y siguiente paso: revisar → cambiar a `Aprobado` → `/spec-impl NN-juego-<id>`. **Para aquí.** No propongas implementar.

## Reglas duras

- Nunca escribir código ni modificar `references/`.
- Nunca editar el catálogo, migraciones ni la app desde este skill: solo `specs/NN-juego-<id>.md` (y `specs/.spec-config.yml` si falta).
- Nunca escribir la spec sin haber leído antes `.claude/skills/spec/SKILL.md` y `template.md`.
- Un juego por spec. Varios juegos → varias invocaciones.
- No marcar la spec como `Aprobado`.
- No reabrir decisiones ya tomadas: siempre entrada nueva, registro genérico, iniciales anónimas, `saveScore` existente, sin Realtime ni auth.
