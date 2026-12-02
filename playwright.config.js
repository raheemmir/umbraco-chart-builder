import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5173', ...devices['Desktop Chrome'] },
  webServer: { command: 'npx vite --port 5173 --strictPort', url: 'http://localhost:5173/playground/editor.html', reuseExistingServer: true },
});
