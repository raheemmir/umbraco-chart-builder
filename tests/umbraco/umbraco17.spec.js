import { expect, test } from '@playwright/test';
import { SITES } from './harness/config.mjs';
import { readCredentials } from './harness/sites.mjs';
import {
  asChart, DIRECT_DATA, DIRECT_LABELS, EDITOR, LARGE_DATA, LARGE_ROW_COUNT, LIST_COLORS, LIST_DATA, paste, pickColor, PICKED_COLOR,
  uniqueSuffix, valueOf,
} from './support/charts.mjs';
import { documentType, umbraco17Backoffice } from './support/backoffice17.mjs';
import { CHART_RENDER_TEMPLATE, checkDeliveryApi, checkTypedTemplate, checkWebsite } from './support/website.mjs';

const SITE = SITES[17];
const PALETTE_CONFIG = [{ label: 'Green', value: '#00c85a' }, { label: 'Navy', value: '#0b1f3a' }, { label: 'Gold', value: '#f5b700' }];

test.describe.configure({ mode: 'serial' });

const state = { suffix: uniqueSuffix(), editorErrors: [] };
let context;
let page;
let backoffice;

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext({ baseURL: SITE.url, ignoreHTTPSErrors: true, viewport: { width: 1400, height: 1000 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: SITE.url });
  page = await context.newPage();
  page.on('pageerror', (error) => state.editorErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && /ChartBuilder|chart-builder|Change Event/i.test(message.text())) state.editorErrors.push(message.text());
  });

  backoffice = umbraco17Backoffice(page, { elementTypeName: `Data Visualization ${state.suffix}` });
  await backoffice.logIn(readCredentials());
});

test.afterAll(async () => {
  await context?.close();
});

test('the package registers the Chart Builder property editor', async () => {
  const manifests = await backoffice.api('GET', 'manifest/manifest/private');
  const editor = manifests.body.flatMap((manifest) => manifest.extensions).find((extension) => extension.alias === 'ChartBuilder');
  expect(editor?.type).toBe('propertyEditorUi');
});

test('the Data Type has the palette settings and no text area settings', async () => {
  state.dataTypeId = await backoffice.create('data-type', {
    name: `Chart Builder ${state.suffix}`, editorAlias: 'ChartBuilder', editorUiAlias: 'ChartBuilder', parent: null,
    values: [{ alias: 'colors', value: PALETTE_CONFIG }, { alias: 'allowCustomColors', value: true }],
  });
  await page.goto(`/umbraco/section/settings/workspace/data-type/edit/${state.dataTypeId}`);
  await expect(page.getByText('Colour palette', { exact: true })).toBeVisible();
  await expect(page.getByText('Allow custom colours', { exact: true })).toBeVisible();
  await expect(page.getByText('Maximum allowed characters')).toHaveCount(0);
});

test('the editor is listed in the property editor picker', async () => {
  await page.getByRole('button', { name: /change/i }).first().click();
  const picker = page.locator('uui-modal-sidebar').last();
  await picker.locator('uui-input#filter input').fill('chart');
  await expect(picker.getByText('Chart Builder', { exact: true })).toBeVisible();
  await expect(picker.getByText('Tags', { exact: true })).toBeHidden();
  await page.keyboard.press('Escape');
});

test('creates the element type, Block List, Block Grid, template and page type', async () => {
  const elementTypeId = await backoffice.create('document-type', documentType(`Data Visualization ${state.suffix}`, `dataVisualization${state.suffix}`, true, [
    { alias: 'visualization', name: 'Visualization', dataType: state.dataTypeId },
  ]));
  const blockListId = await backoffice.create('data-type', {
    name: `Report Blocks List ${state.suffix}`, editorAlias: 'Umbraco.BlockList', editorUiAlias: 'Umb.PropertyEditorUi.BlockList', parent: null,
    values: [{ alias: 'blocks', value: [{ contentElementTypeKey: elementTypeId, label: 'Data visualization', editorSize: 'large' }] }],
  });
  const blockGridId = await backoffice.create('data-type', {
    name: `Report Blocks Grid ${state.suffix}`, editorAlias: 'Umbraco.BlockGrid', editorUiAlias: 'Umb.PropertyEditorUi.BlockGrid', parent: null,
    values: [
      { alias: 'blocks', value: [{ contentElementTypeKey: elementTypeId, label: 'Data visualization', editorSize: 'large', allowAtRoot: true, allowInAreas: true }] },
      { alias: 'gridColumns', value: 12 },
    ],
  });
  const templateId = await backoffice.create('template', { name: `Chart Render Test ${state.suffix}`, alias: `chartRenderTest${state.suffix}`, content: CHART_RENDER_TEMPLATE });
  state.pageTypeId = await backoffice.create('document-type', documentType(`Report Page ${state.suffix}`, `reportPage${state.suffix}`, false, [
    { alias: 'blockList', name: 'Block List', dataType: blockListId },
    { alias: 'blockGrid', name: 'Block Grid', dataType: blockGridId },
    { alias: 'directVisualization', name: 'Direct visualization', dataType: state.dataTypeId },
  ], templateId));
});

test('pastes into a property and edits it as a table', async () => {
  await page.goto(`/umbraco/section/content/workspace/document/create/parent/document-root/null/${state.pageTypeId}`);
  await page.getByLabel(/name/i).first().fill(`Report ${state.suffix}`);
  const direct = page.locator(EDITOR).first();
  await direct.getByLabel('Spreadsheet data').waitFor();
  await paste(page, direct, DIRECT_DATA);
  await direct.getByRole('radiogroup', { name: 'Display for Margin' }).getByLabel('Line').check();
  await direct.locator('summary[aria-label^="Labels for Margin:"]').click();
  await direct.getByRole('radiogroup', { name: 'Labels for Margin' }).locator('label').filter({ hasText: /^Below/ }).click();
  await expect(direct.locator('summary[aria-label^="Labels for Margin:"]')).toHaveAttribute('aria-label', 'Labels for Margin: Below');

  await direct.getByRole('tab', { name: 'Edit as table' }).click();
  await expect(direct.getByLabel('Header for column 1', { exact: true })).toHaveValue('Quarter');
  await direct.getByLabel('Row 1, column 1', { exact: true }).fill('Q1 2025 (restated)');
  await direct.getByLabel('Row 1, column 1', { exact: true }).fill('Q1 2025');
  await direct.getByRole('tab', { name: 'Paste from Excel' }).click();
  await expect(direct.getByRole('status')).toHaveText('4 rows · 4 columns');
});

test('creates a Block List chart with a palette colour', async () => {
  const dialog = await backoffice.addBlock(0);
  await paste(page, dialog, LIST_DATA);
  await dialog.getByLabel('Stack bars').check();
  await pickColor(dialog, 'Share', PICKED_COLOR);
  await backoffice.closeBlockDialog(/^(create|add|submit)$/i, dialog);
});

test('creates a Block Grid chart with 5,000 rows, and both canvases show their chart', async () => {
  const dialog = await backoffice.addBlock(1);
  await paste(page, dialog, LARGE_DATA);
  await expect(dialog.getByRole('status')).toHaveText('5,000 rows · 6 columns');
  await backoffice.closeBlockDialog(/^(create|add|submit)$/i, dialog);
  await expect(page.locator('.cb-block-preview canvas')).toHaveCount(2);
});

test('saves every chart as version 1 JSON', async () => {
  await page.getByRole('button', { name: /^save$/i }).click();
  await page.waitForURL(/workspace\/document\/edit\//);
  [, state.documentId] = page.url().match(/edit\/([0-9a-f-]{36})/);

  const saved = await backoffice.api('GET', `document/${state.documentId}`);
  state.savedValues = saved.body.values;
  const values = Object.fromEntries(saved.body.values.map((value) => [value.alias, value.value]));
  state.direct = asChart(values.directVisualization);
  expect(state.direct.version).toBe(1);
  expect(state.direct.labels).toEqual(DIRECT_LABELS);
  expect(state.direct.series.find((series) => series.name === 'Margin').type).toBe('line');
  expect(state.direct.series.find((series) => series.name === 'Margin')).toMatchObject({ showValues: true, labelPosition: 'below' });
  expect(state.direct.series.find((series) => series.name === 'Revenue').values).toEqual([12400, 13950, 11200, -2100]);

  const list = asChart(values.blockList.contentData[0].values.find((value) => value.alias === 'visualization').value);
  expect(list.stacked).toBe(true);
  expect(list.series.map((series) => series.color)).toEqual(LIST_COLORS);
  const grid = asChart(values.blockGrid.contentData[0].values.find((value) => value.alias === 'visualization').value);
  expect(grid.labels).toHaveLength(LARGE_ROW_COUNT);
});

test('reopens the property and both blocks exactly as saved', async () => {
  await page.reload();
  const reopened = page.locator(EDITOR).first();
  await reopened.getByLabel('Spreadsheet data').waitFor();
  await expect.poll(async () => JSON.parse(await valueOf(reopened))).toEqual(state.direct);
  await expect(reopened.getByRole('radiogroup', { name: 'Display for Margin' }).getByLabel('Line')).toBeChecked();
  await expect(reopened.locator('summary[aria-label^="Labels for Margin:"]')).toHaveAttribute('aria-label', 'Labels for Margin: Below');
  await expect(reopened.locator('canvas')).toBeVisible();

  let dialog = await backoffice.reopenBlock(page.locator('.cb-block-preview').nth(0));
  await expect(dialog.getByLabel('Stack bars')).toBeChecked();
  expect(JSON.parse(await valueOf(dialog)).series.map((series) => series.color)).toEqual(LIST_COLORS);
  await expect(dialog.getByRole('status')).toHaveText('4 rows · 3 columns');
  await backoffice.closeBlockDialog(/^close$/i, dialog);

  dialog = await backoffice.reopenBlock(page.locator('.cb-block-preview').nth(1));
  await expect(dialog.getByRole('status')).toHaveText('5,000 rows · 5 columns');
  expect(JSON.parse(await valueOf(dialog)).labels).toHaveLength(LARGE_ROW_COUNT);
  await backoffice.closeBlockDialog(/^close$/i, dialog);

  const after = await backoffice.api('GET', `document/${state.documentId}`);
  expect(after.body.values, 'opening charts does not change them').toEqual(state.savedValues);
});

test('publishes a page that draws every chart in the saved colours', async ({}, testInfo) => {
  const published = await backoffice.api('PUT', `document/${state.documentId}/publish`, { publishSchedules: [{ culture: null }] });
  expect(published.status).toBe(200);
  const urls = await backoffice.api('GET', `document/urls?id=${state.documentId}`);
  state.pageUrl = new URL(urls.body[0].urlInfos[0].url, SITE.url).href;

  const website = await context.newPage();
  const figures = await checkWebsite(website, state.pageUrl);
  expect(figures['block-list'][0].colors, 'the colours picked in the backoffice').toEqual(LIST_COLORS);
  await testInfo.attach('website', { body: await website.screenshot({ fullPage: true }), contentType: 'image/png' });
  state.website = website;
});

test('templates get a typed ChartValue from Html.ChartBuilderAsync and <chart-builder>', async () => {
  await checkTypedTemplate(state.website);
  await state.website.close();
});

test('the Delivery API returns the chart as a JSON object', async () => {
  await checkDeliveryApi(context.request, `${SITE.url}${SITE.deliveryApi}/content/item/${state.documentId}`, state.direct);
});

test('the backoffice logged no editor errors', async () => {
  expect(state.editorErrors).toEqual([]);
});
