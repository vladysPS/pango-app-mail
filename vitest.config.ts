import { defineConfig } from "vitest/config";

// Config propia y separada de `vite.config.ts` a propósito: los tests son de módulos puros
// (regla B9) y no deben arrastrar el plugin de React Router ni el servidor de HMR (D-019).
export default defineConfig({
  test: {
    environment: "node",
    include: ["app/**/*.test.ts"],
  },
});
