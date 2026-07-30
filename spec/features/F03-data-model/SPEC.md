# F03 · Modelo de datos `Message`

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f03-data-model` |
| **Depende de** | F02 |
| **Docs del kit** | `01-architecture-and-stack.md` |
| **Reglas críticas** | C3, C4, D4 |

## Objetivo

Tener dónde guardar cada mensaje con su estado de envío, con el modelo ya preparado para
hilos de respuesta (D-004) sin necesitar una migración destructiva después.

## Alcance

- [ ] Añadir a `prisma/schema.prisma`:

```prisma
model Message {
  id            String   @id @default(cuid())
  shop          String                    // dominio myshopify de la tienda
  threadId      String                    // = id del primer mensaje. Prepara F12
  direction     String   @default("outbound")  // outbound | inbound
  subject       String
  category      String                    // incident | question | improvement | billing
  body          String
  replyToEmail  String                    // editable por el merchant
  senderName    String?                   // staff logueado
  senderEmail   String?
  attachments   String?                   // JSON: [{ filename, size }] — sin contenido (C3)
  status        String   @default("pending")  // pending | sent | failed
  errorMessage  String?
  sentAt        DateTime?
  createdAt     DateTime @default(now())

  @@index([shop, createdAt])
  @@index([threadId])
}
```

- [ ] `npx prisma migrate dev --name add_message`
- [ ] Módulo `app/models/message.server.ts` con las operaciones mínimas:
      `createMessage`, `markSent`, `markFailed`, `listMessages(shop)`, `deleteByShop(shop)`.
      `deleteByShop` es la que usará `shop/redact` en **F10** (regla C4).

## Fuera de alcance

- Cualquier UI → F06/F08.
- El envío → F05.
- Campos de respuesta (`readAt`, autor interno) → F12.

## Criterios de aceptación

1. **Dado** el schema, **cuando** se corre `prisma migrate dev`, **entonces** aplica sin
   error y `prisma generate` produce los tipos.
2. **Dado** un mensaje guardado, **cuando** se consulta por `shop`, **entonces** solo
   devuelve mensajes de esa tienda — nunca de otra.
3. **Dado** `deleteByShop`, **cuando** se ejecuta, **entonces** no queda ninguna fila de esa
   tienda.
4. **Dado** el campo `attachments`, **cuando** se inspecciona, **entonces** contiene solo
   nombre y tamaño, **jamás** el contenido del archivo (regla C3).

## Puerta de verificación

```bash
npx prisma migrate dev --name add_message
npm run gate
```

## Riesgos y gotchas

- El provider sigue siendo **SQLite** en dev; el cambio a Postgres es **F11**. No usar tipos
  específicos de un motor (nada de `Json` nativo — por eso `attachments` es `String`).
- `threadId` se rellena con el propio `id` en el primer mensaje. Definir esa convención
  ahora ahorra un backfill en F12.

## Bloqueos externos

- Ninguno.
