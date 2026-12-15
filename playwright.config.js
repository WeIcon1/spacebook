import { defineConfig } from '@playwright/test';

const executablePath = process.env.SPACEBOOK_CHROMIUM;

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    launchOptions: executablePath ? { executablePath } : {},
    trace: 'retain-on-failure',
  },
  workers: 1,
  webServer: {
    command: 'node server/index.js',
    url: 'http://127.0.0.1:4173/api/meta',
    reuseExistingServer: false,
    timeout: 15000,
  },
});
