# ROADMAP · Features

Se ataca **una feature cada vez**, en su propia rama, en el orden de la tabla.
Ninguna feature empieza si su dependencia no está en ✅.

Estados: ⬜ pendiente · 🟡 en curso · ✅ hecha · 🚫 bloqueada (falta acción humana)

| ID | Feature | Rama | Dep. | Estado |
|----|---------|------|------|--------|
| **F00** | [Arnés SDD](features/F00-harness/SPEC.md) | — | — | ✅ |
| **F01** | [Auth, tokens y limpieza del scaffold](features/F01-auth-tokens/SPEC.md) | `feat/f01-auth-tokens` | F00 | ✅ |
| **F02** | [Config de la app y entorno](features/F02-app-config/SPEC.md) | `feat/f02-app-config` | F01 | ✅ |
| **F03** | [Modelo de datos `Message`](features/F03-data-model/SPEC.md) | `feat/f03-data-model` | F02 | ✅ |
| **F04** | [Motor puro: validación y render del email](features/F04-message-engine/SPEC.md) | `feat/f04-message-engine` | F03 | ✅ |
| **F05** | [Envío de email (Resend + adaptador)](features/F05-email-sender/SPEC.md) | `feat/f05-email-sender` | F04 | ✅ |
| **F06** | [Formulario de contacto (UI)](features/F06-contact-form/SPEC.md) | `feat/f06-contact-form` | F05 | ⬜ |
| **F07** | [Adjuntos](features/F07-attachments/SPEC.md) | `feat/f07-attachments` | F06 | ⬜ |
| **F08** | [Historial de mensajes](features/F08-history/SPEC.md) | `feat/f08-history` | F06 | ⬜ |
| **F09** | [i18n es/en](features/F09-i18n/SPEC.md) | `feat/f09-i18n` | F08 | ⬜ |
| **F10** | [Webhooks: uninstalled + GDPR](features/F10-webhooks/SPEC.md) | `feat/f10-webhooks` | F03 | ⬜ |
| **F11** | [Deploy: Dokploy + Postgres + CD](features/F11-deploy/SPEC.md) | `feat/f11-deploy` | F09, F10 | 🚫 |
| **F12** | [Hilos de respuesta (fase 2)](features/F12-threads/SPEC.md) | `feat/f12-threads` | F11 | 🚫 |

## Camino crítico al MVP funcionando en local

`F01 → F02 → F03 → F04 → F05 → F06`

Con esas seis, un merchant ya puede enviarnos un mensaje desde una dev store.
F07/F08/F09 lo completan; F10/F11 lo llevan a producción.

## Bloqueos que dependen de Vlad (no de código)

| Bloqueo | Bloquea |
|---------|---------|
| ~~Commit inicial del scaffold~~ — resuelto, `f5e65e5` en `main` (2026-07-30) | — |
| Cuenta de Resend + dominio verificado por DNS | Solo el **envío real**. F05 está hecha con el adaptador `console`; F06–F08 no quedan bloqueadas |
| Dominio de producción definitivo — el toml queda con `CHANGEME`, ver D-015 | **F11** |
| Servidor Dokploy operativo | **F11** |
| ~~Decidir distribución real: custom (1 tienda) vs pública sin listar (N tiendas)~~ — resuelto: **pública sin listar** (D-002, 2026-07-30) | — |
| ~~Confirmar el buzón de destino~~ — resuelto: `somos@pangostudio.com` (D-008, 2026-07-30) | — |

## Protocolo por feature

1. `git checkout -b feat/f0X-slug`
2. Abrir `spec/features/F0X-*/SPEC.md` y leer los docs del kit que cita.
3. Implementar **solo** lo que está en su alcance.
4. `npm run gate` → verde.
5. Verificación manual descrita en la spec.
6. Marcar ✅ aquí y anotar en `DECISIONS.md` lo que se decidió sobre la marcha.
7. **Parar y avisar a Vlad.** El merge lo autoriza él (regla A2).
