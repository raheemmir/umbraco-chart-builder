import { expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { EXPECTED_TYPED_CHARTS } from './charts.mjs';

export const CHART_RENDER_TEMPLATE = readFileSync(new URL('./chart-render-template.cshtml', import.meta.url), 'utf8');

const SECTIONS = Object.freeze({ direct: 1, 'block-list': 1, 'block-grid': 1 });

function readFigures(page, section) {
  return page.evaluate((id) => [...document.querySelectorAll(`#${id} [data-chart-builder]`)].map((element) => {
    const value = window.ChartBuilder.readValue(element.dataset.chartValue);
    const model = window.ChartBuilder.toRenderModel(element.dataset.chartValue);
    const chart = window.ChartBuilder.getChart(element);
    return {
      title: element.querySelector('.chart-builder__title')?.textContent ?? '',
      description: element.querySelector('.chart-builder__description')?.textContent ?? '',
      source: element.querySelector('.chart-builder__source')?.textContent ?? '',
      visibleTables: [...element.querySelectorAll('table')].filter((table) => table.closest('.chart-builder__visually-hidden') === null).length,
      dataTableRows: element.querySelectorAll('.chart-builder__data tbody tr').length,
      labels: chart?.data.labels ?? [],
      colors: chart?.data.datasets.map((dataset) => dataset.backgroundColor) ?? [],
      drawn: chart?.data.datasets.map((dataset) => [dataset.label, dataset.type]) ?? [],
      saved: { title: value.title, description: value.description, source: value.source, labels: value.labels },
      shown: model.chart?.series.map((series) => [series.name, series.display]) ?? [],
    };
  }), section);
}

export async function checkWebsite(page, pageUrl) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const response = await page.goto(pageUrl);
  expect(response.status()).toBe(200);
  await page.waitForFunction(() => window.ChartBuilder);
  await page.waitForLoadState('networkidle');

  await expect(page.locator('script[src*="chart-builder.js"]'), 'the script is included once').toHaveCount(1);
  await expect(page.locator('link[href*="chart-builder.css"]'), 'the stylesheet is included once').toHaveCount(1);
  await expect(page.locator('head script[src*="chart-builder.js"]'), 'Html.ChartBuilderAssets() puts the script in the head').toHaveCount(1);
  await expect(page.locator('head link[href*="chart-builder.css"]'), 'Html.ChartBuilderAssets() puts the stylesheet in the head').toHaveCount(1);
  const PACKAGE_VERSION_QUERY = /\?v=1[37]\.\d+\.\d+/;
  await expect(page.locator('script[src*="chart-builder.js"]'), 'the script URL carries the package version').toHaveAttribute('src', PACKAGE_VERSION_QUERY);
  await expect(page.locator('link[href*="chart-builder.css"]'), 'the stylesheet URL carries the package version').toHaveAttribute('href', PACKAGE_VERSION_QUERY);

  const figures = {};
  for (const [section, count] of Object.entries(SECTIONS)) {
    figures[section] = await readFigures(page, section);
    expect(figures[section], `#${section} charts`).toHaveLength(count);
    for (const figure of figures[section]) {
      expect(figure.title).toBe(figure.saved.title);
      expect(figure.description).toBe(figure.saved.description);
      expect(figure.source).toBe(figure.saved.source ? `Source: ${figure.saved.source}` : '');
      expect(figure.labels, 'chart labels are the saved labels').toEqual(figure.saved.labels);
      expect(figure.drawn, 'chart series are the saved series').toEqual(figure.shown);
      expect(figure.visibleTables, 'no visible table').toBe(0);
      expect(figure.dataTableRows, 'one screen-reader row per label').toBe(figure.saved.labels.length);
    }
  }
  expect(errors).toEqual([]);
  return figures;
}

export async function checkTypedTemplate(page) {
  await expect(page.locator('#direct')).toHaveAttribute('data-typed', EXPECTED_TYPED_CHARTS.direct);
  await expect(page.locator('#block-list')).toHaveAttribute('data-typed', EXPECTED_TYPED_CHARTS.blockList);
  await expect(page.locator('#block-list figure.chart-builder'), '<chart-builder> tag helper renders').toHaveCount(1);
  await expect(page.locator('#block-grid figure.chart-builder.grid-chart'), 'Html.ChartBuilderAsync with ChartRenderOptions renders').toHaveCount(1);
}

export async function checkDeliveryApi(request, url, savedDirect) {
  const response = await request.get(url);
  expect(response.status()).toBe(200);
  const delivery = await response.json();
  const deliveredChart = delivery.properties.directVisualization;
  expect(typeof deliveredChart, 'the Delivery API returns the chart as a JSON object').toBe('object');
  expect(deliveredChart.labels).toEqual(savedDirect.labels);
  expect(deliveredChart.series).toEqual(savedDirect.series);
  expect(delivery.properties.blockList.items[0].content.properties.visualization.stacked).toBe(true);
}
