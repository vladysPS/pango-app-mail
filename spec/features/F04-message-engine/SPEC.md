# F04 · Motor puro: validación y render del email

| | |
|---|---|
| **Estado** | ✅ hecha (2026-07-30) |
| **Rama** | `feat/f04-message-engine` |
| **Depende de** | F03 |
| **Docs del kit** | `01-architecture-and-stack.md` (principio del motor puro) |
| **Reglas críticas** | **B9** (módulo puro), A7, A8 |

## Objetivo

Toda la lógica de "¿es válido este mensaje?" y "¿qué email genera?" en un módulo **sin I/O**,
testeable con Vitest. Es la pieza que justifica el `test` de la Definition of Done.

## Alcance

- [x] Instalar **`zod`** y **`vitest`** (aprobadas, regla A8). Añadir `"test": "vitest run"`
      a `package.json`.
- [x] `app/lib/message-engine.ts` — **sin Prisma, sin fetch, sin `process.env`**:
  - `contactMessageSchema` (zod): asunto 3–120 chars · categoría del enum ·
    mensaje 10–5000 chars · `replyToEmail` email válido.
  - `validateContactMessage(input)` → `{ ok: true, data }` | `{ ok: false, errors }`.
    Los errores vuelven como **claves de i18n**, no como texto (prepara F09).
  - `buildEmailSubject({ category, subject, shop })` → p.ej.
    `[Incidencia] Falla el checkout — mi-tienda.myshopify.com`
  - `buildEmailBody({ message, context })` → `{ text, html }`. El bloque de **contexto
    automático** (tienda, staff, plan, locale, fecha) se compone aquí, no en la ruta.
- [x] `app/lib/message-engine.test.ts` cubriendo: cada regla de validación (límites exactos),
      asunto por categoría, cuerpo con y sin contexto opcional, y que el HTML **escapa** el
      texto del merchant.

## Resultado (2026-07-30)

`zod@4.4.3` y `vitest@4.1.10`. **32 tests en verde** y `npm run gate` superada.
Decisiones tomadas durante la implementación: **D-019** (config de Vitest en fichero aparte),
**D-020** (etiquetas del email en español, fuera de i18n), **D-021** (forma de los errores).

La fecha entra por parámetro (`context.sentAt`): el motor no llama a `new Date()`, así sigue
siendo determinista y los tests no dependen del reloj.

## Fuera de alcance

- Enviar nada → F05. El motor **devuelve** el email; no lo manda.
- Los adjuntos → F07 (el motor recibirá su metadata entonces).
- El diccionario i18n real → F09. Aquí solo se emiten **claves**.

## Criterios de aceptación

1. **Dado** un mensaje con asunto de 2 caracteres, **cuando** se valida, **entonces** falla
   con la clave de error del asunto y no lanza excepción.
2. **Dado** un mensaje válido, **cuando** se construye el email, **entonces** el asunto
   incluye categoría y dominio de la tienda, y el cuerpo incluye el bloque de contexto.
3. **Dado** un mensaje cuyo texto contiene `<script>`, **cuando** se genera el HTML,
   **entonces** aparece escapado.
4. **Dado** `message-engine.ts`, **cuando** se inspeccionan sus imports, **entonces** no
   importa Prisma, ni `resend`, ni nada de `*.server.ts`.

## Puerta de verificación

```bash
npm test        # vitest run
npm run gate
```

## Riesgos y gotchas

- La tentación es meter aquí el `prisma.message.create`. **No.** El motor puro es lo que
  hace la app testeable; si se contamina con I/O, se pierde la única red de seguridad.
- Vitest necesita config mínima en `vite.config.ts`; no arrastrar el plugin de React si los
  tests son solo de módulos puros.

## Bloqueos externos

- Ninguno.
