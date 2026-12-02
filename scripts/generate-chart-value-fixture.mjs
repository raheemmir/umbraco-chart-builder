import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { writeSavedValue } from '../src/settings/saved-value.js';
import { FIXTURE_PALETTE, FIXTURE_SETTINGS } from '../tests/unit/fixtures/chart-value-v1.settings.js';
import { PROJECT_ROOT } from './project.mjs';

const FIXTURE_FILE = resolve(PROJECT_ROOT, 'tests/unit/fixtures/chart-value-v1.json');
const JSON_INDENT = 2;

const chart = JSON.parse(writeSavedValue(FIXTURE_SETTINGS, { palette: FIXTURE_PALETTE }));
writeFileSync(FIXTURE_FILE, `${JSON.stringify(chart, null, JSON_INDENT)}\n`);
console.log(`Wrote ${FIXTURE_FILE}`);
