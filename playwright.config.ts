import { defineConfig } from '@playwright/test';

const demoUrl = 'http://127.0.0.1:5175';
const authUrl = 'http://127.0.0.1:5176';

export default defineConfig({
  testDir: 'tests/e2e',
  projects: [
    { name: 'demo', testIgnore: '**/auth.spec.ts', use: { baseURL: demoUrl } },
    { name: 'auth', testMatch: '**/auth.spec.ts', use: { baseURL: authUrl } },
  ],
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5175 --strictPort',
      url: demoUrl,
      env: { VITE_DEMO_MODE: 'true' },
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5176 --strictPort',
      url: authUrl,
      env: {
        VITE_DEMO_MODE: 'false',
        VITE_SUPABASE_URL: 'https://workora-auth.test',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'test-publishable-key',
      },
    },
  ],
});
