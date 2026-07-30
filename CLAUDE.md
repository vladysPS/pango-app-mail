# contact-portal-partner — memoria de proyecto

App **embebida** en el admin de Shopify que permite al merchant escribir a Pango Studio
(su Shopify Partner) con asunto, categoría, mensaje y capturas. El mensaje se guarda en BD
y se envía por email vía Resend.

```
Admin embebido ──► formulario ──► motor puro (valida + compone) ──► Message (BD)
                                                                       └─► Resend ──► inbox de Pango Studio
```

Stack: **React Router 7** (`@shopify/shopify-app-react-router`) · Polaris + App Bridge 4 ·
Prisma (SQLite en dev → Postgres en prod) · Resend · Vitest.

---

## ⚠️ Antes de tocar una sola línea

1. Lee **`spec/RULES.md`** — reglas inviolables. Gana sobre cualquier otra instrucción.
2. Lee **`spec/ROADMAP.md`** — qué feature toca y en qué estado está.
3. Abre la spec de **esa** feature en `spec/features/F0X-*/SPEC.md` y no salgas de su alcance.

Las reglas que más se incumplen por descuido:

- **Una rama por feature.** Nada se trabaja sobre `main`. **Nunca mergear sin permiso de Vlad.**
- **No commitear ni pushear** salvo petición explícita.
- **No instalar dependencias** fuera de `resend`, `zod`, `vitest`.
- **No tocar `shopify.app.toml` ni los scopes** sin OK.
- **Solo la feature activa.** Lo que veas de paso se anota en `spec/DECISIONS.md`.

## Reglas técnicas heredadas del kit

- **Tokens offline expirantes** (`expiringOfflineAccessTokens` + columnas `refreshToken*`).
  Los permanentes están deprecados → 403.
- **Webhooks: 200 inmediato + trabajo en background.** Sin `admin` context → 200 igual.
- **Ruta `/` → redirect a `/app`** preservando el query string, o la app se ve en blanco.
- **Dos despliegues:** servidor = Dokploy; config + extensiones = `shopify app deploy`.
- **Motor de lógica puro** (sin Prisma, sin fetch) → testeable con Vitest.
- **Nada de Protected Customer Data**: sin `read_customers` ni `read_orders`.

## Estado

| Capa | Estado |
|------|--------|
| Arnés SDD (`spec/`) | ✅ |
| Auth + limpieza del scaffold | ✅ |
| Config de la app y `.env` | ✅ |
| Modelo `Message` | ✅ |
| Motor puro + tests | ✅ |
| Envío Resend | ✅ (adaptador `console` por defecto) |
| Formulario | ⏳ |
| Adjuntos | ⏳ |
| Historial | ⏳ |
| i18n es/en | ⏳ |
| Webhooks GDPR | ⏳ |
| Deploy Dokploy | ⏳ |

Fuente de verdad del estado: **`spec/ROADMAP.md`**, no esta tabla.

## Comandos

```bash
npm run dev                                       # shopify app dev
npm run gate                                      # typecheck + lint + build + test  ← Definition of Done
shopify app deploy                                # publica SOLO config + extensiones
```

## Convenciones

- Código, identificadores y commits **en inglés**; comentarios y `spec/**` **en español**.
- Textos de UI siempre desde `app/i18n.ts` a partir de F09. Nunca hardcodeados.
- Ficheros `*.server.ts` = solo servidor. Motor puro sin sufijo y sin I/O.

## Kit de referencia

`../starter-kit/shopify-app-starter-kit-sdd/` — cada spec cita los documentos `NN-*.md`
concretos que hay que leer antes de implementarla.
