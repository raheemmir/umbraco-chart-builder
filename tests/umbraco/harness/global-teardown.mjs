import { stopSites } from './sites.mjs';

export default async function globalTeardown() {
  await stopSites();
}
