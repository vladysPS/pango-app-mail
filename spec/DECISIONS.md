# DECISIONS · Registro de decisiones

Formato: `D-NNN` · fecha · estado (`aceptada` / `abierta` / `sustituida`).
Todo lo marcado `[ASUMIDO]` está pendiente de validación por Vlad.

---

## D-001 · Stack base: se hereda el scaffold, no se reabre
**2026-07-29 · aceptada**

React Router 7 + `@shopify/shopify-app-react-router` + Prisma + Polaris + App Bridge 4.
El kit está escrito para Remix, pero su doc `13` lo dice explícito: *todas las lecciones
aplican igual, solo cambian los imports*. No se reescribe nada por el cambio de framework.

---

## D-002 · Distribución: "custom app" no significa lo que parece
**2026-07-29 · ABIERTA — necesita decisión de Vlad**

Vlad respondió "custom app para nuestros clientes" (varias tiendas). Pero en Shopify:

| Tipo | Nº de tiendas | ¿Revisión de Shopify? |
|------|---------------|----------------------|
| **Custom app** (Partner Dashboard) | **UNA sola** | No |
| **Pública sin listar** (install link directo) | Varias | No, mientras no se liste en el App Store |
| **Pública listada** (App Store) | Varias | Sí |

→ Si la app la van a instalar **varias** tiendas cliente, lo correcto es
**pública sin listar**, y `AppDistribution.AppStore` en `app/shopify.server.ts` es el
valor adecuado (es el que corresponde a distribución pública, listada o no).
`AppDistribution.SingleMerchant` limitaría la app a una tienda.

**Provisional `[ASUMIDO]`:** se mantiene `AppDistribution.AppStore`. Se resuelve en **F02**.

Consecuencia de elegir "pública sin listar": los **webhooks GDPR siguen siendo
obligatorios** para el registro de la app, así que **F10** se mantiene en el roadmap.

---

## D-003 · Los adjuntos no se almacenan
**2026-07-29 · aceptada**

Viajan en base64 dentro del email de Resend (límite ~40 MB por email; se aplica un tope
propio muy inferior, ver F07). Ventaja: cero infraestructura de storage, cero coste, cero
superficie GDPR. Coste: el historial del admin **no puede mostrar la imagen**, solo el
nombre y el tamaño del archivo. Aceptado a cambio de la simplicidad.

Alternativa descartada: Shopify Files API (habría requerido el scope `write_files`).

---

## D-004 · El modelo `Message` se diseña ya para hilos
**2026-07-29 · aceptada**

El MVP solo guarda mensajes salientes del merchant, pero el modelo lleva desde el día 1
`direction` (`outbound` / `inbound`) y `threadId`, de forma que **F12** (respuestas) se
active sin migración destructiva. Coste hoy: dos columnas sin usar. Beneficio: no rehacer
la tabla ni el historial más adelante.

---

## D-005 · El envío de email va detrás de un adaptador
**2026-07-29 · aceptada**

`EmailSender` como interfaz, con dos implementaciones:

- `ConsoleEmailSender` — desarrollo. Vuelca el email a consola. **No necesita credenciales.**
- `ResendEmailSender` — producción. Requiere `RESEND_API_KEY`.

Se elige por env var. Motivo: la cuenta de Resend y el dominio verificado **todavía no
existen** (respuesta de Vlad a la pregunta 11), y sin adaptador el desarrollo de F04–F08
quedaría bloqueado por una dependencia externa.

---

## D-006 · Sin motor de sync, sin cron, sin Theme App Extension
**2026-07-29 · aceptada**

La app no calcula nada sobre el catálogo ni escribe al storefront: reacciona a una acción
del merchant y punto. Por tanto **no aplican** los capítulos `03` (metafields), `04` (theme
extensions) ni `12` (motor de sync) del kit. Se retiran del `shopify.app.toml` los
metafields y metaobjects de demo que trae el scaffold (**F02**).

---

## D-007 · `[ASUMIDO]` Sin billing
**2026-07-29 · abierta**

La app es gratuita para los clientes de Pango Studio. No entran los capítulos `07` ni `11`
del kit. Revisar si en algún momento se abre a terceros.

---

## D-008 · `[ASUMIDO]` Email destino
**2026-07-29 · abierta**

Los mensajes se envían a `somos@pangostudio.com`, configurable vía `CONTACT_INBOX_EMAIL`.
Confirmar dirección real en **F05**.

---

## D-009 · Sin campo de prioridad
**2026-07-29 · aceptada**

Vlad marcó categoría, adjuntos y email de respuesta, pero **no** prioridad. Motivo de fondo:
un selector "Urgente" crea expectativa de SLA que no está comprometido. El triaje se hace
por categoría.
