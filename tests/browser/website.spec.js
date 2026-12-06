import { expect, test } from '@playwright/test';

let pageErrors;
test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('/playground/website.html');
  await expect(page.locator('body[data-ready="true"]')).toBeAttached();
});
test.afterEach(() => expect(pageErrors).toEqual([]));

const chartOf = (figure) => figure.locator('canvas').evaluate((canvas) => {
  const chart = window.Chart.getChart(canvas);
  return chart && chart.data.datasets.map((d) => ({ label: d.label, type: d.type, axis: d.yAxisID, color: d.backgroundColor, data: d.data }));
});

test('draws the saved chart in its saved colours', async ({ page }) => {
  const figure = page.locator('#stacked figure');
  await expect(figure.locator('.chart-builder__title')).toHaveText('Revenue by region');
  const datasets = await chartOf(figure);
  expect(datasets.map((d) => [d.label, d.type, d.color, d.data])).toEqual([
    ['East', 'bar', '#00c85a', [120, 140, null]],
    ['West', 'bar', '#0b1f3a', [80, 95, 110]],
  ]);
  const stacked = await figure.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas).options.scales.y.stacked);
  expect(stacked).toBe(true);
});

test('draws a bars + line chart, with a line in another unit on the right axis', async ({ page }) => {
  const combo = page.locator('#combo figure');
  await expect(combo.locator('.chart-builder__description')).toContainText('gross margin as a share of sales');
  const datasets = await chartOf(combo);
  expect(datasets.map((d) => [d.label, d.type, d.axis])).toEqual([['Sales ($K)', 'bar', 'y'], ['Gross margin %', 'line', 'y1']]);
  expect(datasets.map((d) => d.data)).toEqual([[48.5, 52, 61.3, 74], [32.4, 34.1, 33.6, 36.2]]);
  const rightAxis = await combo.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas).options.scales.y1.display);
  expect(rightAxis).toBe(true);

  const lines = await chartOf(page.locator('#lines figure'));
  expect(lines.map((d) => d.type)).toEqual(['line', 'line', 'line', 'line']);
  expect(lines[3].data).toEqual([0, 0, 0, 0.1]);
});

test('takes fonts and grid colours from the --chart-* CSS properties', async ({ page }) => {
  const grid = await page.locator('#combo canvas').evaluate((canvas) => window.Chart.getChart(canvas).options.scales.y.grid.color);
  expect(grid).toBe('#e5e5e5');
  await expect(page.locator('#combo .chart-builder__chart')).toHaveCSS('height', '360px');
});

const drawnTextAndTooltip = (page, css) => page.locator('#combo figure').evaluate((figure, inlineCss) => {
  figure.style.cssText = inlineCss;
  const { options } = window.ChartBuilder.render(figure);
  const { tooltip, legend } = options.plugins;
  return {
    sizes: [options.scales.x.ticks.font.size, options.scales.y.ticks.font.size, legend.labels.font.size, tooltip.bodyFont.size],
    tooltip: [tooltip.backgroundColor, tooltip.titleColor, tooltip.bodyColor],
  };
}, css);

test('takes the font size from --chart-font-size, in any CSS length', async ({ page }) => {
  expect((await drawnTextAndTooltip(page, '')).sizes).toEqual([12, 12, 12, 12]);
  expect((await drawnTextAndTooltip(page, '--chart-font-size: 15px')).sizes).toEqual([15, 15, 15, 15]);
  expect((await drawnTextAndTooltip(page, '--chart-font-size: 15')).sizes).toEqual([15, 15, 15, 15]);
  await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
  expect((await drawnTextAndTooltip(page, '--chart-font-size: 0.75rem')).sizes).toEqual([15, 15, 15, 15]);
  expect((await drawnTextAndTooltip(page, 'font-size: 10px; --chart-font-size: 1.5em')).sizes).toEqual([15, 15, 15, 15]);
  expect((await drawnTextAndTooltip(page, '--chart-font-size: large-ish')).sizes).toEqual([12, 12, 12, 12]);
  await expect(page.locator('#combo figure span[hidden]')).toHaveCount(0);
});

test('colours the tooltip from --chart-tooltip-background and --chart-tooltip-text-color', async ({ page }) => {
  expect((await drawnTextAndTooltip(page, '--chart-tooltip-background: initial; --chart-tooltip-text-color: initial')).tooltip)
    .toEqual(['rgba(0, 0, 0, 0.8)', '#fff', '#fff']);
  expect((await drawnTextAndTooltip(page, '--chart-tooltip-background: #ffffff; --chart-tooltip-text-color: #0b1f3a')).tooltip)
    .toEqual(['#ffffff', '#0b1f3a', '#0b1f3a']);
});

test('redraws with new --chart-* values when a media query changes them', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.addStyleTag({ content: '@media (max-width: 700px) { .chart-builder { --chart-font-size: 10px; } }' });
  const fontSize = () => page.locator('#combo canvas').evaluate((canvas) => window.Chart.getChart(canvas).options.scales.x.ticks.font.size);
  await expect.poll(fontSize).toBe(12);
  await page.setViewportSize({ width: 600, height: 900 });
  await expect.poll(fontSize).toBe(10);
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect.poll(fontSize).toBe(12);
});

test('describes each chart in a table only screen readers see', async ({ page }) => {
  const table = page.locator('#stacked .chart-builder__data table');
  await expect(page.locator('#stacked .chart-builder__data')).toHaveClass(/chart-builder__visually-hidden/);
  await expect(table.locator('thead th')).toHaveText(['Quarter', 'East', 'West']);
  await expect(table.locator('tbody tr').nth(2)).toHaveText('Q3$110');
});

test('exposes the chart data and the Chart.js config to project code', async ({ page }) => {
  const result = await page.evaluate(() => {
    const el = document.querySelector('#stacked figure');
    const value = el.dataset.chartValue;
    const data = window.ChartBuilder.readValue(value);
    const config = window.ChartBuilder.toChartJsConfig(value, el);
    const chart = window.ChartBuilder.render(el);
    return { names: data.series.map((s) => s.name), type: config.type, labels: config.data.labels, same: window.ChartBuilder.getChart(el) === chart };
  });
  expect(result).toEqual({ names: ['East', 'West'], type: 'bar', labels: ['Q1', 'Q2', 'Q3'], same: true });
});

const legendPosition = (figure) => figure.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas).options.plugins.legend.position);

test('a before-render listener can change the Chart.js config of one chart', async ({ page }) => {
  await page.evaluate(() => {
    const figure = document.querySelector('#combo figure');
    figure.addEventListener('chart-builder:before-render', (event) => {
      event.detail.config.options.plugins.legend.position = 'top';
    });
    window.ChartBuilder.render(figure);
  });
  expect(await legendPosition(page.locator('#combo figure'))).toBe('top');
  expect(await legendPosition(page.locator('#lines figure'))).toBe('bottom');
});

test('onBeforeRender hooks change every chart, with the saved value at hand', async ({ page }) => {
  const seen = await page.evaluate(() => {
    const names = [];
    const stop = window.ChartBuilder.onBeforeRender((config, { value }) => {
      names.push(value.title);
      return { ...config, options: { ...config.options, plugins: { ...config.options.plugins, legend: { ...config.options.plugins.legend, position: 'right' } } } };
    });
    window.ChartBuilder.renderAll();
    stop();
    return names;
  });
  expect(seen).toEqual(['Sales and gross margin', 'Sales by channel', 'Revenue by region']);
  expect(await legendPosition(page.locator('#stacked figure'))).toBe('right');
});

test('cancelling the event leaves the canvas to project code', async ({ page }) => {
  const result = await page.evaluate(() => {
    const figure = document.querySelector('#stacked figure');
    figure.addEventListener('chart-builder:before-render', (event) => event.preventDefault(), { once: true });
    return { returned: window.ChartBuilder.render(figure), chart: window.ChartBuilder.getChart(figure) };
  });
  expect(result).toEqual({ returned: null, chart: null });
});

test('manual charts get their data table but are drawn by project code', async ({ page }) => {
  const figure = page.locator('#manual figure');
  expect(await figure.locator('canvas').evaluate((canvas) => window.Chart.getChart(canvas) ?? null)).toBeNull();
  await expect(figure.locator('.chart-builder__data tbody tr')).toHaveCount(2);

  const drawn = await page.evaluate(() => {
    const element = document.querySelector('#manual figure');
    const config = window.ChartBuilder.toChartJsConfig(element.dataset.chartValue, element);
    config.data.datasets[0].borderDash = [6, 4];
    const chart = new window.Chart(element.querySelector('canvas'), config);
    return { type: chart.config.type, dash: chart.data.datasets[0].borderDash, color: chart.data.datasets[0].borderColor };
  });
  expect(drawn).toEqual({ type: 'bar', dash: [6, 4], color: '#c4148c' });
});

test('the no-Chart.js build draws with the Chart.js the page already loads', async ({ page }) => {
  await page.goto('/playground/website-own-chartjs.html');
  await page.waitForFunction(() => window.ChartBuilder?.getChart(document.querySelector('#chart')));
  const result = await page.evaluate(() => {
    const chart = window.ChartBuilder.getChart(document.querySelector('#chart'));
    return { isPageChart: chart instanceof window.Chart, labels: chart.data.labels, color: chart.data.datasets[0].backgroundColor };
  });
  expect(result).toEqual({ isPageChart: true, labels: ['Q1', 'Q2'], color: '#00c85a' });
});
