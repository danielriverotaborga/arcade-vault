# SPEC 04 — Infraestructura base de Supabase

> **Status:** IMPLEMENTADO
> **Depends on:** SPEC 01, SPEC 03
> **Date:** 2026-12-11
> **Objective:** Instalar y configurar el cliente de Supabase (browser + SSR) como infraestructura base para specs futuros de autenticación, base de datos y realtime.

## Scope

**In:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr` en `package.json`.
- Variables de entorno `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (valores solo en `.env.local`, nombres en `.env.example`). Proyecto: `ogckhykvhiyriyatctcl`.
- Clientes Supabase en `app/lib/supabase/`:
  - `client.ts`: cliente de navegador (`createBrowserClient`), para client components y realtime futuro.
  - `server.ts`: cliente de servidor (`createServerClient`) con cookies de Next, para server components, Server Actions y route handlers.
  - `proxy.ts`: helper que refresca la sesión y propaga cookies.
- `proxy.ts` en la raíz (convención de Next 16, antes `middleware.ts`) que invoca el helper en todas las rutas salvo estáticos (`_next/static`, `_next/image`, `favicon.ico`, imágenes).
- Verificación de conectividad con el proyecto real, sin dejar código de verificación en el repo.

**Out of scope (para futuras specs):**

- Autenticación: login, registro, logout, `AuthForm` real, OAuth, magic link, confirmación de correo, rutas protegidas, UI de sesión en el Nav. `/auth` sigue siendo solo visual (SPEC 01).
- Base de datos: tablas, RLS, migraciones, triggers, tipos generados, reemplazo de los mocks de `app/data/*`.
- Realtime y Edge Functions.
- Uso de `service_role` o de `SUPABASE_DB_PASSWORD` en la app.
- Tests automatizados, i18n.

## Data model

Esta feature no introduce datos ni tablas. Solo configuración:

- Variables de entorno (`.env.example`):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

- URL y publishable key se obtienen del proyecto (MCP `get_project_url` / `get_publishable_keys`) y se copian solo a `.env.local`. Se usa la clave `sb_publishable_…`, no la legacy `anon`.
- Los clientes se exportan como funciones: `createClient()` en `client.ts` y `createClient()` async en `server.ts`.

## Implementation plan

1. Instalar `@supabase/supabase-js` y `@supabase/ssr`; agregar las 2 variables a `.env.example` y los valores reales a `.env.local`. Verificar: `npm run build` sin errores; `.env.local` sigue ignorado por git.
2. Crear `app/lib/supabase/client.ts` y `server.ts` (leer `node_modules/next/dist/docs/` antes por `cacheComponents` y por `cookies()` async). Verificar: compila y pasa `tsc`/lint.
3. Crear `app/lib/supabase/proxy.ts` y `proxy.ts` raíz con el matcher que excluye estáticos (confirmar en docs de Next 16 el nombre `proxy` y la API de Supabase recomendada para validar sesión, p. ej. `getClaims()`). Verificar: `/`, `/games`, `/about`, `/auth` responden 200 y el formulario de `/about` sigue enviando.
4. Verificar conectividad con un script temporal fuera del repo (scratchpad) que cree el cliente con las env vars y llame `auth.getSession()` (sin error, sesión `null`) y una petición REST al proyecto. Usar `get_advisors` del MCP para confirmar que el proyecto sigue sin tablas ni alertas nuevas. `npm run lint` y `npm run build` limpios.

Notas: el cliente de servidor se crea por petición (nunca como singleton global); `"use client"` solo donde se importe `client.ts`; ninguna ruta o componente existente cambia de comportamiento.

## Acceptance criteria

- [X] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr`.
- [X] `.env.example` lista `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sin valores; `.env.local` está ignorado por git y contiene los valores reales.
- [X] Existen `app/lib/supabase/client.ts`, `server.ts`, `proxy.ts` y `proxy.ts` en la raíz.
- [X] `/`, `/games`, `/games/bloque-buster`, `/games/bloque-buster/jugar`, `/salon`, `/about` y `/auth` responden 200 con el proxy activo.
- [X] El formulario de contacto de `/about` (SPEC 03) sigue funcionando.
- [X] Un script temporal con las env vars llama `auth.getSession()` sin error y devuelve sesión `null`.
- [X] No hay referencias a `service_role` ni a `SUPABASE_DB_PASSWORD` bajo `app/` ni en `proxy.ts` (búsqueda sin coincidencias).
- [X] La publishable key no aparece en el repositorio versionado (solo en `.env.local`).
- [X] `list_tables` del proyecto sigue vacío tras la implementación.
- [X] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** spec solo de infraestructura. Pedido del usuario: auth, DB y realtime se construyen sobre esta base en specs propios.
- **Yes:** `@supabase/ssr` con cookies. Patrón oficial para App Router; la sesión será legible en servidor cuando llegue auth.
- **No:** `@supabase/auth-helpers-nextjs`. Deprecado en favor de `@supabase/ssr`.
- **Yes:** cliente browser y server desde ahora. Evita retocar la base cuando lleguen auth y realtime.
- **Yes:** `proxy.ts` para refrescar sesión. Next 16 renombró `middleware` a `proxy`; sin refresco los tokens expiran en server components.
- **Yes:** publishable key (`sb_publishable_…`). Es la clave actual; la `anon` legacy queda sin uso.
- **No:** `service_role` en la app. Salta RLS; si hace falta, spec futura y solo en servidor.
- **No:** tablas ni migraciones aquí. Van en la spec de base de datos.
- **No:** código de verificación permanente (ruta `/api/health`, etc.). La conectividad se prueba una vez con script temporal.

## Risks

| Riesgo                                                                                 | Mitigación                                                                                                                   |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| El proxy corre en todas las rutas y añade latencia o rompe estáticos/`cacheComponents` | Matcher que excluye estáticos; verificar 200 en todas las rutas y `npm run build` limpio; leer docs de Next antes del paso 3 |
| Cookies no se propagan desde el proxy (sesiones perdidas cuando llegue auth)           | Seguir el patrón oficial de `@supabase/ssr` (devolver la `response` con las cookies); revisar al implementar auth            |
| Cliente de servidor compartido entre peticiones (fuga de sesión entre usuarios)        | Crearlo por petición; nunca singleton a nivel de módulo                                                                      |
| Env vars ausentes rompen todas las rutas vía proxy                                     | El helper falla de forma explícita con mensaje claro o deja pasar la petición; decidir y verificar en paso 3                 |
| Filtración de claves                                                                   | Solo publishable key (pública por diseño) en `NEXT_PUBLIC_*`; `.env.local` ignorado                                          |

## What is **not** in this spec

- Autenticación de cualquier tipo ni cambios en `/auth` o el Nav.
- Tablas, RLS, migraciones, tipos generados o datos en DB.
- Realtime y Edge Functions.
- Tests automatizados e i18n.

Cada uno, si llega, va en su propia spec.
