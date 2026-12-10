import { defineConfig } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    screenshot: "only-on-failure",
  },
  webServer: {
    // Run against the production build with an ephemeral database and the
    // deterministic AI stand-in, so the suite needs no API key or network.
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      PGLITE_DIR: "memory://",
      NEXUS_AI_FAKE: "1",
      NEXUS_INSECURE_COOKIES: "1",
    },
  },
});
