import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {
    baseURL: 'http://127.0.0.1:4185',
    trace: 'retain-on-failure',
    launchOptions: {executablePath: process.env.CHROMIUM_EXECUTABLE},
  },
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:4185',
  },
});
