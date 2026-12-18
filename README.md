# Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```

## Variables de entorno

Antes de correr el proyecto, crear `.env.local` en la raíz (copiar `.env.example`) con estos valores:

```bash
# Resend (https://resend.com/api-keys)
RESEND_API_KEY=
CONTACT_TO_EMAIL=
# Remitente de pruebas hasta verificar dominio en Resend
CONTACT_FROM_EMAIL=

# Supabase
SUPABASE_DB_PASSWORD=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

`.env.local` no se commitea; sin estos valores el formulario de contacto y la conexión a Supabase no funcionan.

## Comandos

```bash
- `npm run dev` — dev server
- `npm run build` / `npm start`
- `npm run lint` — ESLint 10 (flat config `eslint.config.mjs`)
- No hay test runner configurado.
```
