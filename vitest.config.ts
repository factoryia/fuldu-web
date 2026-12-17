import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

/**
 * Pruebas unitarias del frontend.
 *
 * Corren con `npm test` sobre jsdom, sin servidor de Next y sin backend: lo
 * que se prueba son los hooks y los componentes puros de la bandeja, con los
 * datos del servidor sustituidos por dobles. La regla de "sin tildes" del
 * repositorio aplica tambien a las pruebas.
 */
export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**"],
    // Ver test/margen-de-tiempo.ts: la maquina cargada no debe frenar el push.
    setupFiles: ["./test/margen-de-tiempo.ts", "./test/almacen-del-navegador.ts"],
    testTimeout: 20_000,
  },
});
