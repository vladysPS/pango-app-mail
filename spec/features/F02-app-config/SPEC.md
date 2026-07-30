# F02 · Config de la app y entorno

| | |
|---|---|
| **Estado** | ✅ hecha (2026-07-30) |
| **Rama** | `feat/f02-app-config` |
| **Depende de** | F01 |
| **Docs del kit** | `05-webhooks.md`, `08-deploy-dokploy.md`, `10-gotchas-and-checklist.md` |
| **Reglas críticas** | **A5** (nada de esto se toca sin OK de Vlad), B6, B7, B10, C1 |

## Objetivo

Dejar `shopify.app.toml` y las variables de entorno reflejando la app real, sin restos del
template y sin pedir permisos que no usamos.

## Alcance

- [x] **Resolver D-002** con Vlad: custom (1 tienda) vs pública sin listar (N tiendas).
      Ajustar `AppDistribution` en `app/shopify.server.ts` según la respuesta.
      → **Pública sin listar**; `AppDistribution.AppStore` se confirma. D-002 cerrada.
- [x] **Recortar `scopes`.** Hoy pide `write_products,write_metaobjects,write_metaobject_definitions`
      — herencia del template. La app **no escribe nada en la tienda**. Propuesta: dejar los
      scopes vacíos o solo `read_shop_info` si hace falta el plan de la tienda para el
      contexto del email. Confirmar con Vlad antes de aplicar.
      → **`scopes = ""`**. `read_shop_info` **no existe** como scope; los datos del shop se
      leen sin ninguno. Ver **D-013**.
- [x] Eliminar del toml los bloques de demo: `[product.metafields.app.demo_info]` y
      `[metaobjects.app.example]` (ver `DECISIONS.md` D-006).
- [x] Añadir el bloque **`[webhooks.privacy_compliance]`** apuntando los 3 GDPR a
      `/webhooks/gdpr` (la ruta se implementa en **F10**).
- [x] Confirmar `include_config_on_deploy = true` (ya está).
- [x] `application_url` y `auth.redirect_urls` con el dominio real, o
      `https://CHANGEME.example.com` documentado como pendiente. → **`CHANGEME`**, D-015.
- [x] Crear **`.env.example`** con: `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`,
      `SHOPIFY_APP_URL`, `SCOPES`, `DATABASE_URL`, `RESEND_API_KEY`, `CONTACT_INBOX_EMAIL`,
      `EMAIL_SENDER` (`console` | `resend`), `POSTGRES_USER/PASSWORD/DB`. Todos vacíos.
      → Añadidas además `EMAIL_FROM` (la piden F05 y F11, faltaba en esta lista) y
      `SHOP_CUSTOM_DOMAIN` (la lee `shopify.server.ts`).
- [x] Confirmar que `.env` está en `.gitignore`.
      → Sí, pero la línea `.env.*` **también ignoraba `.env.example`**. Añadido `!.env.example`.
- [x] Decidir qué hacer con los **dos toml** que conviven: `shopify.app.toml` y
      `shopify.app.contact-portal-partner.toml` tienen **`client_id` distintos**. Hay que
      quedarse con uno. → Se conserva `shopify.app.toml` (`f33f5a…`). Ver **D-014**.

## Fuera de alcance

- Implementar las rutas de webhook → **F10**.
- Dockerfile, compose y CD → **F11**.

## Criterios de aceptación

1. **Dado** el toml, **cuando** se revisa, **entonces** no queda ningún bloque de demo y los
   scopes son exactamente los que la app usa.
2. **Dado** `shopify app deploy`, **cuando** se ejecuta, **entonces** publica config y no
   solo extensiones (`include_config_on_deploy = true`).
3. **Dado** `.env.example`, **cuando** alguien clona el repo, **entonces** sabe todas las
   variables que necesita y ninguna trae un valor real.

## Puerta de verificación

```bash
npm run gate
shopify app config link     # confirma que el client_id es el correcto
```

Manual:
- [ ] `shopify app dev` arranca sin avisos de config.
- [ ] `git status` no muestra `.env`.

## Riesgos y gotchas

- **Cambiar scopes fuerza re-consent** a las tiendas ya instaladas. Con la app aún sin
  clientes reales el coste es cero; hacerlo **ahora**, no después.
- **PCD**: no añadir jamás `read_customers` ni `read_orders`. No los necesitamos y bloquean
  la publicación (regla B10).
- Sin `include_config_on_deploy = true`, `deploy` publica solo extensiones y los cambios de
  scopes/URLs/webhooks no llegan nunca.

## Bloqueos externos

- Decisión de Vlad sobre **D-002** (distribución) y sobre los scopes finales.
- Dominio de producción.
