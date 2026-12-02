import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isRunDirectly, PACKAGES, packagedFilesFolder, packageVersion } from './project.mjs';

function stampManifestVersion(manifestFile, version) {
  const entries = Object.entries(JSON.parse(readFileSync(manifestFile, 'utf8'))).filter(([key]) => key !== 'version');
  const afterName = entries.findIndex(([key]) => key === 'name') + 1;
  const stamped = Object.fromEntries([...entries.slice(0, afterName), ['version', version], ...entries.slice(afterName)]);
  writeFileSync(manifestFile, `${JSON.stringify(stamped, null, 2)}\n`);
}

export function copyPackageAssets(versionOf = packageVersion) {
  for (const pkg of PACKAGES) {
    const target = packagedFilesFolder(pkg);
    rmSync(target, { recursive: true, force: true });
    cpSync(pkg.builtFiles, target, { recursive: true });
    stampManifestVersion(resolve(target, pkg.manifest), versionOf(pkg));
  }
}

if (isRunDirectly(import.meta.url)) copyPackageAssets();
