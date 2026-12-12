import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(process.env.TEST_CHROMIUM_PATH ? {
      launchOptions: { executablePath: process.env.TEST_CHROMIUM_PATH },
    } : {}),
  },
  globalSetup: './tests/serve.ts',
});
