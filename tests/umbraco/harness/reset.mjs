import { rmSync } from 'node:fs';
import { TEST_SITES_FOLDER } from './config.mjs';
import { localPackageCacheFolders, stopSites } from './sites.mjs';

await stopSites().catch(() => {});
rmSync(TEST_SITES_FOLDER, { recursive: true, force: true });
for (const folder of localPackageCacheFolders()) rmSync(folder, { recursive: true, force: true });
console.log('[umbraco] Removed the test sites and the locally built package versions. The next test run creates them again.');
