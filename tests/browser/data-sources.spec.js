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
  await expect(ed.locator('[data-part="rowAndColumnCount"]')).toHaveClass(/cb-highlight/);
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

test('labels columns like a spreadsheet, marks the x-axis and right-aligns numbers', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  await cell(ed, 0, 1).fill('Month');
  await cell(ed, 0, 2).fill('Revenue');
  await cell(ed, 1, 1).fill('2026');
  await cell(ed, 1, 2).fill('$100');

  await expect(ed.locator('.cb-grid__column-letter')).toHaveText(['A', 'B', 'C']);
  await expect(ed.locator('.cb-grid__column-heading').first()).toContainText('X-axis');
  await expect(ed.getByRole('rowheader', { name: 'Headers' })).toBeAttached();
  await expect(cell(ed, 1, 2)).toHaveCSS('text-align', 'right');
  await expect(cell(ed, 1, 1)).toHaveCSS('text-align', 'start');
  await expect(cell(ed, 1, 3)).toHaveCSS('text-align', 'start');

  await cell(ed, 1, 2).fill('not a number');
  await expect(cell(ed, 1, 2)).toHaveCSS('text-align', 'start');
});

test('moves between cells with the keyboard, like a spreadsheet', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  await cell(ed, 0, 1).fill('Month');
  await cell(ed, 0, 2).fill('Revenue');
  await cell(ed, 1, 1).fill('Jan');
  await cell(ed, 1, 2).fill('$100');

  await cell(ed, 0, 1).click();
  await page.keyboard.press('ArrowDown');
  await expect(cell(ed, 1, 1)).toBeFocused();
  expect(await cell(ed, 1, 1).evaluate((input) => [input.selectionStart, input.selectionEnd])).toEqual([0, 3]);
  await page.keyboard.press('ArrowRight');
  await expect(cell(ed, 1, 2)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(cell(ed, 0, 2)).toBeFocused();
  await page.keyboard.press('Shift+Enter');
  await expect(cell(ed, 0, 2)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(cell(ed, 1, 2)).toBeFocused();

  const placeCaret = (position) => cell(ed, 1, 2).evaluate((input, at) => input.setSelectionRange(at, at), position);
  await placeCaret(4);
  await page.keyboard.press('ArrowLeft');
  await expect(cell(ed, 1, 2)).toBeFocused();
  expect(await cell(ed, 1, 2).evaluate((input) => input.selectionStart)).toBe(3);
  await placeCaret(0);
  await page.keyboard.press('ArrowLeft');
  await expect(cell(ed, 1, 1)).toBeFocused();
});

test('Enter on the last row adds a row, and Escape undoes the edit in a cell', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  await cell(ed, 0, 1).fill('Month');
  await cell(ed, 0, 2).fill('Revenue');
  await cell(ed, 1, 1).fill('Jan');
  await cell(ed, 1, 2).fill('$100');
  await cell(ed, 2, 1).fill('Feb');
  await cell(ed, 2, 2).fill('$150');
  await cell(ed, 3, 1).fill('Mar');
  await cell(ed, 3, 2).fill('$175');
  const before = await savedValue(ed);

  await cell(ed, 3, 2).click();
  await page.keyboard.press('Enter');
  await expect(cell(ed, 4, 2)).toBeFocused();
  await page.keyboard.type('$200');
  await expect(ed.getByRole('status').first()).toHaveText('4 rows · 2 columns');

  await cell(ed, 2, 2).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('$999');
  expect(await savedValue(ed)).toContain('999');
  await page.keyboard.press('Escape');
  await expect(cell(ed, 2, 2)).toHaveValue('$150');
  expect(await savedValue(ed)).not.toContain('999');
  expect(JSON.parse(await savedValue(ed)).series[0].values).toEqual([...JSON.parse(before).series[0].values, 200]);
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

test('Enter that confirms Japanese or Chinese input stays in the cell', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  await cell(ed, 1, 1).focus();
  await cell(ed, 1, 1).dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true });
  await expect(cell(ed, 1, 1)).toBeFocused();
});

test('the cell pasted into shows its pasted value, so typing after a paste keeps the block', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  await page.evaluate(() => navigator.clipboard.writeText('Month\tSales\nJan\t5'));
  await cell(ed, 0, 1).focus();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(cell(ed, 0, 1)).toBeFocused();
  await expect(cell(ed, 0, 1)).toHaveValue('Month');
  await page.keyboard.press('End');
  await page.keyboard.type('s');
  expect(await tableText(ed)).toContain('Months\tSales');
  await page.keyboard.press('Escape');
  await expect(cell(ed, 0, 1)).toHaveValue('Month');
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

test('the table keeps its pinned rows inside the editor, under page overlays', async ({ page }) => {
  const ed = editor(page);
  await tab(ed, 'Edit as table').click();
  const isolation = await ed.locator('.cb-grid__scroller').evaluate((scroller) => getComputedStyle(scroller).isolation);
  expect(isolation).toBe('isolate');
  const covered = await page.evaluate(() => {
    const overlay = Object.assign(document.createElement('div'), { id: 'test-overlay' });
    overlay.style.cssText = 'position:fixed;inset:0;z-index:1;background:rgba(0,0,0,.5)';
    document.body.append(overlay);
    const heading = document.querySelector('#editor-1 .cb-grid__column-heading');
    const { left, top, width, height } = heading.getBoundingClientRect();
    heading.scrollIntoView();
    const box = heading.getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.id === 'test-overlay' && width > 0 && height > 0 && left >= 0 && top >= 0;
  });
  expect(covered).toBe(true);
});
