import process from 'node:process';
import { defineConfig, devices } from '@playwright/test';

const externa = process.env.URL_DEMO;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.js',
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 90000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: externa ?? 'http://127.0.0.1:4180', locale: 'es-CL', timezoneId: 'America/Santiago' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: externa ? undefined : { command: 'node scripts/servir-demo.mjs', url: 'http://127.0.0.1:4180', reuseExistingServer: !process.env.CI },
});
