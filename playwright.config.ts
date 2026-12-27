import { defineConfig } from "@playwright/test"
import { existsSync } from "node:fs"
import { loadEnvFile } from "node:process"

if (existsSync(".env")) loadEnvFile(".env")

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: "http://127.0.0.1:5173",
    viewport: { width: 1100, height: 720 },
    launchOptions: {
      executablePath: process.env.CHROME_PATH,
      args: ["--enable-unsafe-swiftshader"],
    },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:5173/api/world",
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
