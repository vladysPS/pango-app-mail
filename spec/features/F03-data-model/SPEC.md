# F03 · Modelo de datos `Message`

| | |
|---|---|
| **Estado** | ✅ hecha (2026-07-30) |
| **Rama** | `feat/f03-data-model` |
| **Depende de** | F02 |
| **Docs del kit** | `01-architecture-and-stack.md` |
| **Reglas críticas** | C3, C4, D4 |

## Objetivo

Tener dónde guardar cada mensaje con su estado de envío, con el modelo ya preparado para
hilos de respuesta (D-004) sin necesitar una migración destructiva después.

## Alcance

- [x] Añadir a `prisma/schema.prisma`:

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

- [x] `npx prisma migrate dev --name add_message`
      → `prisma/migrations/20260730113428_add_message/`
- [x] Módulo `app/models/message.server.ts` con las operaciones mínimas:
      `createMessage`, `markSent`, `markFailed`, `listMessages(shop)`, `deleteByShop(shop)`.
      `deleteByShop` es la que usará `shop/redact` en **F10** (regla C4).
- [x] Extra respecto al alcance original: el datasource pasa a `env("DATABASE_URL")` y se
      crea el `.env` local — **OK de Vlad**, ver D-016.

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

### Verificación realizada (2026-07-30)

- `npx prisma migrate dev --name add_message` → aplicada + `prisma generate` OK (criterio 1).
- `npm run gate` → **verde** (typecheck · lint · build; sin tests todavía, entran en F04).
- Criterios 2, 3 y 4 comprobados con un script desechable contra una **BD aparte**
  (`dev.sqlite` no se tocó), ejercitando el módulo real:
  - `listMessages("tienda-a")` devuelve solo las filas de esa tienda, de la más reciente a la
    más antigua, y ninguna de `tienda-b` (criterio 2).
  - `deleteByShop("tienda-a")` devuelve 2 y deja la tienda a cero, sin tocar `tienda-b`
    (criterio 3).
  - Se pasó a propósito un adjunto con el contenido dentro
    (`{ filename, size, content: "AAAA..." }`) y la fila guardó
    `[{"filename":"captura.png","size":12345}]` — el contenido **no** llega a la BD
    (criterio 4, regla C3).
  - Además: `threadId == id` en el mensaje que abre hilo, y `markSent` / `markFailed`
    dejando `sent` con `sentAt` y `failed` con `errorMessage` sin lanzar (regla D4).

## Riesgos y gotchas

- El provider sigue siendo **SQLite** en dev; el cambio a Postgres es **F11**. No usar tipos
  específicos de un motor (nada de `Json` nativo — por eso `attachments` es `String`).
- `threadId` se rellena con el propio `id` en el primer mensaje. Definir esa convención
  ahora ahorra un backfill en F12.

## Bloqueos externos

- Ninguno.
