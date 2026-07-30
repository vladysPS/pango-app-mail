# F01 · Auth, tokens y limpieza del scaffold

| | |
|---|---|
| **Estado** | ✅ hecha (2026-07-30) — puerta verde + verificación manual OK por Vlad. Pendiente solo el merge (regla A2). |
| **Rama** | `feat/f01-auth-tokens` |
| **Depende de** | F00 |
| **Docs del kit** | `02-auth-and-tokens.md`, `10-gotchas-and-checklist.md` |
| **Reglas críticas** | B1, B2, B4, A5 |

## Objetivo

Que la app abra correctamente embebida en una dev store, con la estrategia de auth
recomendada y sin el ruido de demo que trae el scaffold.

## Alcance

- [x] ~~`app/shopify.server.ts`: añadir **`unstable_newEmbeddedAuthStrategy: true`**~~
      **NO APLICA en este stack.** El flag no existe en `@shopify/shopify-app-react-router`;
      la estrategia nueva es el único comportamiento del paquete. Ver **D-010**. Se deja
      comentario en el fichero para que nadie lo reintente.
- [x] Verificar que `prisma/schema.prisma` → `Session` tiene `expires`, `refreshToken` y
      `refreshTokenExpires`. **Confirmado, sin tocar.**
- [x] `app/routes/_index/route.tsx`: `/` redirige a `/app` con el query string íntegro
      cuando llega cualquiera de `shop`, `host`, `embedded` o `id_token` (antes solo
      miraba `shop`). Copy de demo sustituido por el de Pango Studio.
- [x] Borradas las rutas y UI de demo: `app/routes/app.additional.tsx` (fichero eliminado)
      y el contenido de ejemplo de `app/routes/app._index.tsx` (productCreate, metaobjects,
      paneles "App template specs" / "Next steps"). También el CSS muerto de `.list`.
- [x] `app/routes/app.tsx` con el `NavMenu` en *Contacto* (`/app`) e *Historial*
      (`/app/history`, placeholder — ver **D-012**).
- [x] `app/globals.d.ts`: referencia de tipos a `@shopify/app-bridge-types`, necesaria tras
      quitar la demo para que `s-app-nav` siga tipando. Ver **D-011**.

## Fuera de alcance

- Cambiar `scopes` o `shopify.app.toml` → **F02** (y requiere OK de Vlad, regla A5).
- El formulario en sí → **F06**.
- Decidir `AppDistribution` → **F02** (ver `DECISIONS.md` D-002).

## Criterios de aceptación

1. **Dado** `shopify app dev` contra la dev store, **cuando** se abre la app desde el admin,
   **entonces** carga embebida sin pantalla en blanco ni bounce de OAuth.
2. **Dado** el flujo de instalación, **cuando** se completa, **entonces** la fila `Session`
   creada tiene `refreshToken` **no nulo** (token expirante, no el deprecado).
3. **Dado** el admin, **cuando** se navega por el menú, **entonces** no queda ninguna
   pantalla de demo del template.

## Puerta de verificación

```bash
npm run gate
```

Manual (verificado por Vlad, 2026-07-30):
- [x] App abre embebida en la dev store.
- [x] En la BD: `SELECT id, shop, refreshToken IS NULL FROM Session;` → `0` (tiene refresh).

## Riesgos y gotchas

- El flag solo afecta a **tokens nuevos**. Si ya hay sesiones guardadas de pruebas previas,
  borrarlas para forzar re-auth: `DELETE FROM Session WHERE refreshToken IS NULL;`
- No confundir sesión **online** (`authenticate.admin` en loaders) con **offline**
  (`unauthenticated.admin(shop)` para background).

## Bloqueos externos

- Ninguno. La dev store ya está conectada.
