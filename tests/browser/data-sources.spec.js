import { expect, test } from '@playwright/test';

const editor = (page) => page.locator('#editor-1');
const tab = (ed, name) => ed.getByRole('tab', { name });
const tableText = (ed) => ed.evaluate((el) => el.querySelector('[data-setting="pastedText"]').value);
const savedValue = (ed) => ed.evaluate((el) => el.value);
const datasetLabels = (ed) => ed.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas)?.data.datasets.map((d) => d.label) ?? []);
const cell = (ed, row, column) => ed.getByLabel(row === 0 ? `Header for column ${column}` : `Row ${row}, column ${column}`, { exact: true });

let pageErrors;
test.beforeEach(async ({ page, context }) => {
  pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/playground/editor.html');
});
test.afterEach(() => expect(pageErrors).toEqual([]));

test('starts on Paste from Excel and switches between the three data sources', async ({ page }) => {
  const ed = editor(page);
  await expect(tab(ed, 'Paste from Excel')).toHaveAttribute('aria-selected', 'true');
  await expect(ed.getByLabel('Spreadsheet data')).toBeVisible();

  await tab(ed, 'Import CSV').click();
  await expect(tab(ed, 'Import CSV')).toHaveAttribute('aria-selected', 'true');
  await expect(ed.getByText('Drop a CSV file here')).toBeVisible();
  await expect(ed.getByLabel('Spreadsheet data')).toBeHidden();

  await tab(ed, 'Edit as table').click();
  await expect(cell(ed, 0, 1)).toBeVisible();
});

test('imports a CSV file exported by Excel', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Import CSV').click();
  await ed.getByLabel('Choose CSV file').setInputFiles({
    name: 'regions.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('﻿Region,Units,Share\r\nNorth,"1,200",40%\r\n"East, coastal",950,31.7%\r\n'),
  });

  await expect(ed.getByText('Imported “regions.csv”.')).toBeVisible();
  await expect(ed.getByRole('status').first()).toHaveText('2 rows · 3 columns');
  expect(await datasetLabels(ed)).toEqual(['Units', 'Share']);
  expect(await ed.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas).data.labels)).toEqual(['North', 'East, coastal']);
  expect(await tableText(ed)).toContain('North\t1,200\t40%');

  await tab(ed, 'Paste from Excel').click();
  await expect(ed.getByLabel('Spreadsheet data')).toHaveValue(/^Region\tUnits\tShare\nNorth\t1,200\t40%/);
});

test('reports an empty CSV file without changing the data', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Import CSV').click();
  await ed.getByLabel('Choose CSV file').setInputFiles({ name: 'empty.csv', mimeType: 'text/csv', buffer: Buffer.from('') });
  await expect(ed.locator('.cb-message')).toContainText(['The CSV file is empty.']);
  expect(await savedValue(ed)).toBe('');
});

test('builds a table by hand', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  await cell(ed, 0, 1).fill('Month');
  await cell(ed, 0, 2).fill('Revenue');
  await cell(ed, 1, 1).fill('Jan');
  await cell(ed, 1, 2).fill('$100');
  await cell(ed, 2, 1).fill('Feb');
  await cell(ed, 2, 2).fill('$150');

  await expect(ed.getByRole('status').first()).toHaveText('2 rows · 2 columns');
  expect(await datasetLabels(ed)).toEqual(['Revenue']);
  expect(await tableText(ed)).toBe('Month\tRevenue\t\nJan\t$100\t\nFeb\t$150\t\n\t\t');

  await ed.getByRole('button', { name: 'Remove column 3' }).click();
  await ed.getByRole('button', { name: 'Remove row 3' }).click();
  expect(await tableText(ed)).toBe('Month\tRevenue\nJan\t$100\nFeb\t$150');

  await ed.getByRole('button', { name: 'Add row' }).click();
  await expect(cell(ed, 3, 1)).toBeFocused();
  await page.keyboard.type('Mar');
  await cell(ed, 3, 2).fill('$175');
  await expect(ed.getByRole('status').first()).toHaveText('3 rows · 2 columns');

  await ed.getByRole('button', { name: 'Add column' }).click();
  await cell(ed, 0, 3).fill('Costs');
  await expect(ed.getByRole('radiogroup', { name: 'Display for Costs' })).toBeVisible();
});

test('pasting several cells into the table fills the grid', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  await page.evaluate(() => navigator.clipboard.writeText('Month\tSales\tCosts\nJan\t1\t2\nFeb\t3\t4\nMar\t5\t6\nApr\t7\t8'));
  await cell(ed, 0, 1).focus();
  await page.keyboard.press('ControlOrMeta+V');

  await expect(cell(ed, 4, 3)).toHaveValue('8');
  await expect(ed.getByRole('status').first()).toHaveText('4 rows · 3 columns');
  expect(await datasetLabels(ed)).toEqual(['Sales', 'Costs']);
});

test('the table and the paste box always show the same data', async ({ page }) => {
  const ed = editor(page);
  await ed.getByLabel('Spreadsheet data').fill('Team\tScore\nA\t1\nB\t2');
  await tab(ed, 'Edit as table').click();
  await expect(cell(ed, 2, 1)).toHaveValue('B');

  await cell(ed, 2, 2).fill('20');
  await tab(ed, 'Paste from Excel').click();
  await expect(ed.getByLabel('Spreadsheet data')).toHaveValue('Team\tScore\nA\t1\nB\t20');
});

test('read-only mode lets editors view the table but not change it', async ({ page }) => {
  const ed = editor(page);
  await ed.getByLabel('Spreadsheet data').fill('Team\tScore\nA\t1');
  await ed.evaluate((el) => { el.readonly = true; });

  await tab(ed, 'Edit as table').click();
  await expect(cell(ed, 1, 1)).toHaveValue('A');
  await expect(cell(ed, 1, 1)).not.toBeEditable();
  await expect(ed.getByRole('button', { name: 'Add row' })).toBeDisabled();

  await tab(ed, 'Import CSV').click();
  await expect(ed.getByLabel('Choose CSV file')).toBeDisabled();
});
