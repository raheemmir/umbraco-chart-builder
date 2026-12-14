import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { join, resolve } from 'node:path';
import { buildFrontEnd } from '../../../scripts/build.mjs';
import { copyPackageAssets } from '../../../scripts/copy-package-assets.mjs';
import { PACKAGES, packageVersion } from '../../../scripts/project.mjs';
import {
  ADMIN_EMAIL, CREDENTIALS_FILE, LOCAL_PACKAGES_FOLDER, PACKAGE_ID, PROJECT_ROOT, RUNNING_SITES_FILE, SITES, STARTUP_TIMEOUT_IN_SECONDS,
  TEST_SITES_FOLDER, THEME_STYLESHEET,
} from './config.mjs';

const READY_STATUSES = Object.freeze([200, 302]);
const POLL_INTERVAL_IN_MILLISECONDS = 2000;
const SHUTDOWN_GRACE_IN_MILLISECONDS = 3000;

const log = (message) => console.log(`[umbraco] ${message}`);

export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: PROJECT_ROOT, encoding: 'utf8', ...options });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed:\n${(result.stdout ?? '').slice(-3000)}\n${(result.stderr ?? '').slice(-3000)}`);
  }
  return result.stdout;
}

export function readCredentials() {
  if (!existsSync(CREDENTIALS_FILE)) {
    writeFileSync(CREDENTIALS_FILE, JSON.stringify({ email: ADMIN_EMAIL, password: `Cb-${randomBytes(12).toString('base64url')}-9` }, null, 2));
  }
  return JSON.parse(readFileSync(CREDENTIALS_FILE, 'utf8'));
}

function writeNugetConfig(folder) {
  writeFileSync(join(folder, 'nuget.config'), `<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
    <add key="chart-builder-local" value="${LOCAL_PACKAGES_FOLDER}" />
  </packageSources>
</configuration>
`);
}

function enableDeliveryApi(site) {
  const settingsFile = join(site.folder, 'appsettings.json');
  const settings = JSON.parse(readFileSync(settingsFile, 'utf8'));
  settings.Umbraco ??= {};
  settings.Umbraco.CMS ??= {};
  settings.Umbraco.CMS.DeliveryApi = { Enabled: true, PublicAccess: true };
  writeFileSync(settingsFile, `${JSON.stringify(settings, null, 2)}\n`);

  if (!site.addsDeliveryApiInProgram) return;
  const programFile = join(site.folder, 'Program.cs');
  const program = readFileSync(programFile, 'utf8');
  if (!program.includes('.AddDeliveryApi()')) writeFileSync(programFile, program.replace('.AddWebsite()', '.AddWebsite()\n    .AddDeliveryApi()'));
}

function bundleBackofficeScriptsAsInProduction(site) {
  const settingsFile = join(site.folder, 'appsettings.Development.json');
  const settings = JSON.parse(readFileSync(settingsFile, 'utf8'));
  settings.Umbraco ??= {};
  settings.Umbraco.CMS ??= {};
  settings.Umbraco.CMS.Hosting = { ...settings.Umbraco.CMS.Hosting, Debug: false };
  writeFileSync(settingsFile, `${JSON.stringify(settings, null, 2)}\n`);
}

export function createSite(site) {
  if (existsSync(join(site.folder, `${site.projectName}.csproj`))) return;
  log(`Creating the ${site.name} test site (first run only)`);
  const templateFolder = resolve(TEST_SITES_FOLDER, 'templates', site.projectName);
  const { email, password } = readCredentials();
  run('dotnet', ['new', 'install', site.templates, '--debug:custom-hive', templateFolder]);
  run('dotnet', [
    'new', 'umbraco', '--debug:custom-hive', templateFolder, '-n', site.projectName, '-o', site.folder,
    '--development-database-type', 'SQLite', '--friendly-name', 'Test Admin', '--email', email, '--password', password,
  ]);
  writeNugetConfig(site.folder);
  enableDeliveryApi(site);
  mkdirSync(join(site.folder, 'wwwroot/css'), { recursive: true });
}

export function buildPackages(sites) {
  log('Building the front end');
  buildFrontEnd();
  const stamp = new Date().toISOString().replaceAll(/[^0-9]/g, '').slice(0, 14);
  const localVersions = new Map(PACKAGES.map((pkg) => [pkg.project, `${packageVersion(pkg)}.local.${stamp}`]));
  copyPackageAssets((pkg) => localVersions.get(pkg.project));
  rmSync(LOCAL_PACKAGES_FOLDER, { recursive: true, force: true });
  mkdirSync(LOCAL_PACKAGES_FOLDER, { recursive: true });
  return Object.fromEntries(sites.map((site) => {
    const version = localVersions.get(site.packageProject);
    log(`Packing ${PACKAGE_ID} ${version}`);
    run('dotnet', ['pack', site.packageProject, '-c', 'Release', '-o', LOCAL_PACKAGES_FOLDER, `-p:Version=${version}`]);
    return [site.projectName, version];
  }));
}

export function installPackage(site, version) {
  log(`Installing ${PACKAGE_ID} ${version} into the ${site.name} site`);
  run('dotnet', ['add', join(site.folder, `${site.projectName}.csproj`), 'package', PACKAGE_ID, '--version', version]);
  copyFileSync(THEME_STYLESHEET, join(site.folder, 'wwwroot/css/chart-builder-theme.css'));
  bundleBackofficeScriptsAsInProduction(site);
  run('dotnet', ['build', site.folder]);
}

function respondsAt(url) {
  const client = url.startsWith('https') ? https : http;
  return new Promise((resolveResponse) => {
    const request = client.get(`${url}/umbraco`, { rejectUnauthorized: false, timeout: 5000 }, (response) => {
      response.resume();
      resolveResponse(READY_STATUSES.includes(response.statusCode));
    });
    request.on('error', () => resolveResponse(false));
    request.on('timeout', () => { request.destroy(); resolveResponse(false); });
  });
}

const wait = (milliseconds) => new Promise((resolveWait) => { setTimeout(resolveWait, milliseconds); });

export async function startSite(site) {
  if (await respondsAt(site.url)) {
    throw new Error(`Something is already running at ${site.url}. Stop it so the ${site.name} test site can start with the new package.`);
  }
  const logFile = resolve(TEST_SITES_FOLDER, 'logs', `${site.projectName}.log`);
  mkdirSync(resolve(TEST_SITES_FOLDER, 'logs'), { recursive: true });
  const output = openSync(logFile, 'w');
  log(`Starting the ${site.name} site at ${site.url}`);
  const child = spawn('dotnet', ['run', '--no-build', '--urls', site.url], {
    cwd: site.folder,
    env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development' },
    detached: true,
    stdio: ['ignore', output, output],
  });
  child.unref();
  recordRunning(site, child.pid);

  for (let waited = 0; waited < STARTUP_TIMEOUT_IN_SECONDS * 1000; waited += POLL_INTERVAL_IN_MILLISECONDS) {
    if (await respondsAt(site.url)) return;
    await wait(POLL_INTERVAL_IN_MILLISECONDS);
  }
  throw new Error(`The ${site.name} site did not start within ${STARTUP_TIMEOUT_IN_SECONDS} seconds. See ${logFile}.`);
}

function readRunning() {
  return existsSync(RUNNING_SITES_FILE) ? JSON.parse(readFileSync(RUNNING_SITES_FILE, 'utf8')) : {};
}

function recordRunning(site, pid) {
  writeFileSync(RUNNING_SITES_FILE, JSON.stringify({ ...readRunning(), [site.projectName]: pid }, null, 2));
}

function stopProcess(pid) {
  for (const target of [-pid, pid]) {
    try {
      process.kill(target, 'SIGTERM');
      return;
    } catch {
      continue;
    }
  }
}

export async function stopSites() {
  const running = readRunning();
  for (const [projectName, pid] of Object.entries(running)) {
    log(`Stopping ${projectName}`);
    stopProcess(pid);
  }
  if (Object.keys(running).length > 0) await wait(SHUTDOWN_GRACE_IN_MILLISECONDS);
  rmSync(RUNNING_SITES_FILE, { force: true });
}

export const sitesFor = (versions) => versions.map((version) => SITES[version]);

export function localPackageCacheFolders() {
  const cache = resolve(process.env.NUGET_PACKAGES ?? join(process.env.HOME ?? process.env.USERPROFILE ?? '', '.nuget/packages'), PACKAGE_ID.toLowerCase());
  return existsSync(cache) ? readdirSync(cache).filter((version) => version.includes('.local.')).map((version) => join(cache, version)) : [];
}
