# F08 · Historial de mensajes

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f08-history` |
| **Depende de** | F06 |
| **Docs del kit** | — |
| **Reglas críticas** | D3, D4, C4 |

## Objetivo

Que el merchant vea lo que nos ha escrito y su estado, y pueda reintentar lo que falló.

## Alcance

- [ ] Ruta `app/routes/app.history.tsx` + entrada en el `NavMenu`.
- [ ] `loader`: `listMessages(shop)` — **siempre filtrado por la tienda de la sesión**.
      Nunca se muestran mensajes de otra tienda.
- [ ] Tabla Polaris (`IndexTable` o `ResourceList`) con: fecha, categoría, asunto, estado y
      nº de adjuntos.
- [ ] `Badge` de estado: `pending` (atención) · `sent` (éxito) · `failed` (crítico).
- [ ] Detalle del mensaje: cuerpo completo, email de respuesta, nombres de los adjuntos y,
      si falló, el `errorMessage`.
- [ ] **Reintentar** en los `failed`: reusa `sendContactMessage` (F05) sin duplicar la fila.
- [ ] Paginación o límite razonable (p.ej. últimos 50) — no cargar la tabla entera.
- [ ] Estado vacío con enlace al formulario.

## Fuera de alcance

- Respuestas nuestras dentro del hilo → **F12**.
- Borrar mensajes desde la UI. El borrado es automático vía `shop/redact` (**F10**).

## Criterios de aceptación

1. **Dado** dos tiendas con mensajes, **cuando** una abre el historial, **entonces** solo ve
   los suyos.
2. **Dado** un mensaje en `failed`, **cuando** se pulsa Reintentar y el envío funciona,
   **entonces** pasa a `sent` con `sentAt` y **no** se crea una fila nueva.
3. **Dado** un merchant sin mensajes, **cuando** abre el historial, **entonces** ve un estado
   vacío accionable, no una tabla en blanco.

## Puerta de verificación

```bash
npm run gate
```

Manual:
- [ ] Reintento verificado sobre un mensaje forzado a `failed`.

## Riesgos y gotchas

- **Fuga entre tiendas**: el filtro por `shop` va en la query, no en el render. Es el fallo
  más grave posible en esta feature.
- El reintento debe ser idempotente: si el merchant pulsa dos veces, no salen dos emails.

## Bloqueos externos

- Ninguno.
