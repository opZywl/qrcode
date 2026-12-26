import { defineConfig, devices } from "@playwright/test"
import { CAMERA_FILE } from "./tests/e2e/preparo"

const port = Number(process.env.E2E_PORT ?? 4480)
const external = process.env.E2E_BASE_URL
const baseURL = external ?? `http://localhost:${port}`
const ci = Boolean(process.env.CI)
const everywhere = /@todos/

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results",
  globalSetup: "./tests/e2e/preparo.ts",
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  maxFailures: ci ? 10 : 0,
  workers: 2,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  reporter: ci ? [["github"], ["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    colorScheme: "dark",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1366, height: 768 },
        permissions: ["clipboard-read", "clipboard-write", "camera"],
        launchOptions: {
          args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${CAMERA_FILE}`],
        },
      },
    },
    { name: "firefox", grep: everywhere, use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } } },
    { name: "webkit", grep: everywhere, use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } },
    { name: "android", grep: everywhere, use: { ...devices["Pixel 7"] } },
    { name: "iphone", grep: everywhere, use: { ...devices["iPhone 15"] } },
  ],
  webServer: external
    ? undefined
    : {
        command: `npm run start -- --port ${port}`,
        url: baseURL,
        env: { DISCORD_WEBHOOK_URL: "off" },
        reuseExistingServer: !ci,
        timeout: 60_000,
      },
})
