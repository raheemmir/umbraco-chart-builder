import { mkdirSync } from 'node:fs';
import { selectedVersions, TEST_SITES_FOLDER } from './config.mjs';
import { buildPackages, createSite, installPackage, sitesFor, startSite, stopSites } from './sites.mjs';

export default async function globalSetup() {
  mkdirSync(TEST_SITES_FOLDER, { recursive: true });
  const sites = sitesFor(selectedVersions());
  await stopSites();
  for (const site of sites) createSite(site);
  const versions = buildPackages(sites);
  for (const site of sites) installPackage(site, versions[site.projectName]);
  try {
    for (const site of sites) await startSite(site);
  } catch (error) {
    await stopSites();
    throw error;
  }
}
