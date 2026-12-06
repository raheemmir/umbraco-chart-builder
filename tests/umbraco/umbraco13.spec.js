import { expect, test } from '@playwright/test';
import { SITES } from './harness/config.mjs';
import { readCredentials } from './harness/sites.mjs';
import {
  asChart, DIRECT_DATA, DIRECT_LABELS, EDITOR, LARGE_DATA, LARGE_ROW_COUNT, LIST_COLORS, LIST_DATA, paste, pickColor, PICKED_COLOR,
  uniqueSuffix, valueOf,
} from './support/charts.mjs';
import { umbraco13Backoffice } from './support/backoffice13.mjs';
import { CHART_RENDER_TEMPLATE, checkDeliveryApi, checkTypedTemplate, checkWebsite } from './support/website.mjs';

const SITE = SITES[13];
const PALETTE_CONFIG = [{ value: '00c85a', label: 'Green' }, { value: '0b1f3a', label: 'Navy' }, { value: 'f5b700', label: 'Gold' }];
const BLOCK_PREVIEW_VIEW = '~/App_Plugins/ChartBuilder/block-preview.html';

test.describe.configure({ mode: 'serial' });

const state = { suffix: uniqueSuffix(), editorErrors: [] };
let context;
let page;
let backoffice;

const asText = (value) => (typeof value === 'string' ? value : JSON.stringify(value));

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext({ baseURL: SITE.url, viewport: { width: 1400, height: 1000 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: SITE.url });
  page = await context.newPage();
  page.on('pageerror', (error) => state.editorErrors.push(error.message));

  backoffice = umbraco13Backoffice(page);
  await backoffice.logIn(readCredentials());
});

test.afterAll(async () => {
  await context?.close();
});

test('the package registers the Chart Builder property editor', async () => {
  const grouped = (await backoffice.api('GET', 'datatype/GetGroupedPropertyEditors')).body;
  expect(Object.values(grouped).flat().find((editor) => editor.alias === 'ChartBuilder')?.name).toBe('Chart Builder');
});

test('the editor is listed in the property editor picker', async () => {
  await page.goto('/umbraco#/settings/dataTypes/edit/-1?create=true');
  await page.locator('[data-element="property-editor-add"] button').click();
  await page.getByPlaceholder(/type to filter|search/i).first().fill('chart');
  await expect(page.getByText('Chart Builder', { exact: true }).first()).toBeVisible();
  await page.keyboard.press('Escape');
});

test('the Data Type has the palette settings', async () => {
  const dataType = await backoffice.saveDataType(`Chart Builder ${state.suffix}`, 'ChartBuilder', [
    { key: 'colors', value: PALETTE_CONFIG },
    { key: 'allowCustomColors', value: '1' },
  ]);
  state.dataTypeId = dataType.id;
  await page.goto(`/umbraco#/settings/dataTypes/edit/${dataType.id}`);
  await expect(page.getByText('Colour palette', { exact: true })).toBeVisible();
  await expect(page.getByText('#00c85a').first()).toBeVisible();
});

test('creates the element type, Block List, Block Grid, template and page type', async () => {
  const elementType = await backoffice.saveContentType({
    name: `Data Visualization ${state.suffix}`, alias: `dataVisualization${state.suffix}`, isElement: true,
    properties: [{ alias: 'visualization', label: 'Visualization', dataTypeId: state.dataTypeId }],
  });
  const blockList = await backoffice.saveDataType(`Report Blocks List ${state.suffix}`, 'Umbraco.BlockList', [
    { key: 'blocks', value: [{ contentElementTypeKey: elementType.key, label: 'Data visualization', editorSize: 'large' }] },
  ]);
  const blockGrid = await backoffice.saveDataType(`Report Blocks Grid ${state.suffix}`, 'Umbraco.BlockGrid', [
    { key: 'blocks', value: [{ contentElementTypeKey: elementType.key, label: 'Data visualization', editorSize: 'large', view: BLOCK_PREVIEW_VIEW, allowAtRoot: true, allowInAreas: true, columnSpanOptions: [], areas: [] }] },
    { key: 'gridColumns', value: 12 },
  ]);

  const templateAlias = `chartRenderTest${state.suffix}`;
  await backoffice.saveTemplate(`Chart Render Test ${state.suffix}`, templateAlias, CHART_RENDER_TEMPLATE);

  state.pageTypeAlias = `reportPage${state.suffix}`;
  await backoffice.saveContentType({
    name: `Report Page ${state.suffix}`, alias: state.pageTypeAlias, isElement: false, template: templateAlias,
    properties: [
      { alias: 'blockList', label: 'Block List', dataTypeId: blockList.id },
      { alias: 'blockGrid', label: 'Block Grid', dataTypeId: blockGrid.id },
      { alias: 'directVisualization', label: 'Direct visualization', dataTypeId: state.dataTypeId },
    ],
  });
});

test('pastes into a property, edits it as a table, and marks the page as changed', async () => {
  await page.goto(`/umbraco#/content/content/edit/-1?doctype=${state.pageTypeAlias}&create=true`);
  await page.reload();
  await page.locator('[data-element="editor-name-field"]:visible').fill(`Report ${state.suffix}`);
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
  expect(await backoffice.modelValueOf(direct), 'the AngularJS model holds the editor value').toBe(await valueOf(direct));
  expect(await backoffice.isFormDirty()).toBe(true);
});

test('creates a Block List chart with a palette colour', async () => {
  const dialog = await backoffice.addBlock(0);
  await paste(page, dialog, LIST_DATA);
  await dialog.getByLabel('Stack bars').check();
  await pickColor(dialog, 'Share', PICKED_COLOR);
  await backoffice.closeBlockDialog(/^(create|submit)$/i, dialog);
});

test('creates a Block Grid chart with 5,000 rows, shown on the canvas', async () => {
  const dialog = await backoffice.addBlock(1);
  await dialog.evaluate((element, text) => {
    const textarea = element.querySelector('[data-setting="pastedText"]');
    textarea.value = text;
    textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
  }, LARGE_DATA);
  await expect(dialog.getByRole('status')).toHaveText('5,000 rows · 6 columns');
  await backoffice.closeBlockDialog(/^(create|submit)$/i, dialog);
  await expect(page.locator('umb-block-grid-entry .cb-block-preview canvas').first()).toBeVisible();
});

test('saves and publishes every chart as version 1 JSON', async () => {
  await page.getByRole('button', { name: /^save and publish$/i }).first().click();
  await page.waitForURL(/content\/edit\/\d+$/);
  state.nodeId = Number(page.url().match(/edit\/(\d+)$/)[1]);

  const content = (await backoffice.api('GET', `content/GetById?id=${state.nodeId}`)).body;
  state.contentKey = content.key;
  state.pageUrl = new URL(content.urls[0].text, SITE.url).href;
  const values = Object.fromEntries(content.variants[0].tabs.flatMap((tab) => tab.properties).map((property) => [property.alias, property.value]));
  state.directText = asText(values.directVisualization);
  state.direct = asChart(values.directVisualization);
  expect(state.direct.version).toBe(1);
  expect(state.direct.labels).toEqual(DIRECT_LABELS);
  expect(state.direct.series.find((series) => series.name === 'Margin').type).toBe('line');
  expect(state.direct.series.find((series) => series.name === 'Margin')).toMatchObject({ showValues: true, labelPosition: 'below' });
  expect(state.direct.series.find((series) => series.name === 'Revenue').values).toEqual([12400, 13950, 11200, -2100]);

  const list = asChart(values.blockList.contentData[0].visualization);
  expect(list.stacked).toBe(true);
  expect(list.series.map((series) => series.color)).toEqual(LIST_COLORS);
  expect(asChart(values.blockGrid.contentData[0].visualization).labels).toHaveLength(LARGE_ROW_COUNT);
});

test('reopens the property and both blocks exactly as saved, without marking the page as changed', async () => {
  await page.reload();
  const reopened = page.locator(EDITOR).first();
  await reopened.getByLabel('Spreadsheet data').waitFor();
  await expect.poll(() => valueOf(reopened)).toBe(state.directText);
  expect(typeof await backoffice.modelValueOf(reopened), 'the adapter keeps the model value a string').toBe('string');
  await expect(reopened.getByRole('radiogroup', { name: 'Display for Margin' }).getByLabel('Line')).toBeChecked();
  await expect(reopened.locator('summary[aria-label^="Labels for Margin:"]')).toHaveAttribute('aria-label', 'Labels for Margin: Below');
  await expect(reopened.locator('canvas')).toBeVisible();
  expect(await backoffice.isFormDirty(), 'loading must not mark the page as changed').toBe(false);

  let dialog = await backoffice.reopenBlock(page.locator('umb-block-list-entry, .umb-block-list').getByText('Data visualization', { exact: true }).first());
  await expect(dialog.getByLabel('Stack bars')).toBeChecked();
  expect(JSON.parse(await valueOf(dialog)).series.map((series) => series.color)).toEqual(LIST_COLORS);
  await expect(dialog.getByRole('status')).toHaveText('4 rows · 3 columns');
  await backoffice.closeBlockDialog(/^close$/i, dialog);

  dialog = await backoffice.reopenBlock(page.locator('umb-block-grid-entry .cb-block-preview').first());
  await expect(dialog.getByRole('status')).toHaveText('5,000 rows · 5 columns');
  expect(JSON.parse(await valueOf(dialog)).labels).toHaveLength(LARGE_ROW_COUNT);
  await backoffice.closeBlockDialog(/^close$/i, dialog);
});

test('the published page draws every chart in the saved colours', async ({}, testInfo) => {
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
  await checkDeliveryApi(context.request, `${SITE.url}${SITE.deliveryApi}/content/item/${state.contentKey}`, state.direct);
});

test('the backoffice logged no editor errors', async () => {
  expect(state.editorErrors).toEqual([]);
});
