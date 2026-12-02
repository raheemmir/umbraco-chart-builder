import { spawnSync } from 'node:child_process';
import { PROJECT_ROOT, SELECTED_VERSIONS_VARIABLE, SITES } from './harness/config.mjs';

const requested = process.argv.slice(2).filter((argument) => Object.keys(SITES).includes(argument));
const versions = requested.length > 0 ? requested : Object.keys(SITES);
const projects = versions.flatMap((version) => ['--project', `umbraco${version}`]);
const passThrough = process.argv.slice(2).filter((argument) => !Object.keys(SITES).includes(argument));

const result = spawnSync('npx', ['playwright', 'test', '--config', 'playwright.umbraco.config.js', ...projects, ...passThrough], {
  cwd: PROJECT_ROOT,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, [SELECTED_VERSIONS_VARIABLE]: versions.join(',') },
});
process.exit(result.status ?? 1);
