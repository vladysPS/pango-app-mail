# F07 · Adjuntos

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f07-attachments` |
| **Depende de** | F06 |
| **Docs del kit** | — |
| **Reglas críticas** | **C3** (no se persisten), D-003 |

## Objetivo

Que el merchant pueda adjuntar capturas al mensaje, sin montar infraestructura de storage.

## Alcance

- [ ] `DropZone` de Polaris en el formulario, con lista de archivos añadidos y opción de
      quitar.
- [ ] **Límites duros**, validados en el motor puro (F04) y también en cliente:
  - Máximo **3** archivos.
  - Máximo **5 MB** por archivo y **10 MB** en total.
  - Tipos permitidos: `image/png`, `image/jpeg`, `image/webp`, `application/pdf`.
- [ ] Parseo del `multipart/form-data` en el `action`.
- [ ] Los archivos se pasan a Resend como **adjuntos en base64** dentro del email.
- [ ] En `Message.attachments` se guarda **solo** `[{ filename, size, contentType }]`.
      **Jamás el contenido** (regla C3).
- [ ] Tests en el motor puro para cada límite: nº de archivos, tamaño individual, tamaño
      total y tipo no permitido.

## Fuera de alcance

- Cualquier bucket o CDN. Descartado en `DECISIONS.md` **D-003**.
- Mostrar la imagen en el historial: imposible por diseño, solo se listará el nombre.

## Criterios de aceptación

1. **Dado** 4 archivos, **cuando** se intenta enviar, **entonces** se rechaza con un error
   claro y no se envía nada.
2. **Dado** un `.exe` renombrado a `.png`, **cuando** se envía, **entonces** se rechaza por
   `contentType` — la validación no se fía de la extensión.
3. **Dado** un envío con 2 capturas, **cuando** llega el email, **entonces** las dos están
   adjuntas y abren correctamente.
4. **Dado** ese mismo mensaje en BD, **cuando** se inspecciona `attachments`, **entonces**
   contiene nombre, tamaño y tipo, y ningún dato binario.

## Puerta de verificación

```bash
npm run gate
```

Manual:
- [ ] Email recibido con los adjuntos íntegros (probado con Resend real, no con `console`).

## Riesgos y gotchas

- Resend tiene un límite global de ~40 MB por email; nuestro tope de 10 MB deja margen de
  sobra, pero **base64 infla el tamaño ~33 %**: 10 MB de archivos ≈ 13,4 MB de payload.
  Tenerlo en cuenta si algún día se sube el límite.
- El `action` con `multipart` cambia el parseo del request en React Router 7: no romper el
  camino sin adjuntos.
- Subir archivos grandes desde el iframe embebido puede dar timeouts; el tope bajo también
  protege de eso.

## Bloqueos externos

- Verificar el flujo real requiere la cuenta de Resend.
