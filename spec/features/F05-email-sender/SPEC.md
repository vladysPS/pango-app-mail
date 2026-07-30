# F05 · Envío de email (Resend + adaptador)

| | |
|---|---|
| **Estado** | ✅ hecha (2026-07-30) |
| **Rama** | `feat/f05-email-sender` |
| **Depende de** | F04 |
| **Docs del kit** | `05-webhooks.md` (patrón "no bloquear el request") |
| **Reglas críticas** | C1, C2, D4, A8, **D-005** |

## Objetivo

Que un mensaje válido salga hacia la bandeja de Pango Studio, y que un fallo de envío
**nunca** se pierda ni rompa la experiencia del merchant.

## Alcance

- [x] Instalar **`resend`** (aprobada, regla A8).
- [x] `app/lib/email/sender.server.ts` — interfaz:
      `interface EmailSender { send(email: OutboundEmail): Promise<{ id: string }> }`
- [x] `ConsoleEmailSender` — vuelca el email a consola. **Default en desarrollo**, no
      necesita credenciales (ver `DECISIONS.md` D-005).
- [x] `ResendEmailSender` — usa `RESEND_API_KEY`, `EMAIL_FROM` y `CONTACT_INBOX_EMAIL`.
- [x] Selección por `EMAIL_SENDER` (`console` | `resend`). Si es `resend` y falta la API key
      → **fallar al arrancar con un mensaje claro**, no silenciosamente.
- [x] `app/lib/email/send-contact-message.server.ts` — orquesta:
      `createMessage(pending)` → `send()` → `markSent(id, providerId)` /
      `markFailed(id, error)`. **Nunca lanza hacia arriba.**
- [x] `replyTo` del email = `replyToEmail` del merchant, para poder responder directamente
      desde el correo.

## Resultado (2026-07-30)

`resend@6.18.1`. **58 tests en verde** (32 de F04 + 26 nuevos) y `npm run gate` superada.

| Fichero | Qué es |
|---------|--------|
| `app/lib/email/config.ts` | **Puro.** `resolveEmailConfig(env)`: driver, `from`, buzón y key, o error claro. |
| `app/lib/email/outbound.ts` | **Puro.** `OutboundEmail`, `buildOutboundEmail()`, `redactSecrets()`, volcado a consola. |
| `app/lib/email/sender.server.ts` | `EmailSender` + `ConsoleEmailSender` / `ResendEmailSender` + el singleton del proceso. Único fichero con `process.env` y red. |
| `app/lib/email/send-contact-message.server.ts` | La orquestación. `sendContactMessage(input, sender?)` → `{ ok, messageId, providerId }` \| `{ ok: false, messageId, errorMessage }`. |

Decisiones tomadas: **D-008** (cerrada: `somos@pangostudio.com`), **D-022** (el tipo y la
composición del email en un módulo puro), **D-023** (validación al importar y `console` como
default), **D-024** (redacción y recorte del `errorMessage`).

Notas de implementación:

- El reloj entra por parámetro (`sentAt`), igual que en F04: la fecha del email y el
  `Message.sentAt` de BD son el mismo instante.
- `sendContactMessage` acepta un `sender` opcional como segundo argumento. Sirve al
  reintento de F08 y a los tests; por defecto usa el del entorno.
- El SDK de Resend **no lanza** en los errores de la API: los devuelve en `error`. El
  adaptador los convierte en excepción para que la orquestación tenga un solo camino de fallo.
- `attachments` ya se acepta en la entrada y se pasa a `createMessage` (solo nombre y tamaño,
  regla C3). Meterlos **dentro del email** sigue siendo F07.

## Fuera de alcance

- El formulario que lo dispara → F06.
- Reintento manual desde el historial → F08.
- Adjuntos en el email → F07.

## Criterios de aceptación

1. **Dado** `EMAIL_SENDER=console`, **cuando** se envía un mensaje, **entonces** el email
   aparece en consola y el `Message` queda en `sent`, sin necesitar credenciales.
2. **Dado** `EMAIL_SENDER=resend` con una API key inválida, **cuando** se envía, **entonces**
   el `Message` queda en `failed` con `errorMessage` poblado y el merchant ve un aviso —
   la petición no devuelve un 500.
3. **Dado** cualquier envío, **cuando** se revisan los logs, **entonces** no aparece la API
   key ni ningún token (regla C2).
4. **Dado** un email recibido, **cuando** se pulsa "Responder", **entonces** el destinatario
   es el `replyToEmail` que puso el merchant.

## Puerta de verificación

```bash
npm run gate
```

Manual:
- [x] Con `EMAIL_SENDER=console`: el email sale por consola completo y legible.
- [ ] Con Resend real (cuando exista la cuenta): llega a la bandeja con el `replyTo` correcto.
      **Pendiente del bloqueo externo** (Vlad confirma el 2026-07-30 que la cuenta no existe aún).

### Verificación ejecutada (2026-07-30)

Contra la BD local (SQLite), con un fichero de prueba temporal que se borró después:

| Criterio | Resultado |
|----------|-----------|
| 1 · `console` → `sent` | ✅ email volcado completo; fila `status=sent`, `sentAt` = el inyectado, `errorMessage=null`, `threadId == id`. |
| 2 · fallo de envío | ✅ `sendContactMessage` devuelve `ok: false` **sin lanzar**; fila en `failed` con el motivo. |
| 3 · sin secretos en logs | ✅ un error que traía `re_supersecret…` quedó como `[REDACTED]` en el log y en BD. |
| 4 · `replyTo` | ✅ `replyTo: merchant@mi-tienda.com`, no el buzón de Pango Studio. |
| Fail-fast | ✅ `EMAIL_SENDER=resend` sin credenciales → `EmailConfigError: EMAIL_SENDER=resend requires EMAIL_FROM…` al importar. |

## Riesgos y gotchas

- **La cuenta de Resend y el dominio verificado todavía no existen.** Por eso el adaptador
  `console` es el default: el desarrollo de F06–F08 no puede quedar bloqueado por DNS.
- Resend exige **dominio verificado** para el `from`. Un `from` de dominio no verificado
  falla en producción aunque funcione en el sandbox.
- El envío no debe bloquear el request más de lo razonable: si en el futuro se vuelve lento,
  pasarlo a background (patrón del kit) y dejar el `Message` en `pending`.

## Bloqueos externos

- **Cuenta de Resend + dominio verificado por DNS** — sigue abierto (confirmado por Vlad el
  2026-07-30). Bloquea solo el envío real: con `EMAIL_SENDER=console`, F06–F08 avanzan igual.
- ~~Confirmar la dirección de destino~~ — resuelto: `somos@pangostudio.com` (**D-008**).
