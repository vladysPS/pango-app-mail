# F12 · Hilos de respuesta (fase 2)

| | |
|---|---|
| **Estado** | 🚫 bloqueada (fase 2, no empezar sin decisión de Vlad) |
| **Rama** | `feat/f12-threads` |
| **Depende de** | F11 |
| **Docs del kit** | `05-webhooks.md` |
| **Reglas críticas** | C1, C2, C4 |

## Objetivo

Que Pango Studio pueda responder y que el merchant lea la respuesta **dentro** del admin,
convirtiendo el formulario en una conversación.

> Esta feature está escrita ahora solo para que el modelo de datos de **F03** no cierre
> puertas. **No se implementa en la v1.**

## Alcance previsto

- [ ] Aprovechar `threadId` y `direction` de `Message` (ya existen desde F03, ver D-004).
- [ ] Vía de entrada de nuestras respuestas — **decisión pendiente**:
  - **(a)** Webhook de entrada de Resend: respondemos por email y el reply se parsea a un
    `Message` `inbound`. Cómodo para nosotros, frágil de parsear (citas, firmas).
  - **(b)** Backoffice propio autenticado. Robusto, pero es construir una app aparte.
  - **(c)** Un canal intermedio (Slack, Linear) que escribe vía API. Depende de terceros.
- [ ] Vista de conversación en el admin: mensajes del hilo en orden, con autor y fecha.
- [ ] Indicador de respuestas no leídas (campo `readAt`, migración aditiva).
- [ ] Notificar al merchant. Ojo: el admin de Shopify **no tiene notificaciones push para
      apps**; sería email al merchant o un badge dentro de la app.

## Criterios de aceptación (borrador)

1. **Dado** un hilo con respuesta, **cuando** el merchant abre el historial, **entonces** ve
   la conversación completa en orden cronológico.
2. **Dado** `shop/redact`, **cuando** se procesa, **entonces** se borra el hilo **entero**,
   incluidas nuestras respuestas (regla C4).

## Riesgos

- Parsear respuestas de email (opción a) arrastra citas, firmas y HTML sucio. Es la vía
  barata y la que más deuda genera.
- Un backoffice propio (opción b) duplica auth, permisos y despliegue: es un proyecto, no
  una feature.

## Bloqueos externos

- Decisión de Vlad sobre la vía de entrada (a/b/c) antes de escribir una sola línea.
