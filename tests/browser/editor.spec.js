import { expect, test } from '@playwright/test';

const DATA = 'Month\tRevenue\tCosts\tMargin\r\nJan\t$12,400\t$9,100\t26.6%\r\nFeb\t$13,950\tN/A\t29.7%\r\nMar\t$11,200\t$10,050\t10.3%\r\n';
const LF_DATA = DATA.replace(/\r\n/g, '\n');

const editor = (page, n = 1) => page.locator(`#editor-${n}`);
const display = (ed, column) => ed.getByRole('radiogroup', { name: `Display for ${column}` });
const rightAxisTitleField = (ed) => ed.locator('[data-part="rightAxisTitleField"]');
const colorMenu = (ed, column) => ed.getByRole('radiogroup', { name: `Colour for ${column}` });
const colorButton = (ed, column) => ed.locator(`summary[aria-label="Colour for ${column}"]`);
const colorOption = (ed, column, color) => colorMenu(ed, column).locator(`label[title="${color}"]`);
const chartType = (ed, label) => ed.getByRole('radiogroup', { name: 'Chart type' }).getByLabel(label, { exact: true });

function chartOf(ed) {
  return ed.locator('canvas').evaluate((canvas) => {
    const chart = window.Chart.getChart(canvas);
    return chart && {
      labels: chart.data.labels,
      datasets: chart.data.datasets.map((d) => ({ label: d.label, type: d.type, axis: d.yAxisID, data: d.data, color: d.backgroundColor })),
      scales: Object.keys(chart.options.scales),
    };
  });
}

async function paste(page, ed, text) {
  await page.evaluate((t) => navigator.clipboard.writeText(t), text);
  await ed.getByLabel('Spreadsheet data').focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('ControlOrMeta+V');
}

let pageErrors;
test.beforeEach(async ({ page, context }) => {
  pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/playground/editor.html');
});
test.afterEach(() => expect(pageErrors).toEqual([]));

test('pasting from the clipboard previews the chart', async ({ page }) => {
  const ed = editor(page);
  await expect(ed.locator('[data-part="previewPanel"]')).toBeHidden();
  await paste(page, ed, DATA);

  await expect(ed.getByRole('status')).toHaveText('3 rows · 4 columns');
  await expect(ed.locator('figure table')).toHaveCount(0);

  const chart = await chartOf(ed);
  expect(chart.labels).toEqual(['Jan', 'Feb', 'Mar']);
  expect(chart.datasets.map((d) => [d.label, d.type, d.axis])).toEqual([['Revenue', 'bar', 'y'], ['Costs', 'bar', 'y'], ['Margin', 'bar', 'y1']]);
  expect(chart.datasets[1].data).toEqual([9100, null, 10050]);
  expect(chart.datasets.map((d) => d.color)).toEqual(['#3b6fe0', '#f2a33a', '#2fb18f']);
  await expect(chartType(ed, 'Bars')).toBeChecked();
  await expect(rightAxisTitleField(ed)).not.toHaveAttribute('hidden');
});

test('the chart type picker switches between bars, lines and bars + line', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, DATA);

  await expect(ed.getByLabel('Stack bars')).toBeVisible();
  await chartType(ed, 'Lines').check();
  expect((await chartOf(ed)).datasets.map((d) => d.type)).toEqual(['line', 'line', 'line']);
  await expect(ed.getByLabel('Stack bars')).toBeHidden();

  await chartType(ed, 'Bars + line').check();
  const combo = await chartOf(ed);
  expect(combo.datasets.map((d) => [d.label, d.type, d.axis])).toEqual([['Revenue', 'bar', 'y'], ['Costs', 'bar', 'y'], ['Margin', 'line', 'y1']]);
  expect(combo.scales).toContain('y1');
  await expect(ed.getByLabel('Stack bars')).toBeVisible();

  await display(ed, 'Costs').getByLabel('Line').check();
  for (const label of ['Bars', 'Lines', 'Bars + line']) await expect(chartType(ed, label)).not.toBeChecked();
});

test('each series can be a bar, a line or turned off', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, DATA);

  await display(ed, 'Margin').getByLabel('Line').check();
  let chart = await chartOf(ed);
  expect(chart.datasets.find((d) => d.label === 'Margin')).toMatchObject({ type: 'line', axis: 'y1' });

  await display(ed, 'Margin').getByLabel('Off').check();
  chart = await chartOf(ed);
  expect(chart.datasets.map((d) => d.label)).toEqual(['Revenue', 'Costs']);
  expect(chart.scales).not.toContain('y1');
  await expect(rightAxisTitleField(ed)).toHaveAttribute('hidden');

  await display(ed, 'Revenue').getByLabel('Off').check();
  await display(ed, 'Costs').getByLabel('Off').check();
  await expect(ed.locator('canvas')).toBeHidden();
  await expect(ed.locator('.chart-builder__empty')).toHaveText(/All series are off/);
});

test('replacing the data keeps settings only for identifiable columns', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, DATA);
  await display(ed, 'Margin').getByLabel('Line').check();
  await display(ed, 'Costs').getByLabel('Line').check();

  await paste(page, ed, 'Month\tMargin\tProfit\tCosts\nApr\t12%\t500\thigh\nMay\t14%\t650\tlow');
  await expect(display(ed, 'Margin').getByLabel('Line')).toBeChecked();
  await expect(display(ed, 'Profit').getByLabel('Bar')).toBeChecked();
  await expect(display(ed, 'Costs').getByLabel('Off')).toBeChecked();
  await expect(display(ed, 'Costs').getByLabel('Bar')).toBeDisabled();
  expect((await chartOf(ed)).datasets.map((d) => [d.label, d.type])).toEqual([['Margin', 'line'], ['Profit', 'bar']]);
});

test('saves the chart as readable data and restores it', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, DATA);
  await display(ed, 'Costs').getByLabel('Line').check();
  await ed.getByLabel('Stack bars').check();
  await colorButton(ed, 'Revenue').click();
  await colorOption(ed, 'Revenue', '#8b6fd6').click();
  await expect(colorMenu(ed, 'Revenue')).toBeHidden();
  await ed.getByText('Title, description and labels').click();
  await ed.getByLabel('Title', { exact: true }).fill('Quarterly <b>results</b>');
  await ed.getByLabel('Description').fill('Revenue and costs');
  await ed.getByLabel('Source', { exact: true }).fill('Finance team');
  await ed.getByLabel('Axis title', { exact: true }).fill('Dollars');
  await ed.getByLabel('Right axis title').fill('Percent');

  const saved = await ed.evaluate((el) => el.value);
  expect(JSON.parse(saved)).toEqual({
    version: 1,
    title: 'Quarterly <b>results</b>',
    description: 'Revenue and costs',
    source: 'Finance team',
    labelColumn: 'Month',
    labels: ['Jan', 'Feb', 'Mar'],
    series: [
      { name: 'Revenue', type: 'bar', color: '#8b6fd6', unit: '$', decimals: 0, showValues: false, values: [12400, 13950, 11200] },
      { name: 'Costs', type: 'line', color: '#f2a33a', unit: '$', decimals: 0, showValues: false, values: [9100, null, 10050] },
      { name: 'Margin', type: 'bar', color: '#2fb18f', unit: '%', decimals: 1, showValues: false, values: [26.6, 29.7, 10.3] },
    ],
    stacked: true,
    axes: { left: { title: 'Dollars', visible: true }, right: { title: 'Percent', visible: true } },
  });

  await page.evaluate((value) => {
    document.querySelector('#editor-1').remove();
    const fresh = document.createElement('chart-builder-editor');
    fresh.id = 'editor-1';
    fresh.value = value;
    document.querySelector('.instance').prepend(fresh);
  }, saved);

  const restored = editor(page);
  await expect(restored.getByLabel('Spreadsheet data')).toHaveValue('Month\tRevenue\tCosts\tMargin\nJan\t$12,400\t$9,100\t26.6%\nFeb\t$13,950\t\t29.7%\nMar\t$11,200\t$10,050\t10.3%');
  await expect(display(restored, 'Costs').getByLabel('Line')).toBeChecked();
  await expect(restored.getByLabel('Stack bars')).toBeChecked();
  await expect(restored.locator('.chart-builder__title')).toHaveText('Quarterly <b>results</b>');
  await expect(restored.locator('.chart-builder__source')).toHaveText('Source: Finance team');
  const chart = await chartOf(restored);
  expect(chart.labels).toEqual(['Jan', 'Feb', 'Mar']);
  expect(chart.datasets.map((d) => [d.label, d.type, d.color])).toEqual([['Revenue', 'bar', '#8b6fd6'], ['Costs', 'line', '#f2a33a'], ['Margin', 'bar', '#2fb18f']]);
  expect(await restored.evaluate((el) => el.value)).toBe(saved);
  expect(await restored.locator('b').count()).toBe(0);
});

test('editors choose colours from the Data Type palette, or any colour when allowed', async ({ page }) => {
  const ed = editor(page, 2);
  await paste(page, ed, DATA);
  expect((await chartOf(ed)).datasets.map((d) => d.color)).toEqual(['#00c85a', '#0b1f3a', '#f5b700']);
  await expect(ed.locator('.cb-series__row').first().locator('summary.cb-swatch')).toHaveCSS('background-color', 'rgb(0, 200, 90)');

  await colorButton(ed, 'Costs').click();
  await expect(colorMenu(ed, 'Costs').getByRole('radio')).toHaveCount(5);
  await colorOption(ed, 'Costs', '#c4148c').click();
  expect((await chartOf(ed)).datasets[1].color).toBe('#c4148c');

  await colorButton(ed, 'Margin').click();
  await colorMenu(ed, 'Margin').locator('input[type="color"]').fill('#123456');
  expect((await chartOf(ed)).datasets[2].color).toBe('#123456');
  await expect(colorMenu(ed, 'Margin').getByRole('radio', { name: '#123456' })).toBeChecked();
  expect(JSON.parse(await ed.evaluate((el) => el.value)).series.map((s) => s.color)).toEqual(['#00c85a', '#c4148c', '#123456']);
});

test('multiple editors are independent and dispose their charts', async ({ page }) => {
  const one = editor(page, 1);
  const two = editor(page, 2);
  await page.evaluate(() => {
    window.changes = { 1: 0, 2: 0 };
    for (const n of [1, 2]) document.querySelector(`#editor-${n}`).addEventListener('change', () => window.changes[n]++);
  });
  await paste(page, one, DATA);
  await paste(page, two, 'Team\tScore\nA\t1\nB\t2');
  await display(two, 'Score').getByLabel('Line').check();

  expect((await chartOf(one)).datasets.map((d) => d.type)).toEqual(['bar', 'bar', 'bar']);
  expect((await chartOf(two)).datasets.map((d) => d.type)).toEqual(['line']);
  expect(await page.evaluate(() => window.changes)).toEqual({ 1: 1, 2: 2 });

  const disposed = await page.evaluate(() => {
    const el = document.querySelector('#editor-1');
    const canvas = el.querySelector('canvas');
    el.remove();
    return window.Chart.getChart(canvas) === undefined;
  });
  expect(disposed).toBe(true);
  expect(await chartOf(two)).not.toBeNull();
});

test('read-only mode disables every control', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, DATA);
  await ed.evaluate((el) => { el.readonly = true; });
  await expect(ed.getByLabel('Spreadsheet data')).not.toBeEditable();
  await expect(chartType(ed, 'Lines')).toBeDisabled();
  await expect(ed.locator('[data-setting="seriesColor"]').first()).toBeDisabled();
});

test('handles invalid and awkward data gracefully', async ({ page }) => {
  const ed = editor(page);
  const input = ed.getByLabel('Spreadsheet data');

  await input.fill('just some text, not a table');
  await expect(ed.locator('.cb-message')).toContainText(['Only a header row']);

  await input.fill('Name\tPrice\nA\t12,5\nB\t3,75');
  await expect(ed.locator('.cb-message')).toContainText(['decimal comma']);
  await expect(ed.locator('canvas')).toBeHidden();
  await expect(ed.locator('.chart-builder__empty')).toHaveText(/No numeric columns/);
  await expect(ed.locator('.cb-series__note')).toHaveText('Unsupported number format');

  await input.fill('<img src=x onerror="window.hacked=2">\tScore\n<img src=x onerror="window.hacked=1">\t5\n\t\n\n');
  await expect(ed.locator('.cb-series__name')).toHaveText(['Score']);
  expect((await chartOf(ed)).labels).toEqual(['<img src=x onerror="window.hacked=1">']);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();

  await ed.evaluate((el) => { el.value = '{broken'; });
  await expect(ed.locator('.cb-message--error')).toContainText(['not a Chart Builder chart']);
  await expect(input).toHaveValue('');
  expect(await ed.evaluate((el) => el.value)).toBe('{broken');

  await input.fill('A\tB\n1\t2');
  await input.fill('');
  expect(await ed.evaluate((el) => el.value)).toBe('');
  await expect(ed.locator('[data-part="previewPanel"]')).toBeHidden();
});

test('the block canvas preview shows the chart without opening the editor', async ({ page }) => {
  const preview = page.locator('#block-preview');
  await expect(preview.locator('.cb-block-preview__empty')).toHaveText(/No data yet/);
  await expect(preview.locator('figure')).toBeHidden();

  const ed = editor(page, 2);
  await paste(page, ed, DATA);
  await ed.getByText('Title, description and labels').click();
  await ed.getByLabel('Title', { exact: true }).fill('Quarterly results');

  await expect(preview.locator('.cb-block-preview__empty')).toBeHidden();
  await expect(preview.locator('.chart-builder__title')).toHaveText('Quarterly results');
  await expect(preview.locator('table')).toHaveCount(0);
  const colors = await preview.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas)?.data.datasets.map((d) => d.backgroundColor));
  expect(colors).toEqual(['#00c85a', '#0b1f3a', '#f5b700']);
});

test('Bars + line shows values on the line and hides the right axis, like Excel', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, 'Month\tCustomers\tAverage order\nJul\t12,840\t$38.0\nAug\t13,975\t$41.5\nSep\t15,210\t$44.0');
  const rightAxis = ed.getByLabel('Show right axis');
  const valuesFor = (column) => ed.getByLabel(`Show values for ${column}`);
  const chartState = () => ed.locator('canvas').evaluate((canvas) => {
    const chart = window.Chart.getChart(canvas);
    return { rightAxisShown: chart.options.scales.y1.display, values: chart.data.datasets.map((d) => d.showValues), tooltip: chart.options.plugins.tooltip.callbacks.label({ dataset: chart.data.datasets[1], parsed: { y: 38 } }) };
  });

  await expect(rightAxis).toBeChecked();
  await chartType(ed, 'Bars + line').check();
  await expect(rightAxis).not.toBeChecked();
  await expect(valuesFor('Average order')).toBeChecked();
  await expect(valuesFor('Customers')).not.toBeChecked();
  await expect(rightAxisTitleField(ed)).toHaveAttribute('hidden');
  expect(await chartState()).toEqual({ rightAxisShown: false, values: [false, true], tooltip: ' Average order: $38.0' });

  await valuesFor('Average order').locator('..').click();
  await rightAxis.locator('..').click();
  expect(await chartState()).toMatchObject({ rightAxisShown: true, values: [false, false] });
  await expect(rightAxisTitleField(ed)).not.toHaveAttribute('hidden');

  const saved = JSON.parse(await ed.evaluate((el) => el.value));
  expect(saved.series.map((s) => [s.name, s.showValues, s.decimals])).toEqual([['Customers', false, 0], ['Average order', false, 1]]);
  expect(saved.axes.right.visible).toBe(true);

  await display(ed, 'Average order').getByLabel('Off').check();
  await expect(valuesFor('Average order')).toBeDisabled();
});
