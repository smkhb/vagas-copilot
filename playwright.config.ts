import { defineConfig, devices } from "@playwright/test";

// Testes de ponta a ponta (e2e): abrem o app num navegador de verdade e clicam como uma pessoa.
// Rodam só localmente (npm run test:e2e), usando a conta demo do .env.local.
export default defineConfig({
  testDir: "e2e",
  // Os testes mexem na mesma conta demo: um de cada vez.
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Sobe o "npm run dev" se ele ainda não estiver rodando.
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
