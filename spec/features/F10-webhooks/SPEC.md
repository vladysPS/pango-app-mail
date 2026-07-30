# F10 · Webhooks: uninstalled + GDPR

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f10-webhooks` |
| **Depende de** | F03 |
| **Docs del kit** | `05-webhooks.md` |
| **Reglas críticas** | **B3**, **C4** |

## Objetivo

Que la app cumpla sus obligaciones de datos: limpiar sesiones al desinstalar y borrar los
mensajes de una tienda cuando Shopify lo pide.

## Alcance

- [ ] Revisar `app/routes/webhooks.app.uninstalled.tsx` (ya existe en el scaffold): debe
      borrar la `Session` de esa tienda y responder **200 inmediato**.
- [ ] Crear `app/routes/webhooks.gdpr.tsx` a partir de `templates/webhooks.gdpr.tsx` del kit,
      con los 3 topics en una sola ruta discriminando por `topic`:
  - `customers/data_request` → **no guardamos datos de compradores**. Loguear y 200.
  - `customers/redact` → ídem. Loguear y 200.
  - `shop/redact` → **`deleteByShop(shop)`** (regla C4). Aquí sí borramos: los `Message`
    contienen nombre y email del staff del merchant.
- [ ] Declarar el bloque `[webhooks.privacy_compliance]` en `shopify.app.toml`
      (preparado en **F02**; requiere OK de Vlad por la regla A5).
- [ ] Verificar `webhooks.app.scopes_update.tsx` del scaffold: que responda 200 y actualice
      el scope de la sesión.

## Fuera de alcance

- Webhooks de negocio (productos, pedidos): la app no reacciona a nada del catálogo.
- Cron: la app no tiene lógica dependiente del tiempo (`DECISIONS.md` D-006).

## Criterios de aceptación

1. **Dado** un webhook con HMAC inválido, **cuando** llega, **entonces** responde 401
   (lo gestiona `authenticate.webhook`).
2. **Dado** un webhook de una tienda ya desinstalada (sin contexto `admin`), **cuando**
   llega, **entonces** responde **200** y no reintenta trabajo imposible (regla B3).
3. **Dado** `shop/redact`, **cuando** se procesa, **entonces** no queda ningún `Message` de
   esa tienda.
4. **Dado** el toml, **cuando** se revisa, **entonces** cada `uri` declarada tiene una ruta
   real que responde 200.

## Puerta de verificación

```bash
npm run gate
shopify app webhook trigger --topic shop/redact
```

Manual:
- [ ] Los 3 topics GDPR disparados con el CLI devuelven 200.
- [ ] Tras `shop/redact`, la tabla `Message` no tiene filas de esa tienda.

## Riesgos y gotchas

- **200 inmediato + trabajo en background.** Si se bloquea la respuesta, Shopify reintenta y
  se duplica el trabajo.
- `shop/redact` llega **48 h después** de desinstalar, no al instante. No confundirlo con
  `app/uninstalled`.
- Los 3 GDPR van en su **propio bloque** del toml, no como `[[webhooks.subscriptions]]`.

## Bloqueos externos

- OK de Vlad para tocar `shopify.app.toml` (regla A5).
