# F11 · Deploy: Dokploy + Postgres + CD

| | |
|---|---|
| **Estado** | 🚫 bloqueada (falta infraestructura) |
| **Rama** | `feat/f11-deploy` |
| **Depende de** | F09, F10 |
| **Docs del kit** | `08-deploy-dokploy.md`, `10-gotchas-and-checklist.md` |
| **Reglas críticas** | **B5**, **B6**, C1, C5 |

## Objetivo

App corriendo en producción, con Postgres, y el circuito de despliegue claro para no volver
a preguntarse "por qué no cambió nada".

## Alcance

- [ ] `prisma/schema.prisma`: `provider = "postgresql"`. Regenerar migraciones para Postgres.
- [ ] `Dockerfile` a partir del template del kit: `apk add --no-cache openssl` (Prisma en
      Alpine), devDependencies para el build, `prisma migrate deploy` al arrancar.
- [ ] `docker-compose.yml`: servicios **app** (tras Traefik) y **db** (`postgres:16-alpine`,
      volumen persistente, healthcheck, red interna no expuesta). **Sin servicio cron** —
      esta app no tiene lógica temporal (D-006).
- [ ] `.github/workflows/deploy.yml`: job **verify** (`npm run gate`) + job **deploy-shopify**
      (`shopify app deploy` con `SHOPIFY_APP_AUTOMATION_TOKEN`). `paths-ignore` para `**/*.md`
      y `spec/**`.
- [ ] Variables en Dokploy: `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SHOPIFY_APP_URL`,
      `SCOPES`, `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_INBOX_EMAIL`, `EMAIL_SENDER=resend`,
      `POSTGRES_USER/PASSWORD/DB`.
- [ ] Actualizar `application_url` y `redirect_urls` del toml al dominio real y
      `shopify app deploy`.
- [ ] Documentar en `CLAUDE.md` los **dos despliegues** y cuál toca según lo que se cambie.

## Fuera de alcance

- Cualquier cambio funcional. Esta rama es solo infraestructura.

## Criterios de aceptación

1. **Dado** un push a `main`, **cuando** corre el CI, **entonces** `verify` pasa y
   `shopify app deploy` publica config **y** extensiones.
2. **Dado** el contenedor en Dokploy, **cuando** arranca, **entonces** aplica las migraciones
   y sirve la app en el dominio.
3. **Dado** un merchant instalando desde cero en producción, **cuando** completa el flujo,
   **entonces** puede enviar un mensaje y nos llega el email real.

## Puerta de verificación

```bash
npm run gate
docker build -t contact-portal-partner .
```

Manual:
- [ ] Instalación limpia en una dev store apuntando a producción.
- [ ] Commit vivo en Dokploy = HEAD esperado.

## Riesgos y gotchas

- **Los dos despliegues.** Un cambio en `app/**` necesita redeploy de **Dokploy**; un cambio
  de scopes/toml necesita **`shopify app deploy`**. Confundirlos es el bug clásico.
- Sin `include_config_on_deploy = true`, `deploy` publica solo extensiones.
- **Lockfile de Windows + Alpine**: si el `package-lock.json` se generó en Windows, el build
  de Rollup peta con `Cannot find module @rollup/rollup-linux-x64-musl`. Fix del kit:
  `RUN rm -f package-lock.json && npm install --include=dev` en el Dockerfile.
- **502 intermitentes** tras desplegar son downtime de Dokploy, no un bug de la app.
- Migrar de SQLite a Postgres **rehace las migraciones**: la BD de dev se pierde. Es
  aceptable, pero conviene saberlo antes de ejecutarlo.

## Bloqueos externos

- Servidor Dokploy operativo.
- Dominio de producción.
- Cuenta de Resend con dominio verificado.
- Secret `SHOPIFY_APP_AUTOMATION_TOKEN` en GitHub.
