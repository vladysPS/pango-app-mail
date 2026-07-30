# F06 · Formulario de contacto (UI)

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f06-contact-form` |
| **Depende de** | F05 |
| **Docs del kit** | `01-architecture-and-stack.md` |
| **Reglas críticas** | D3 (Polaris), D4, B8 |

## Objetivo

Cerrar el MVP: el merchant abre la app, escribe y nos llega el mensaje.

## Alcance

- [ ] Ruta `app/routes/app._index.tsx` como pantalla de contacto (la principal de la app).
- [ ] `loader`: `authenticate.admin(request)` + contexto para prellenar —
      dominio de la tienda, nombre y email del staff logueado.
- [ ] Formulario Polaris:
  - **Asunto** — `TextField`
  - **Categoría** — `Select`: Incidencia · Consulta · Petición de mejora · Facturación
  - **Mensaje** — `TextField multiline` con contador de caracteres
  - **Email de respuesta** — `TextField`, **prellenado** con el email del staff y editable
  - Botón enviar con estado de carga
- [ ] `action`: `validateContactMessage` (motor puro F04) → si falla, devolver los errores al
      formulario; si pasa, `sendContactMessage` (F05).
- [ ] Feedback: éxito → `Toast` de confirmación y formulario limpio. Fallo de envío → `Banner`
      crítico explicando que el mensaje quedó guardado y se puede reintentar (regla D4).
- [ ] Errores de validación anclados a su campo, no en un bloque genérico.

## Fuera de alcance

- Adjuntos → **F07**.
- Historial → **F08**.
- Textos en el diccionario i18n → **F09**. Aquí van en español directamente, pero
  **centralizados en un solo objeto** del archivo para que F09 sea un movimiento mecánico.

## Criterios de aceptación

1. **Dado** el admin de la dev store, **cuando** se abre la app, **entonces** lo primero que
   se ve es el formulario, con el email de respuesta ya prellenado.
2. **Dado** un formulario incompleto, **cuando** se envía, **entonces** cada error aparece
   bajo su campo y **no** se crea ninguna fila `Message`.
3. **Dado** un formulario válido, **cuando** se envía, **entonces** aparece el toast, el
   formulario se vacía y existe un `Message` en `sent`.
4. **Dado** un fallo del proveedor de email, **cuando** se envía, **entonces** el merchant ve
   un banner claro y el `Message` queda en `failed` — nunca una pantalla de error.

## Puerta de verificación

```bash
npm run gate
```

Manual:
- [ ] Probado en la dev store con `shopify app dev`: envío correcto, envío inválido y envío
      con el proveedor caído (`EMAIL_SENDER=resend` con key falsa).

## Riesgos y gotchas

- **Nada de CSS custom** (regla D3): si algo no se puede montar con Polaris, se anota en
  `DECISIONS.md` antes de escribir estilos.
- El email del staff viene de la sesión **online**; si no está disponible, el campo se deja
  vacío y obligatorio, nunca con un valor inventado.

## Bloqueos externos

- Ninguno (con `EMAIL_SENDER=console` se desarrolla y prueba entero).
