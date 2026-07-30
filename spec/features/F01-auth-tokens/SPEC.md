# F01 · Auth, tokens y limpieza del scaffold

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f01-auth-tokens` |
| **Depende de** | F00 |
| **Docs del kit** | `02-auth-and-tokens.md`, `10-gotchas-and-checklist.md` |
| **Reglas críticas** | B1, B2, B4, A5 |

## Objetivo

Que la app abra correctamente embebida en una dev store, con la estrategia de auth
recomendada y sin el ruido de demo que trae el scaffold.

## Alcance

- [ ] `app/shopify.server.ts`: añadir **`unstable_newEmbeddedAuthStrategy: true`** al bloque
      `future`. Hoy falta — solo está `expiringOfflineAccessTokens`.
- [ ] Verificar que `prisma/schema.prisma` → `Session` tiene `expires`, `refreshToken` y
      `refreshTokenExpires`. **Ya los tiene**: confirmar y no tocar.
- [ ] Revisar `app/routes/_index/route.tsx`: la app es embebida y **`/` debe redirigir a
      `/app`** preservando `shop`, `host`, `embedded` e `id_token` (gotcha del kit: sin esto
      la app se ve en blanco al abrirla desde `/apps/<handle>`).
- [ ] Borrar las rutas y UI de demo del scaffold: `app/routes/app.additional.tsx` y el
      contenido de ejemplo de `app/routes/app._index.tsx` (crear producto, metaobjects…).
- [ ] Dejar `app/routes/app.tsx` con el `NavMenu` reducido a lo que tendrá la app:
      *Contacto* e *Historial*.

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

Manual:
- [ ] App abre embebida en la dev store.
- [ ] En la BD: `SELECT id, shop, refreshToken IS NULL FROM Session;` → `0` (tiene refresh).

## Riesgos y gotchas

- El flag solo afecta a **tokens nuevos**. Si ya hay sesiones guardadas de pruebas previas,
  borrarlas para forzar re-auth: `DELETE FROM Session WHERE refreshToken IS NULL;`
- No confundir sesión **online** (`authenticate.admin` en loaders) con **offline**
  (`unauthenticated.admin(shop)` para background).

## Bloqueos externos

- Ninguno. La dev store ya está conectada.
