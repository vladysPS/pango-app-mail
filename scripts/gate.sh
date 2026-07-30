#!/usr/bin/env bash
# Puerta de verificación. Definition of Done del proyecto (regla A7 de spec/RULES.md).
# Una feature sin este script en verde NO está terminada.
set -euo pipefail

cd "$(dirname "$0")/.."

step() { printf '\n\033[1;36m▸ %s\033[0m\n' "$1"; }

step "typecheck"
npm run typecheck

step "lint"
npm run lint

step "test"
if node -e "process.exit(require('./package.json').scripts?.test ? 0 : 1)"; then
  npm test
else
  echo "  (sin tests todavía — se añaden en F04)"
fi

step "build"
npm run build

printf '\n\033[1;32m✔ Puerta superada\033[0m\n'
