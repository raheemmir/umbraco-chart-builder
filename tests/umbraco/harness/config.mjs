import { resolve } from 'node:path';

export const PROJECT_ROOT = resolve(import.meta.dirname, '../../..');
export const TEST_SITES_FOLDER = resolve(PROJECT_ROOT, '.test-sites');
export const LOCAL_PACKAGES_FOLDER = resolve(TEST_SITES_FOLDER, 'packages');
export const CREDENTIALS_FILE = resolve(TEST_SITES_FOLDER, 'credentials.json');
export const RUNNING_SITES_FILE = resolve(TEST_SITES_FOLDER, 'running.json');
export const THEME_STYLESHEET = resolve(PROJECT_ROOT, 'examples/chart-builder-theme.css');
export const PACKAGE_ID = 'ChartBuilder.Umbraco';
export const ADMIN_EMAIL = 'admin@example.test';
export const SELECTED_VERSIONS_VARIABLE = 'CHART_BUILDER_UMBRACO_VERSIONS';
export const STARTUP_TIMEOUT_IN_SECONDS = 300;

export const SITES = Object.freeze({
  13: Object.freeze({
    name: 'Umbraco 13',
    templates: 'Umbraco.Templates@13.*',
    projectName: 'Umbraco13Site',
    folder: resolve(TEST_SITES_FOLDER, 'umbraco13'),
    url: 'http://localhost:44301',
    packageProject: resolve(PROJECT_ROOT, 'dotnet/ChartBuilder.Umbraco13/ChartBuilder.Umbraco13.csproj'),
    deliveryApi: '/umbraco/delivery/api/v1',
    addsDeliveryApiInProgram: false,
  }),
  17: Object.freeze({
    name: 'Umbraco 17',
    templates: 'Umbraco.Templates@17.*',
    projectName: 'Umbraco17Site',
    folder: resolve(TEST_SITES_FOLDER, 'umbraco17'),
    url: 'https://localhost:44353',
    packageProject: resolve(PROJECT_ROOT, 'dotnet/ChartBuilder.Umbraco/ChartBuilder.Umbraco.csproj'),
    deliveryApi: '/umbraco/delivery/api/v2',
    addsDeliveryApiInProgram: true,
  }),
});

export function selectedVersions() {
  const requested = (process.env[SELECTED_VERSIONS_VARIABLE] ?? '').split(',').map((version) => version.trim()).filter(Boolean);
  const known = Object.keys(SITES);
  return requested.length > 0 ? requested.filter((version) => known.includes(version)) : known;
}
