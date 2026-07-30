# F09 · i18n es/en

| | |
|---|---|
| **Estado** | ⬜ pendiente |
| **Rama** | `feat/f09-i18n` |
| **Depende de** | F08 |
| **Docs del kit** | `06-i18n.md` (capa D: panel de admin) |
| **Reglas críticas** | **D2**, B8 |

## Objetivo

Que el panel salga en el idioma del merchant sin que él configure nada.

## Alcance

- [ ] `app/i18n.ts` a partir de `templates/i18n.ts` del kit:
  - `pickLocale(request)` — lee `?locale` (Shopify lo añade al cargar la app embebida) con
    fallback a `accept-language`.
  - `messages = { es: {...}, en: {...} }` y `getMessages(locale)`.
  - `dateLocale(locale)` para `toLocaleString` — nada de formatos hardcodeados (regla B8).
- [ ] Todo loader del admin devuelve `locale`.
- [ ] Migrar los textos de **F06**, **F07** y **F08** al diccionario. A partir de aquí,
      **cero texto de usuario hardcodeado** en componentes (regla D2).
- [ ] Las claves de error que emite el motor puro (F04) se resuelven contra el diccionario.
- [ ] Las etiquetas de categoría y los estados (`sent`/`failed`/`pending`) también traducidos.

## Fuera de alcance

- Idiomas más allá de es/en. Añadir uno = añadir una entrada al diccionario, sin código.
- Traducir el **contenido del email** que nos llega a nosotros: siempre en español,
  lo leemos nosotros.

## Criterios de aceptación

1. **Dado** un admin en inglés, **cuando** se abre la app, **entonces** toda la interfaz sale
   en inglés sin tocar ninguna preferencia.
2. **Dado** un admin en español, **cuando** se abre, **entonces** sale en español, y las
   fechas con formato `es-ES`.
3. **Dado** un error de validación, **cuando** se muestra, **entonces** aparece traducido —
   la clave del motor puro nunca llega cruda a la pantalla.
4. **Dado** un `grep` de los componentes, **cuando** se buscan literales de UI, **entonces**
   no queda ninguno fuera del diccionario.

## Puerta de verificación

```bash
npm run gate
```

Manual:
- [ ] App abierta con `?locale=en` y con `?locale=es`: ambas correctas y sin claves crudas.

## Riesgos y gotchas

- Es la feature con más superficie de cambio en archivos ya cerrados. Por eso va **después**
  de F08: mover textos una vez, no tres.
- Si F06/F07/F08 centralizaron sus textos en un objeto por archivo (como pide su spec), esto
  es mecánico. Si no, duele.

## Bloqueos externos

- Ninguno.
