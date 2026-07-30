# F05 · Envío de email (Resend + adaptador)

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f05-email-sender` |
| **Depende de** | F04 |
| **Docs del kit** | `05-webhooks.md` (patrón "no bloquear el request") |
| **Reglas críticas** | C1, C2, D4, A8, **D-005** |

## Objetivo

Que un mensaje válido salga hacia la bandeja de Pango Studio, y que un fallo de envío
**nunca** se pierda ni rompa la experiencia del merchant.

## Alcance

- [ ] Instalar **`resend`** (aprobada, regla A8).
- [ ] `app/lib/email/sender.server.ts` — interfaz:
      `interface EmailSender { send(email: OutboundEmail): Promise<{ id: string }> }`
- [ ] `ConsoleEmailSender` — vuelca el email a consola. **Default en desarrollo**, no
      necesita credenciales (ver `DECISIONS.md` D-005).
- [ ] `ResendEmailSender` — usa `RESEND_API_KEY`, `EMAIL_FROM` y `CONTACT_INBOX_EMAIL`.
- [ ] Selección por `EMAIL_SENDER` (`console` | `resend`). Si es `resend` y falta la API key
      → **fallar al arrancar con un mensaje claro**, no silenciosamente.
- [ ] `app/lib/email/send-contact-message.server.ts` — orquesta:
      `createMessage(pending)` → `send()` → `markSent(id, providerId)` /
      `markFailed(id, error)`. **Nunca lanza hacia arriba.**
- [ ] `replyTo` del email = `replyToEmail` del merchant, para poder responder directamente
      desde el correo.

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
- [ ] Con `EMAIL_SENDER=console`: el email sale por consola completo y legible.
- [ ] Con Resend real (cuando exista la cuenta): llega a la bandeja con el `replyTo` correcto.

## Riesgos y gotchas

- **La cuenta de Resend y el dominio verificado todavía no existen.** Por eso el adaptador
  `console` es el default: el desarrollo de F06–F08 no puede quedar bloqueado por DNS.
- Resend exige **dominio verificado** para el `from`. Un `from` de dominio no verificado
  falla en producción aunque funcione en el sandbox.
- El envío no debe bloquear el request más de lo razonable: si en el futuro se vuelve lento,
  pasarlo a background (patrón del kit) y dejar el `Message` en `pending`.

## Bloqueos externos

- **Cuenta de Resend + dominio verificado por DNS** (bloquea solo el envío real, no el
  desarrollo).
- Confirmar la dirección de destino — ver `DECISIONS.md` **D-008**.
