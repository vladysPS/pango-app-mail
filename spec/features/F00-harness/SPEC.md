# F00 · Arnés SDD

| | |
|---|---|
| **Estado** | ✅ hecha |
| **Rama** | — (base) |
| **Depende de** | — |
| **Docs del kit** | `00-AGENT-START-HERE.md`, `README.md` |

## Objetivo

Que cualquier sesión de trabajo (humana o de agente) sepa en 30 segundos qué reglas rigen,
qué feature toca y cuándo puede darla por terminada.

## Alcance

- [x] `CLAUDE.md` — memoria de proyecto cargada en cada sesión.
- [x] `spec/PRODUCT.md` — qué es la app y para quién.
- [x] `spec/RULES.md` — reglas inviolables (proceso + kit + seguridad + código).
- [x] `spec/ROADMAP.md` — índice de features con estado, orden y dependencias.
- [x] `spec/DECISIONS.md` — ADRs, incluidos los `[ASUMIDO]` pendientes de validar.
- [x] `spec/features/F0X-*/SPEC.md` — una spec por feature.
- [x] `spec/_FEATURE-TEMPLATE.md` — plantilla para features nuevas.
- [x] `scripts/gate.sh` + `npm run gate` — la puerta de verificación.

## Fuera de alcance

- Cualquier código de la app. F00 es solo documentación y tooling.

## Criterios de aceptación

1. **Dado** un agente nuevo sin contexto, **cuando** lee `CLAUDE.md`, **entonces** sabe qué
   no puede hacer y dónde está la feature activa.
2. **Dado** el roadmap, **cuando** se elige una feature, **entonces** su spec dice qué docs
   del kit leer, qué entra, qué no y cómo se verifica.
3. **Dado** `npm run gate`, **cuando** se ejecuta, **entonces** corre typecheck, lint, test
   y build, y falla al primer error.

## Riesgos

- **Deriva del arnés.** Si `ROADMAP.md` deja de reflejar la realidad, el arnés estorba en
  vez de ayudar. Actualizarlo es parte de cerrar cada feature, no un extra.

## Bloqueos externos

- **El repo no tiene ningún commit.** `main` está en estado "unborn": todo el scaffold está
  sin trackear. Hasta que Vlad haga el commit inicial, las ramas por feature no tienen
  base sobre la que salir.
