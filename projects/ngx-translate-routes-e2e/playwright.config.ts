import { defineConfig, devices } from '@playwright/test'

const dist = '../../dist/ngx-translate-routes-e2e'
const isCI = !!process.env['CI']

const modes = [
  { name: 'ssr', port: 4391, command: `node ${dist}/ssr/server/server.mjs` },
  { name: 'client', port: 4392, command: 'node serve-client.mjs' },
]

/** The same tests run against the SSR and the client-only build. Build them with `pnpm build:e2e`. */
export default defineConfig({
  testDir: 'tests',
  outputDir: `${dist}/results`,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI
    ? [['github'], ['html', { outputFolder: `${dist}/report`, open: 'never' }]]
    : 'list',
  use: { trace: 'retain-on-failure' },
  projects: modes.map(({ name, port }) => ({
    name,
    use: {
      ...devices['Desktop Chrome'],
      baseURL: `http://localhost:${port}`,
    },
  })),
  webServer: modes.map(({ port, command }) => ({
    command,
    url: `http://localhost:${port}/home`,
    env: { PORT: String(port) },
  })),
})
