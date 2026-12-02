import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = resolve(import.meta.dirname, '..');
export const DIST_FOLDER = resolve(PROJECT_ROOT, 'dist');
export const NUGET_OUTPUT_FOLDER = resolve(PROJECT_ROOT, 'artifacts/nuget');
export const DOTNET_TESTS = resolve(PROJECT_ROOT, 'dotnet/ChartBuilder.Umbraco.Tests');

export const BUILD_MODES = Object.freeze(['umbraco13', 'umbraco17', 'site', 'site-page-chartjs']);

export const PACKAGES = Object.freeze([
  Object.freeze({
    builtFiles: resolve(DIST_FOLDER, 'umbraco13/ChartBuilder'),
    project: resolve(PROJECT_ROOT, 'dotnet/ChartBuilder.Umbraco13/ChartBuilder.Umbraco13.csproj'),
    manifest: 'package.manifest',
  }),
  Object.freeze({
    builtFiles: resolve(DIST_FOLDER, 'umbraco17/ChartBuilder'),
    project: resolve(PROJECT_ROOT, 'dotnet/ChartBuilder.Umbraco/ChartBuilder.Umbraco.csproj'),
    manifest: 'umbraco-package.json',
  }),
]);

export const packagedFilesFolder = (pkg) => resolve(dirname(pkg.project), 'wwwroot/App_Plugins/ChartBuilder');

export function runCommand(command, args) {
  const result = spawnSync(command, args, { cwd: PROJECT_ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited with ${result.status}`);
}

export function packageVersion(pkg) {
  const result = spawnSync('dotnet', ['msbuild', pkg.project, '-getProperty:Version'], { cwd: PROJECT_ROOT, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`Could not read the version of ${pkg.project}:\n${result.stdout}${result.stderr}`);
  return result.stdout.trim();
}

export const isRunDirectly = (moduleUrl) => process.argv[1] === fileURLToPath(moduleUrl);
