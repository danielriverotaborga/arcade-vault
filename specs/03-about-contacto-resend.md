# SPEC 03 — About + formulario de contacto con Resend

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-09
> **Objective:** Portar a Next.js la página About de `references/templates/home-about/about.jsx` en `/about` y hacer que su formulario de contacto envíe un correo real al equipo vía Resend usando una Server Action.

## Scope

**In:**

- Reemplazar el placeholder `app/about/page.tsx` por el About completo, fiel a `references/templates/home-about/about.jsx`:
  - Hero "ACERCA DE ARCADE VAULT" (kicker, título, misión, 3 highlights con icono SVG pixel: HEART, BROWSER, PLANT).
  - Divider animado (`about-divider`, 24 píxeles).
  - Sección Contacto: intro (kicker, título, subtítulo, 3 tips con LED) + formulario (NOMBRE, CORREO ELECTRÓNICO, MENSAJE, botón "▶ ENVIAR MENSAJE").
  - Estado de éxito: terminal "VAULT-OS // TERMINAL" con el texto de la plantilla, saludo `GRACIAS, {NOMBRE}` y botón "ENVIAR OTRO MENSAJE".
  - Animación `shake` del formulario cuando falla la validación.
- Server Action `sendContactMessage` en `app/about/actions.ts` (`"use server"`) que valida y envía el correo con Resend.
- Correo al equipo: `to` = `CONTACT_TO_EMAIL`, `from` = `CONTACT_FROM_EMAIL`, `replyTo` = correo del usuario, asunto con el nombre, cuerpo en texto plano con nombre, correo y mensaje.
- Validación en servidor: los 3 campos requeridos (tras `trim`), formato de email, límites de longitud (nombre ≤ 80, email ≤ 254, mensaje ≤ 2000).
- Honeypot: campo oculto `website`; si viene con valor, la action responde éxito falso-positivo sin enviar.
- Estado de error en UI: si Resend falla o el servidor rechaza los datos, mensaje de error en el formulario conservando lo escrito.
- Variables de entorno: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`; archivo `.env.example` con nombres sin valores reales. `.env.local` (no versionado) con valores del desarrollador.
- Dependencia `resend` en `package.json`.
- Componentes: `app/components/ContactForm.tsx` (client), `app/components/HighlightIcon.tsx` (server). La página `/about` sigue siendo server component y reutiliza `Reveal` de SPEC 02.
- Estilos: copiar de `references/templates/home-about/styles.css` (≈ líneas 1072–1146 y el keyframe `pxblink`/`shake`) a `app/globals.css` solo las clases/keyframes que falten (`about-*`, `highlight*`, `hl-*`, `div-*`, `contact-*`, `tip*`, `terminal-success`, `term-*`, `.field textarea` si falta) con sus media queries. Lo nuevo sin clase previa, en Tailwind.

**Out of scope (para futuras specs):**

- Auto-respuesta de confirmación al usuario.
- Rate limiting por IP (Upstash u otro store).
- Guardar mensajes en DB o panel de administración.
- Verificación de dominio propio en Resend (se usa el remitente de pruebas hasta entonces).
- CAPTCHA (Turnstile/reCAPTCHA).
- Tests automatizados, i18n.
- Cambios al Nav, Home u otras páginas.

## Data model

Esta feature no introduce datos de dominio persistentes. Solo tipos de transporte del formulario, en `app/about/actions.ts`:

```ts
export interface ContactState {
  status: "idle" | "success" | "error";
  name?: string;      // nombre saludado en la terminal de éxito
  error?: string;     // mensaje legible para la UI
  values?: { name: string; email: string; msg: string }; // se devuelven en error para conservar lo escrito
}
```

- `FormData` esperado: `name`, `email`, `msg`, `website` (honeypot, debe venir vacío).
- Variables de entorno (`.env.example`):

```
RESEND_API_KEY=
CONTACT_TO_EMAIL=
CONTACT_FROM_EMAIL=onboarding@resend.dev
```

- Destinatario acordado para desarrollo: `danielrt@cre.com.bo` (solo en `.env.local`, nunca en código).

## Implementation plan

1. Instalar `resend`, crear `.env.example` y verificar que `.env.local` está ignorado por git. Verificar: `npm run build` sin errores.
2. Migrar CSS del About desde `styles.css` a `app/globals.css` (solo clases faltantes). Verificar: build limpio; clases existentes de SPEC 01/02 sin cambios.
3. Crear `app/components/HighlightIcon.tsx` y escribir `app/about/page.tsx` con hero, divider y sección de contacto (intro + `ContactForm` estático sin action). Envolver divider y contacto en `Reveal`. Verificar: `/about` renderiza igual a la plantilla, sin texto "PRÓXIMAMENTE".
4. Crear `app/about/actions.ts` con `sendContactMessage`: validación, honeypot y envío con Resend (leer `node_modules/next/dist/docs/` antes por `cacheComponents`). Verificar: con `RESEND_API_KEY` válido llega el correo al destinatario; sin variables, devuelve `status: "error"` sin lanzar excepción.
5. Conectar `ContactForm` (`useActionState`): estado pendiente (botón deshabilitado, "ENVIANDO…"), `shake` en error, mensaje de error visible, terminal de éxito con `{name.toUpperCase()}` y "ENVIAR OTRO MENSAJE" que resetea. Verificar: flujo completo manual en `/about` (éxito, validación, error de Resend simulado con API key inválida).
6. Revisión responsive (≤ 480 px sin scroll horizontal, grid de contacto apila), `npm run lint` y `npm run build` limpios.

Notas: usar `/frontend-design` para la UI; `"use client"` solo en `ContactForm` y `Reveal`; la API key solo se lee en el servidor (nunca `NEXT_PUBLIC_`).

## Acceptance criteria

- [ ] `/about` responde 200 y ya no muestra "PRÓXIMAMENTE".
- [ ] La página tiene hero con título "ACERCA DE ARCADE VAULT", 3 highlights con icono, divider de 24 píxeles y sección CONTÁCTANOS con 3 tips.
- [ ] El formulario tiene los campos NOMBRE, CORREO ELECTRÓNICO y MENSAJE, y el botón "▶ ENVIAR MENSAJE".
- [ ] Enviar con algún campo vacío no envía correo, aplica la animación `shake` y muestra un error.
- [ ] Enviar con email de formato inválido es rechazado por la Server Action (verificable con un email sin `@`).
- [ ] Enviar datos válidos con credenciales correctas entrega un correo a `CONTACT_TO_EMAIL` con `replyTo` = correo del usuario, y asunto/cuerpo con nombre, correo y mensaje.
- [ ] Tras enviar con éxito se muestra la terminal "VAULT-OS // TERMINAL" con "MENSAJE RECIBIDO… GRACIAS, {NOMBRE EN MAYÚSCULAS}".
- [ ] "ENVIAR OTRO MENSAJE" vuelve al formulario vacío.
- [ ] Con `RESEND_API_KEY` inválida o ausente se muestra un error en el formulario y los valores escritos se conservan.
- [ ] Si el campo honeypot `website` trae valor, no se envía correo.
- [ ] Mientras la action está pendiente el botón está deshabilitado y no permite doble envío.
- [ ] `RESEND_API_KEY` no aparece en el bundle del cliente (búsqueda en `.next/static` sin coincidencias) ni en el repositorio.
- [ ] `.env.example` existe con las 3 variables sin secretos; `.env.local` está en `.gitignore`.
- [ ] En ancho ≤ 480 px `/about` no tiene scroll horizontal.
- [ ] `npm run lint` y `npm run build` terminan sin errores.

## Decisions

- **Yes:** Server Action. Idiomática en Next 16, sin endpoint público adicional ni fetch manual.
- **No:** Route Handler `/api/contact`. Más código y superficie expuesta sin necesidad de reuso externo.
- **Yes:** destinatario y remitente en env vars (`CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`). Evita datos personales en el repo y facilita cambiar a dominio verificado.
- **Yes:** remitente `onboarding@resend.dev` en desarrollo. Resend solo permite enviar desde dominio verificado; el de pruebas solo entrega al correo de la cuenta Resend.
- **Yes:** honeypot + validación en servidor. Protección barata sin servicios extra.
- **No:** rate limiting y CAPTCHA ahora. Requieren infraestructura; spec aparte si hay abuso.
- **Yes:** un solo correo al equipo con `replyTo` del usuario. Responder desde el cliente de correo es directo; evita costo y riesgo de usar el sitio para enviar spam a terceros.
- **No:** auto-respuesta al usuario. Duplica envíos y permite que terceros disparen correos a direcciones ajenas.
- **Yes:** en error de Resend, mostrar error en UI conservando lo escrito. El usuario puede reintentar sin reescribir.
- **Yes:** copiar CSS de la plantilla a `globals.css`. Mismo criterio de SPEC 01/02: fidelidad al diseño.
- **Yes:** `useActionState` + componente client mínimo (`ContactForm`). Mantiene `/about` como server component.
- **Yes:** guardar la plantilla "tal cual" en textos, clases y animaciones. Pedido explícito del usuario.

## Risks

| Riesgo | Mitigación |
| ------ | ---------- |
| Remitente `onboarding@resend.dev` solo entrega al correo dueño de la cuenta Resend, no a `danielrt@cre.com.bo` si difiere | Documentar en `.env.example`; verificar dominio en Resend antes de producción (fuera de scope) |
| `RESEND_API_KEY` filtrada al cliente o commiteada | Solo se lee en `actions.ts`; sin prefijo `NEXT_PUBLIC_`; `.env.local` ignorado; criterio de aceptación de búsqueda |
| Abuso del formulario (spam) sin rate limit | Honeypot + límites de longitud; spec futura si aparece abuso |
| Inyección de cabeceras/HTML en el correo | Cuerpo en texto plano; `replyTo` solo tras validar email; asunto sin saltos de línea (se sanea el nombre) |
| `cacheComponents: true` cambia semántica de la action/página | Leer docs de Next antes del paso 4; la action no usa datos cacheados |
| Resend caído o límite de plan | Error visible en UI con valores conservados; no se pierde el texto del usuario |

## What is **not** in this spec

- Auto-respuesta al usuario.
- Rate limiting, CAPTCHA o panel de mensajes.
- Persistencia en DB de los mensajes.
- Verificación de dominio y plantillas HTML de correo.
- Tests automatizados e i18n.
- Cambios al Nav, Home, Biblioteca u otras pantallas.

Cada uno, si llega, va en su propia spec.
