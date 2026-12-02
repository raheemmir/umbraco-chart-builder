import { defineConfig, devices } from '@playwright/test';
import { SITES } from './tests/umbraco/harness/config.mjs';

const SLOW_BACKOFFICE_TIMEOUT = 180_000;
const SLOW_EXPECT_TIMEOUT = 30_000;

export default defineConfig({
  testDir: 'tests/umbraco',
  testMatch: '*.spec.js',
  workers: 1,
  timeout: SLOW_BACKOFFICE_TIMEOUT,
  expect: { timeout: SLOW_EXPECT_TIMEOUT },
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/umbraco', open: 'never' }]],
  outputDir: 'test-results/umbraco',
  globalSetup: './tests/umbraco/harness/global-setup.mjs',
  globalTeardown: './tests/umbraco/harness/global-teardown.mjs',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1400, height: 1000 },
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: Object.entries(SITES).map(([version, site]) => ({
    name: `umbraco${version}`,
    testMatch: `umbraco${version}.spec.js`,
    use: { baseURL: site.url },
  })),
});
