# DECISIONS · Registro de decisiones

Formato: `D-NNN` · fecha · estado (`aceptada` / `abierta` / `sustituida`).
Todo lo marcado `[ASUMIDO]` está pendiente de validación por Vlad.

---

## D-001 · Stack base: se hereda el scaffold, no se reabre
**2026-07-29 · aceptada**

React Router 7 + `@shopify/shopify-app-react-router` + Prisma + Polaris + App Bridge 4.
El kit está escrito para Remix, pero su doc `13` lo dice explícito: *todas las lecciones
aplican igual, solo cambian los imports*. No se reescribe nada por el cambio de framework.

---

## D-002 · Distribución: "custom app" no significa lo que parece
**2026-07-29 · aceptada · cerrada en F02 (2026-07-30)**

Vlad respondió "custom app para nuestros clientes" (varias tiendas). Pero en Shopify:

| Tipo | Nº de tiendas | ¿Revisión de Shopify? |
|------|---------------|----------------------|
| **Custom app** (Partner Dashboard) | **UNA sola** | No |
| **Pública sin listar** (install link directo) | Varias | No, mientras no se liste en el App Store |
| **Pública listada** (App Store) | Varias | Sí |

→ Si la app la van a instalar **varias** tiendas cliente, lo correcto es
**pública sin listar**, y `AppDistribution.AppStore` en `app/shopify.server.ts` es el
valor adecuado (es el que corresponde a distribución pública, listada o no).
`AppDistribution.SingleMerchant` limitaría la app a una tienda.

**Resuelto — OK de Vlad, 2026-07-30 (F02): pública sin listar.** Se confirma
`AppDistribution.AppStore` en `app/shopify.server.ts`. Deja de ser `[ASUMIDO]`.

Consecuencia de elegir "pública sin listar": los **webhooks GDPR siguen siendo
obligatorios** para el registro de la app, así que **F10** se mantiene en el roadmap.
En F02 se añade el bloque `[webhooks.privacy_compliance]` al toml apuntando los tres
topics a `/webhooks/gdpr`; la ruta la implementa F10.

---

## D-003 · Los adjuntos no se almacenan
**2026-07-29 · aceptada**

Viajan en base64 dentro del email de Resend (límite ~40 MB por email; se aplica un tope
propio muy inferior, ver F07). Ventaja: cero infraestructura de storage, cero coste, cero
superficie GDPR. Coste: el historial del admin **no puede mostrar la imagen**, solo el
nombre y el tamaño del archivo. Aceptado a cambio de la simplicidad.

Alternativa descartada: Shopify Files API (habría requerido el scope `write_files`).

---

## D-004 · El modelo `Message` se diseña ya para hilos
**2026-07-29 · aceptada**

El MVP solo guarda mensajes salientes del merchant, pero el modelo lleva desde el día 1
`direction` (`outbound` / `inbound`) y `threadId`, de forma que **F12** (respuestas) se
active sin migración destructiva. Coste hoy: dos columnas sin usar. Beneficio: no rehacer
la tabla ni el historial más adelante.

---

## D-005 · El envío de email va detrás de un adaptador
**2026-07-29 · aceptada**

`EmailSender` como interfaz, con dos implementaciones:

- `ConsoleEmailSender` — desarrollo. Vuelca el email a consola. **No necesita credenciales.**
- `ResendEmailSender` — producción. Requiere `RESEND_API_KEY`.

Se elige por env var. Motivo: la cuenta de Resend y el dominio verificado **todavía no
existen** (respuesta de Vlad a la pregunta 11), y sin adaptador el desarrollo de F04–F08
quedaría bloqueado por una dependencia externa.

---

## D-006 · Sin motor de sync, sin cron, sin Theme App Extension
**2026-07-29 · aceptada**

La app no calcula nada sobre el catálogo ni escribe al storefront: reacciona a una acción
del merchant y punto. Por tanto **no aplican** los capítulos `03` (metafields), `04` (theme
extensions) ni `12` (motor de sync) del kit. Se retiran del `shopify.app.toml` los
metafields y metaobjects de demo que trae el scaffold (**F02**).

---

## D-007 · `[ASUMIDO]` Sin billing
**2026-07-29 · abierta**

La app es gratuita para los clientes de Pango Studio. No entran los capítulos `07` ni `11`
del kit. Revisar si en algún momento se abre a terceros.

---

## D-008 · Email destino
**2026-07-29 · aceptada · cerrada en F05 (2026-07-30)**

Los mensajes se envían a `somos@pangostudio.com`, configurable vía `CONTACT_INBOX_EMAIL`.
Confirmar dirección real en **F05**.

**Resuelto — OK de Vlad, 2026-07-30 (F05): `somos@pangostudio.com`.** Deja de ser
`[ASUMIDO]`. El valor vive además como `DEFAULT_CONTACT_INBOX_EMAIL` en
`app/lib/email/config.ts`: si `CONTACT_INBOX_EMAIL` está vacío, se usa ese. Motivo: no es un
secreto (regla C1 habla de credenciales) y un buzón mal configurado en producción mandaría
los mensajes al vacío en vez de a alguien.

---

## D-009 · Sin campo de prioridad
**2026-07-29 · aceptada**

Vlad marcó categoría, adjuntos y email de respuesta, pero **no** prioridad. Motivo de fondo:
un selector "Urgente" crea expectativa de SLA que no está comprometido. El triaje se hace
por categoría.

---

## D-010 · `unstable_newEmbeddedAuthStrategy` no existe en React Router
**2026-07-30 · aceptada · F01**

La regla **B2** y el alcance de **F01** piden añadir `unstable_newEmbeddedAuthStrategy: true`
al bloque `future` de `app/shopify.server.ts`. **No se puede: el flag no existe** en
`@shopify/shopify-app-react-router@1.2.1`. Su `interface FutureFlags` solo declara
`expiringOfflineAccessTokens`, y añadirlo tumba el `typecheck`:

```
error TS2353: 'unstable_newEmbeddedAuthStrategy' does not exist in type 'FutureFlags'.
```

Motivo: era un flag de la era Remix. En el paquete de React Router la estrategia nueva es
el **único** comportamiento — `dist/ts/server/authenticate/admin/strategies/` solo contiene
`token-exchange` y `merchant-custom-app`; no queda rastro del OAuth authorization-code flow.

→ **El intento de B2 se cumple por defecto, sin configuración.** Se deja un comentario en
`app/shopify.server.ts` para que nadie vuelva a intentar añadir el flag.

**Reescritura de la regla B2 — OK de Vlad, 2026-07-30.** `RULES.md` B2 pasa de exigir el
flag a prohibirlo explícitamente y a describir el comportamiento real. Redacción anterior,
para el registro:

> | **B2** | **`unstable_newEmbeddedAuthStrategy: true`** (token exchange + managed install). | `02` |

Esta entrada es el requisito de trazabilidad que `RULES.md` pide para cambiar una regla.

---

## D-011 · `s-app-nav` necesita una referencia de tipos explícita
**2026-07-30 · aceptada · F01**

Al borrar la demo del scaffold desapareció la única importación de
`@shopify/app-bridge-react` del proyecto (estaba en `app/routes/app._index.tsx`, por el
`useAppBridge` del botón "Generate a product"). Con ella se fue la declaración global de
`s-app-nav`, que vive en `@shopify/app-bridge-types`, y el `typecheck` pasó a fallar en
`app/routes/app.tsx`:

```
error TS2339: Property 's-app-nav' does not exist on type 'JSX.IntrinsicElements'.
```

El resto de elementos (`s-page`, `s-section`, `s-link`…) no se ven afectados: los aporta
`@shopify/polaris-types`, que sí está en `types` del `tsconfig.json`.

→ Se añade `/// <reference types="@shopify/app-bridge-types" />` en `app/globals.d.ts`.
Así los tipos de App Bridge no dependen de que una ruta cualquiera importe el paquete.
No se toca `tsconfig.json` ni se instala nada (regla A4).

---

## D-012 · `Historial` entra en el NavMenu con página placeholder
**2026-07-30 · aceptada · F01**

F01 pide dejar el NavMenu con *Contacto* e *Historial*, pero el listado real es **F08**.
Un enlace a una ruta inexistente daría 404 desde el primer día.

→ Decisión de Vlad: los **dos** enlaces, y `app/routes/app.history.tsx` como página
"Próximamente" con `authenticate.admin`. **F08 sustituye su contenido**, no la crea.

---

## D-013 · La app se queda sin scopes, y `read_shop_info` no existe
**2026-07-30 · aceptada · F02**

El toml heredaba `write_products,write_metaobjects,write_metaobject_definitions` del
template. La app **no lee ni escribe ningún recurso de la tienda**: recibe un formulario,
guarda una fila y manda un email. → **OK de Vlad: `scopes = ""`.**

La spec de F02 proponía como alternativa "solo `read_shop_info` si hace falta el plan de
la tienda para el contexto del email". **Ese scope no existe** en la lista de access scopes
de Shopify. No hace falta: los campos básicos de `Shop` (nombre, `myshopifyDomain`, email,
`plan`, moneda, idioma) son accesibles para cualquier app autenticada sin scope alguno, que
es justo lo que B8 pide leer de la API.

Efecto colateral en `app/shopify.server.ts`: `process.env.SCOPES?.split(",")` con `SCOPES`
vacío devuelve `[""]` — un scope vacío que ensuciaría la comparación de `app/scopes_update`.
Se extrae a una constante que hace `trim` y filtra los vacíos.

Coste de cambiarlo: **cero**. Cambiar scopes fuerza re-consent a las tiendas instaladas, y
todavía no hay ninguna. Por eso se hace ahora y no después (riesgo anotado en la spec).

---

## D-014 · Un solo toml: se conserva `f33f5a…`
**2026-07-30 · aceptada · F02**

Convivían `shopify.app.toml` (`client_id = f33f5a1101cb85c7c9197b3c96d6e3b7`, dev store
`vladys-practicas`) y `shopify.app.contact-portal-partner.toml`
(`client_id = 382afabbd901e8eeb8081b74de08b8b7`, dev store `sebas-toy`): **dos apps
distintas del Partner Dashboard**, imposible de desambiguar desde el repo.

→ **OK de Vlad: se queda `shopify.app.toml`** (el que carga el CLI por defecto y el único
que traía las subscripciones de webhook). `shopify.app.contact-portal-partner.toml` se
borra. `.shopify/project.json` sigue listando los dos `client_id`, pero está en
`.gitignore` y el CLI lo regenera solo.

Si algún día resultara que la app buena era la otra: `shopify app config link`.

---

## D-015 · `application_url` queda como `CHANGEME` hasta F11
**2026-07-30 · aceptada · F02**

No hay dominio de producción todavía (bloqueo humano del ROADMAP). `application_url` y
`auth.redirect_urls` pasan de `https://example.com` a `https://CHANGEME.example.com`, con
comentario en el toml. En desarrollo es inocuo: `automatically_update_urls_on_dev = true`
hace que `shopify app dev` reescriba ambas con la URL del túnel.

**F11 debe sustituirlo por el dominio de Dokploy antes del primer `shopify app deploy`
real.** Un `deploy` con `CHANGEME` publicaría una URL rota (y con
`include_config_on_deploy = true`, la publicaría de verdad).

---

## D-016 · Detectado de paso: `DATABASE_URL` no se usa en `schema.prisma`
**2026-07-30 · aceptada · anotada en F02, ejecutada en F03**

`prisma/schema.prisma` traía el datasource hardcodeado: `url = "file:dev.sqlite"`, en vez de
`env("DATABASE_URL")`. F02 documentó la variable en `.env.example`, pero **no la leía nadie**.
Con SQLite en dev no molesta; en producción con Postgres es bloqueante.

No se tocó en F02 (regla A6, solo la feature activa). Quedaba entre **F03** y **F11**.

**Resuelto — OK de Vlad, 2026-07-30 (F03): se arregla ahora.** Razón: F03 es la feature que
toca el schema, el cambio es de una línea y quita un bloqueante de F11 con coste cero (aún no
hay ninguna instalación en producción).

- `url = env("DATABASE_URL")` en el datasource. El `provider` sigue siendo `sqlite`; el salto
  a Postgres es F11.
- Se crea un `.env` local (ya estaba en `.gitignore`) con `DATABASE_URL="file:dev.sqlite"`.
  Ojo a la ruta: en SQLite las rutas relativas se resuelven **respecto a `prisma/`**, no a la
  raíz del repo, así que `file:dev.sqlite` sigue apuntando a `prisma/dev.sqlite`.
- Verificado que el cliente Prisma carga el `.env` por su cuenta: sin exportar la variable en
  el shell, la app sigue encontrando la BD. No hace falta añadir `dotenv` (regla A4).

---

## D-017 · `threadId` se rellena en dos sentencias dentro de una transacción
**2026-07-30 · aceptada · F03**

La convención de F03 es que el mensaje que **abre** hilo lleva `threadId == id` (así F12 no
necesita backfill). Pero el `id` es un `cuid()` que genera la propia inserción: no se conoce
antes de escribir.

Opciones consideradas:

| Opción | Descartada porque |
|--------|-------------------|
| Generar el `cuid` en código | `@prisma/client` no exporta su generador; habría que instalar `cuid` (regla A4). |
| `threadId` nullable y tratar `null` como "abre hilo" | Ensucia todas las consultas de F08/F12 con un `?? id`. |
| **Insertar y actualizar dentro de `$transaction`** | ✅ elegida |

Coste: dos sentencias por mensaje nuevo. La transacción garantiza que no quede ninguna fila
con el `threadId` a medias. Cuando se pasa `threadId` explícito (respuestas de F12), es una
sola inserción.

---

## D-018 · La capa de datos no valida la categoría
**2026-07-30 · aceptada · F03**

`createMessage` recibe `category` como `string`, no como unión cerrada. La validación de qué
categorías existen es del **motor puro de F04** (regla B9): si se replicase aquí habría dos
fuentes de verdad y el motor dejaría de ser el único punto de validación.

Sí se tipan como uniones `status` y `direction`: son estado de persistencia, no entrada de
usuario, y los fija esta capa.

`createMessage` sí aplica una garantía que **no** puede delegar: serializa de los adjuntos
únicamente `filename` y `size`, descartando cualquier otra propiedad aunque quien llame pase
el contenido del archivo dentro del objeto (regla C3). Verificado con un adjunto con
`content` incluido: la fila guarda solo nombre y tamaño.

---

## D-019 · Vitest se configura en `vitest.config.ts`, no en `vite.config.ts`
**2026-07-30 · aceptada · F04**

La spec de F04 pedía "config mínima en `vite.config.ts` sin arrastrar el plugin de React".
En este proyecto son incompatibles: `vite.config.ts` ya declara `reactRouter()`, calcula el
host del HMR desde `SHOPIFY_APP_URL` y toca `process.env`. Añadir ahí el bloque `test`
haría que cada `npm test` levantase el plugin de React Router.

Vitest da precedencia a `vitest.config.ts` sobre `vite.config.ts`, así que un fichero
aparte deja los tests con lo justo: `environment: "node"` e `include: ["app/**/*.test.ts"]`.
Coste: un fichero más en la raíz. Beneficio: los tests del motor puro no dependen del
framework, coherente con la regla B9.

Los tests importan `describe`/`it`/`expect` de `vitest` explícitamente en vez de activar
`globals: true`, para no tener que añadir tipos globales al `tsconfig.json`.

---

## D-020 · Las etiquetas del email van en español y NO pasan por `app/i18n.ts`
**2026-07-30 · aceptada · F04**

`CATEGORY_EMAIL_LABELS` (`Incidencia` / `Duda` / `Mejora` / `Facturación`) y los rótulos del
bloque de contexto están escritos en español dentro del motor.

No incumple la regla D2 porque D2 habla de la **UI del admin**, que la lee el merchant. Este
texto lo lee el equipo de Pango Studio en su bandeja de entrada: traducirlo al idioma del
merchant haría que los emails entrantes llegasen en idiomas distintos según la tienda, que es
justo lo contrario de lo que quiere quien clasifica la bandeja.

Lo que **sí** son claves de i18n son los errores de validación (`errors.subject.tooShort`…),
porque esos sí se pintan en el formulario de F06 y los traduce F09.

---

## D-021 · Los errores de validación vuelven como `Record<campo, clave>`
**2026-07-30 · aceptada · F04**

`validateContactMessage` no devuelve el `ZodError` ni un array de issues, sino un objeto
plano `{ subject: "errors.subject.tooShort", … }` con **una sola clave por campo** (la
primera que falla).

Motivo: es exactamente la forma que consume Polaris en F06 (`<TextField error={…}>`), y
mantiene a zod como detalle interno del motor — si algún día cambia la librería de
validación, la firma pública no se mueve. Un campo con dos errores simultáneos no aporta
nada a la UI: el merchant corrige uno cada vez.

Los errores que no cuelgan de ningún campo (p.ej. la entrada no es un objeto) se agrupan
bajo la clave `_form`.

---

## D-022 · `OutboundEmail` y la composición del email viven en un módulo puro
**2026-07-30 · aceptada · F05**

La spec de F05 pide `EmailSender { send(email: OutboundEmail) }` en
`app/lib/email/sender.server.ts`. La **interfaz** está ahí, pero el tipo `OutboundEmail`, el
`buildOutboundEmail()` que lo compone y el volcado a consola se han sacado a
`app/lib/email/outbound.ts` — **sin sufijo `.server`**.

Motivo: `sender.server.ts` lee `process.env` y crea el cliente de Resend al importarse, así
que cualquier test que quisiera comprobar el formato del email arrastraría el entorno entero.
Con el corte, lo que se testea (composición, redacción de secretos, volcado) es puro (regla
B9) y `sender.server.ts` se queda solo con lo que hace I/O. `sender.server.ts` re-exporta
`OutboundEmail`, de modo que quien consuma el transporte importa de un único sitio.

Lo mismo con `resolveEmailConfig(env)` en `app/lib/email/config.ts`: el entorno **entra como
parámetro**. La lógica que decide si la app arranca es justo la que más conviene testear.

---

## D-023 · La config de email se valida al importar, y `EMAIL_SENDER` vacío = `console`
**2026-07-30 · aceptada · F05**

Dos decisiones sobre el "fallar al arrancar" que pide la spec:

1. **Cuándo falla.** `emailConfig` y `emailSender` se resuelven en el ámbito del módulo, no
   dentro de cada envío. Con `EMAIL_SENDER=resend` y sin `RESEND_API_KEY`/`EMAIL_FROM` el
   proceso cae al importar `sender.server.ts` con el nombre de la variable que falta.
   Consecuencia a tener presente: **el fallo salta cuando algo importa el módulo**, y hoy
   nadie lo importa todavía — el primer consumidor es la ruta de **F06**. Verificado
   forzando `EMAIL_SENDER=resend` sin credenciales.
2. **Qué pasa si la variable no está.** Se asume `console`, también en producción. La
   alternativa (exigirla siempre) rompería el `npm run dev` de un clon recién hecho, que es
   exactamente lo que D-005 quiere evitar. Riesgo asumido: un despliegue que olvide
   `EMAIL_SENDER=resend` no manda nada. Mitigación: la traza de arranque
   `[email] driver=console from=… inbox=…` lo dice en la primera línea del log, sin secretos.

---

## D-024 · El motivo del fallo se redacta y se acota antes de persistirlo
**2026-07-30 · aceptada · F05**

`Message.errorMessage` se pinta en el historial (F08) y sale en los logs, así que el texto
del error del proveedor no se guarda tal cual:

- **Redacción** (`redactSecrets`, regla C2): se borra la API key en uso y, además, cualquier
  cosa con forma de key de Resend (`re_…`) por si el error que devuelve el proveedor incluye
  una que no es la nuestra. Se ignoran los "secretos" de menos de 8 caracteres, que
  destrozarían el mensaje sin proteger nada.
- **Longitud**: se corta a 1000 caracteres. Un stack trace entero no ayuda al merchant.

Verificado con un error que contenía una key: la fila queda con `[REDACTED]` y el log
también.
