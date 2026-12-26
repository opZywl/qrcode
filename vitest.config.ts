import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    testTimeout: 30_000,
    include: ["lib/**/*.test.ts", "app/**/*.test.ts", "tests/*.test.ts"],
    env: {
      TZ: "America/Sao_Paulo",
    },
    coverage: {
      include: ["lib/**/*.ts", "app/**/*.ts"],
      exclude: ["**/*.test.ts", "lib/qr/test-*.ts"],
      reporter: ["text", "html"],
    },
  },
})
