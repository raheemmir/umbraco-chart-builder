import { rmSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { buildFrontEnd } from './build.mjs';
import { copyPackageAssets } from './copy-package-assets.mjs';
import { DOTNET_TESTS, NUGET_OUTPUT_FOLDER, PACKAGES, PROJECT_ROOT, packageVersion, runCommand } from './project.mjs';

const PACKAGE_ID = 'ChartBuilder.Umbraco';

buildFrontEnd();
copyPackageAssets();
runCommand('dotnet', ['test', DOTNET_TESTS]);
rmSync(NUGET_OUTPUT_FOLDER, { recursive: true, force: true });
for (const pkg of PACKAGES) runCommand('dotnet', ['pack', pkg.project, '-c', 'Release', '-o', NUGET_OUTPUT_FOLDER]);

const releases = PACKAGES.map((pkg) => {
  const version = packageVersion(pkg);
  return { version, file: relative(PROJECT_ROOT, resolve(NUGET_OUTPUT_FOLDER, `${PACKAGE_ID}.${version}.nupkg`)) };
});
const isPrerelease = (version) => version.includes('-');
const tags = releases.map(({ version }) => `v${version}`);

console.log(`
Packages ready:
${releases.map(({ file }) => `  ${file}`).join('\n')}

Copy the one for the site's Umbraco version into its local-packages/ folder (INSTALLING.md).

To release (DEVELOPMENT.md, "Releasing"), after committing:
  git tag ${tags.join(' && git tag ')}
  git push origin ${tags.join(' ')}
${releases.map(({ version, file }) => `  gh release create v${version} ${file} --title "${version}" --notes "See CHANGELOG.md"${isPrerelease(version) ? ' --prerelease' : ''}`).join('\n')}
`);
