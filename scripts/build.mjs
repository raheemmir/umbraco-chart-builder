import { rmSync } from 'node:fs';
import { BUILD_MODES, DIST_FOLDER, isRunDirectly, runCommand } from './project.mjs';

export function buildFrontEnd() {
  rmSync(DIST_FOLDER, { recursive: true, force: true });
  for (const mode of BUILD_MODES) runCommand('npx', ['vite', 'build', '--mode', mode]);
}

if (isRunDirectly(import.meta.url)) buildFrontEnd();
