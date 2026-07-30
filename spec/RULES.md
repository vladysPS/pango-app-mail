# RULES · Reglas inviolables

> Fuente de verdad del proyecto. Si algo aquí choca con una feature, **gana esta página**.
> Cambiar una regla requiere una entrada nueva en `DECISIONS.md` y el OK de Vlad.

---

## A. Proceso de trabajo (impuestas por Vlad)

| # | Regla |
|---|-------|
| **A1** | **Una rama por feature.** `feat/f0X-slug`. Nunca se trabaja directamente sobre `main`. |
| **A2** | **Prohibido mergear a `main` sin permiso explícito de Vlad.** |
| **A3** | **Prohibido `git commit` y `git push` sin que Vlad lo pida.** |
| **A4** | **Prohibido instalar dependencias nuevas** fuera de la lista aprobada (ver A8). Cualquier otra requiere OK previo. |
| **A5** | **Prohibido tocar `shopify.app.toml` o los `scopes` sin OK explícito.** Cambiar scopes fuerza re-consent a los merchants ya instalados. |
| **A6** | **Solo la feature activa.** Prohibido refactorizar o "mejorar de paso" código de otras features. Lo que se detecte se anota en `DECISIONS.md` y se sigue. |
| **A7** | **Definition of Done:** `npm run gate` en verde = `typecheck` + `lint` + `build` + `test` (Vitest). Una feature sin la puerta verde no está hecha. |
| **A8** | Dependencias **aprobadas de antemano**: `resend`, `zod`, `vitest`. Nada más. |

## B. Reglas técnicas del kit (no negociables)

| # | Regla | Doc |
|---|-------|-----|
| **B1** | **Tokens offline EXPIRANTES.** `expiringOfflineAccessTokens: true` + columnas `refreshToken` / `refreshTokenExpires` en `Session`. Los permanentes están deprecados → 403. | `02` |
| **B2** | **Auth embebida = token exchange + managed install.** En `@shopify/shopify-app-react-router` es el **único** comportamiento: no hay flag que activar. **No añadir `unstable_newEmbeddedAuthStrategy`** al bloque `future` — era de la era Remix, no existe en `FutureFlags` y rompe el `typecheck`. Ver `DECISIONS.md` D-010. | `02` |
| **B3** | **Webhooks: responder 200 inmediato y trabajar en background.** Sin contexto `admin` (tienda desinstalada) → 200 igualmente, nunca reintentar lo imposible. | `05` |
| **B4** | **Toda app embebida necesita la ruta `/` → redirect a `/app`** preservando el query string (`shop`, `host`, `embedded`, `id_token`). Sin ella la app se ve en blanco. | `10` |
| **B5** | **Dos despliegues distintos.** Servidor = Dokploy (Docker Compose). Config + extensiones = `shopify app deploy`. No confundirlos. | `08` |
| **B6** | **`include_config_on_deploy = true`** en el toml, o `deploy` no publica scopes/URLs/webhooks. | `08` |
| **B7** | **Pedir el scope del recurso dueño**, no el genérico (p.ej. `write_products` para metafields de PRODUCT). | `02` |
| **B8** | **Moneda, locale e idioma se leen de la API**, nunca se hardcodean. | `01` |
| **B9** | **Motor de lógica como módulo puro** (sin Prisma, sin `fetch`): valida y construye objetos. Lo llaman las rutas (real) y los tests (mock). | `01` |
| **B10** | **Protected Customer Data (PCD)**: no pedir `read_customers` / `read_orders` ni tocar datos personales de compradores. No los necesitamos y bloquean la publicación. | `13` |

## C. Seguridad y datos

| # | Regla |
|---|-------|
| **C1** | **Cero secretos en el repo.** Todo por `.env`; `.env.example` documenta las variables con valor vacío. `.env` en `.gitignore`. |
| **C2** | **Nunca loguear tokens, API keys ni el `accessToken` de sesión.** |
| **C3** | Los adjuntos **no se persisten**: viajan en el email y se descartan. En BD solo queda nombre y tamaño. |
| **C4** | `shop/redact` (GDPR) **debe borrar todos los `Message` de esa tienda**. Guardamos datos identificables del staff del merchant. |
| **C5** | El endpoint de cron, si existe, va protegido por `CRON_SECRET` en `Authorization: Bearer`. |

## D. Código

| # | Regla |
|---|-------|
| **D1** | **Código, nombres de variables y commits en inglés.** Comentarios y documentación (`spec/**`, `CLAUDE.md`) **en español**. |
| **D2** | **UI del admin siempre vía diccionario i18n** (`app/i18n.ts`). Prohibido texto de usuario hardcodeado en los componentes a partir de **F09**. |
| **D3** | **Polaris + App Bridge**, sin CSS custom salvo justificación en `DECISIONS.md`. |
| **D4** | Nunca lanzar hacia el usuario un error crudo: el fallo de envío se captura, se persiste como `failed` y se muestra como estado. |
| **D5** | Prohibido cambiar de framework, ORM o UI kit. React Router 7 + Prisma + Polaris están cerrados. |

---

## Comandos de la puerta

```bash
npm run gate         # typecheck + lint + build + test  ← la única señal de "hecho"
```
