import { expect, test } from '@playwright/test';

const DATA = 'Month\tRevenue\tCosts\tMargin\r\nJan\t$12,400\t$9,100\t26.6%\r\nFeb\t$13,950\tN/A\t29.7%\r\nMar\t$11,200\t$10,050\t10.3%\r\n';
const LF_DATA = DATA.replace(/\r\n/g, '\n');

const editor = (page, n = 1) => page.locator(`#editor-${n}`);
const display = (ed, column) => ed.getByRole('radiogroup', { name: `Display for ${column}` });
const rightAxisTitleField = (ed) => ed.locator('[data-part="rightAxisTitleField"]');
const colorMenu = (ed, column) => ed.getByRole('radiogroup', { name: `Colour for ${column}` });
const colorButton = (ed, column) => ed.locator(`summary[aria-label="Colour for ${column}"]`);
const colorOption = (ed, column, color) => colorMenu(ed, column).locator(`label[title="${color}"]`);
async function chooseLabels(ed, column, choice) {
  await ed.locator(`summary[aria-label^="Labels for ${column}:"]`).click();
  await ed.getByRole('radiogroup', { name: `Labels for ${column}` }).locator('label').filter({ hasText: new RegExp(`^${choice}`) }).click();
}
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
  expect(chart.datasets.map((d) => d.color)).toEqual(['#3b6fe0', '#d08406', '#1fa786']);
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
      { name: 'Revenue', type: 'bar', color: '#8b6fd6', unit: '$', decimals: 0, showValues: false, labelPosition: null, values: [12400, 13950, 11200] },
      { name: 'Costs', type: 'line', color: '#d08406', unit: '$', decimals: 0, showValues: false, labelPosition: null, values: [9100, null, 10050] },
      { name: 'Margin', type: 'bar', color: '#1fa786', unit: '%', decimals: 1, showValues: false, labelPosition: null, values: [26.6, 29.7, 10.3] },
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
  expect(chart.datasets.map((d) => [d.label, d.type, d.color])).toEqual([['Revenue', 'bar', '#8b6fd6'], ['Costs', 'line', '#d08406'], ['Margin', 'bar', '#1fa786']]);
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
  const labelsFor = (column) => ed.locator(`summary[aria-label^="Labels for ${column}:"]`);
  const chartState = () => ed.locator('canvas').evaluate((canvas) => {
    const chart = window.Chart.getChart(canvas);
    return { rightAxisShown: chart.options.scales.y1.display, values: chart.data.datasets.map((d) => d.showValues), tooltip: chart.options.plugins.tooltip.callbacks.label({ dataset: chart.data.datasets[1], parsed: { y: 38 } }) };
  });

  await expect(rightAxis).toBeChecked();
  await chartType(ed, 'Bars + line').check();
  await expect(rightAxis).not.toBeChecked();
  await expect(labelsFor('Average order')).toHaveAttribute('aria-label', 'Labels for Average order: Above');
  await expect(labelsFor('Customers')).toHaveAttribute('aria-label', 'Labels for Customers: Off');
  await expect(rightAxisTitleField(ed)).toHaveAttribute('hidden');
  expect(await chartState()).toEqual({ rightAxisShown: false, values: [false, true], tooltip: ' Average order: $38.0' });

  await chooseLabels(ed, 'Average order', 'Off');
  await rightAxis.locator('..').click();
  expect(await chartState()).toMatchObject({ rightAxisShown: true, values: [false, false] });
  await expect(rightAxisTitleField(ed)).not.toHaveAttribute('hidden');

  const saved = JSON.parse(await ed.evaluate((el) => el.value));
  expect(saved.series.map((s) => [s.name, s.showValues, s.decimals])).toEqual([['Customers', false, 0], ['Average order', false, 1]]);
  expect(saved.axes.right.visible).toBe(true);

  await display(ed, 'Average order').getByLabel('Off').check();
  await expect(ed.locator('.cb-labels').nth(1)).toHaveClass(/cb-labels--not-applicable/);
  await expect(ed.locator('input[data-setting="seriesLabels"][data-column="Average order"][value="off"]')).toBeDisabled();
});

test('follows the Umbraco dark theme, including the preview chart', async ({ page }) => {
  const ed = editor(page);
  await page.locator('[data-action="sample"]').first().click();
  await page.getByLabel('Umbraco 17 dark theme').check();

  const panel = ed.locator('.cb-panel').first();
  await expect(panel).toHaveCSS('background-color', 'rgb(45, 51, 59)');
  await expect(ed.locator('.cb-panel__title').first()).not.toHaveCSS('color', 'rgb(27, 38, 79)');
  const textColor = await ed.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas).options.plugins.legend.labels.color);
  expect(textColor).toBe('#eeeeef');
});

test('briefly highlights the row count and preview after a paste, not while typing', async ({ page }) => {
  const ed = editor(page);
  const badge = ed.locator('[data-part="rowAndColumnCount"]');
  const previewPanel = ed.locator('[data-part="previewPanel"]');
  await paste(page, ed, DATA);
  await expect(badge).toHaveClass(/cb-highlight/);
  await expect(previewPanel).toHaveClass(/cb-highlight/);
  await expect(badge).not.toHaveClass(/cb-highlight/, { timeout: 3000 });

  await ed.getByLabel('Spreadsheet data').press('End');
  await page.keyboard.type('x');
  await expect(badge).not.toHaveClass(/cb-highlight/);
});

test('keeps the three data source tabs on one row in a narrow editor', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const tops = await editor(page).getByRole('tab').evaluateAll((tabs) => tabs.map((tab) => tab.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  const fits = await editor(page).locator('[data-part="dataSourceTabs"]').evaluate((list) => list.scrollWidth <= list.clientWidth);
  expect(fits).toBe(true);
});

test('numbers the panels and keeps the data tabs square even when the page styles buttons', async ({ page }) => {
  const ed = editor(page);
  await page.addStyleTag({ content: 'button { border-radius: 12px; }' });
  await expect(ed.getByRole('tab', { name: 'Paste from Excel' })).toHaveCSS('border-radius', '0px');
  await expect(ed.getByRole('heading', { name: 'Data', exact: true })).toContainText('1');
  await paste(page, ed, DATA);
  await expect(ed.getByRole('heading', { name: 'Chart', exact: true })).toContainText('2');
  await expect(ed.getByRole('heading', { name: 'Preview', exact: true })).toContainText('3');
});

test('the Labels menu chooses where each series’ labels go, and the chart draws them there', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, 'Quarter\tSales\tShare\nQ1\t50\t20%\nQ2\t60\t25%');
  await chartType(ed, 'Bars + line').check();
  const pill = (column) => ed.locator(`summary[aria-label^="Labels for ${column}:"]`);
  const menu = (column) => ed.getByRole('radiogroup', { name: `Labels for ${column}` });

  await pill('Sales').click();
  await expect(menu('Sales')).toBeVisible();
  await expect(menu('Sales').getByRole('radio')).toHaveCount(4);
  await expect(menu('Sales')).toContainText('Outside');
  await expect(menu('Sales')).toContainText('Inside');
  await expect(menu('Sales')).toContainText('Centre');
  await menu('Sales').locator('label').filter({ hasText: /^Inside/ }).click();
  await expect(menu('Sales')).toBeHidden();
  await expect(pill('Sales')).toHaveAttribute('aria-label', 'Labels for Sales: Inside');
  await expect(pill('Sales')).toContainText('Inside');

  await chooseLabels(ed, 'Share', 'Below');
  await expect(ed.locator('input[data-setting="seriesLabels"][data-column="Share"]')).toHaveCount(3);
  const drawn = () => ed.locator('canvas').evaluate((canvas) => {
    const chart = window.Chart.getChart(canvas);
    return chart.data.datasets.map((d) => [d.label, d.showValues, d.labelPosition]);
  });
  expect(await drawn()).toEqual([['Sales', true, 'inside'], ['Share', true, 'below']]);
  const saved = JSON.parse(await ed.evaluate((el) => el.value));
  expect(saved.series.map((s) => [s.name, s.showValues, s.labelPosition])).toEqual([['Sales', true, 'inside'], ['Share', true, 'below']]);

  await display(ed, 'Share').getByLabel('Bar').check();
  await expect(pill('Share')).toHaveAttribute('aria-label', 'Labels for Share: Outside');
  await display(ed, 'Share').getByLabel('Line').check();
  await expect(pill('Share')).toHaveAttribute('aria-label', 'Labels for Share: Below');

  await chooseLabels(ed, 'Sales', 'Off');
  await expect(pill('Sales')).toHaveAttribute('aria-label', 'Labels for Sales: Off');
  await expect(pill('Sales')).toHaveText('Labels');
});

test('the Labels menu closes on Escape and on a click outside it', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, DATA);
  const pill = ed.locator('summary[aria-label^="Labels for Revenue:"]');
  const menu = ed.getByRole('radiogroup', { name: 'Labels for Revenue' });

  await pill.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(pill).toBeFocused();

  await pill.click();
  await expect(menu).toBeVisible();
  await page.locator('h1').click();
  await expect(menu).toBeHidden();
});

test('labels drawn Inside or at the Centre of a bar use white or dark text for contrast', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, 'Quarter\tSales\nQ1\t50\nQ2\t60');
  await chooseLabels(ed, 'Sales', 'Centre');
  const drawn = await ed.locator('canvas').evaluate((canvas) => {
    const chart = window.Chart.getChart(canvas);
    const labels = [];
    const { fillText } = chart.ctx;
    chart.ctx.fillText = function record(text, x, y) {
      labels.push({ text, baseline: this.textBaseline, color: this.fillStyle });
      return fillText.call(this, text, x, y);
    };
    const plugin = chart.config.plugins.find((p) => p.id === 'chartBuilderValueLabels');
    plugin.afterDatasetsDraw(chart, {}, chart.options.plugins.chartBuilderValueLabels);
    chart.ctx.fillText = fillText;
    return { labels };
  });
  expect(drawn.labels.map((label) => [label.text, label.baseline])).toEqual([['50', 'middle'], ['60', 'middle']]);
  expect(['#ffffff', '#000000']).toContain(drawn.labels[0].color);
});

test('keyboard users can move through the Labels options without the menu closing, and Enter confirms', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, DATA);
  const pill = ed.locator('summary[aria-label^="Labels for Revenue:"]');
  const isOpen = () => pill.evaluate((summary) => summary.parentElement.open);
  await pill.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect(await isOpen()).toBe(true);
  await expect(pill).toHaveAttribute('aria-label', 'Labels for Revenue: Inside');
  await page.keyboard.press('Enter');
  expect(await isOpen()).toBe(false);
  await expect(pill).toBeFocused();
});

test('a bar too short or narrow for an Inside or Centre label shows it outside in the normal text colour', async ({ page }) => {
  const ed = editor(page);
  await paste(page, ed, 'Quarter\tProfit\nQ1\t0\nQ2\t-5\nQ3\t12');
  await chooseLabels(ed, 'Profit', 'Inside');
  const drawn = await ed.locator('canvas').evaluate((canvas) => {
    const chart = window.Chart.getChart(canvas);
    const labels = [];
    const { fillText } = chart.ctx;
    chart.ctx.fillText = function record(text) {
      labels.push([text, this.textBaseline, this.fillStyle]);
      return fillText.apply(this, arguments);
    };
    chart.config.plugins.find((p) => p.id === 'chartBuilderValueLabels').afterDatasetsDraw(chart, {}, chart.options.plugins.chartBuilderValueLabels);
    chart.ctx.fillText = fillText;
    return { labels, textColor: chart.options.plugins.chartBuilderValueLabels.color, tickPadding: chart.options.scales.x.ticks.padding };
  });
  const [zero, negative, positive] = drawn.labels;
  expect(zero).toEqual(['0', 'bottom', drawn.textColor]);
  expect(negative[1]).toBe('bottom');
  expect(positive[1]).toBe('top');
  expect(drawn.tickPadding).toBeGreaterThan(3);
});
