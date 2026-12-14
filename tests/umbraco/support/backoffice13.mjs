import { expect } from '@playwright/test';
import { EDITOR } from './charts.mjs';

const ANGULAR_JSON_PREFIX = ")]}',\n";
const OK = 200;
const ANGULAR_DEBUG_INFO_FLAG = 'NG_ENABLE_DEBUG_INFO!';

export function umbraco13Backoffice(page) {
  async function logIn({ email, password }) {
    await page.addInitScript((flag) => {
      if (!window.name.startsWith(flag)) window.name = `${flag}${window.name}`;
    }, ANGULAR_DEBUG_INFO_FLAG);
    await page.goto('/umbraco');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.keyboard.press('Enter');
    await page.waitForURL(/#\/content/);
    await page.addLocatorHandler(page.getByRole('button', { name: "Don't show this tour again" }), (button) => button.click());
    await page.addLocatorHandler(page.getByRole('button', { name: 'No thanks' }), (button) => button.click());
  }

  async function api(method, path, body) {
    return page.evaluate(async ({ method: httpMethod, path: apiPath, body: payload, prefix }) => {
      const xsrf = decodeURIComponent(document.cookie.split('; ').find((cookie) => cookie.startsWith('UMB-XSRF-TOKEN='))?.split('=')[1] ?? '');
      const response = await fetch(`/umbraco/backoffice/umbracoapi/${apiPath}`, {
        method: httpMethod,
        headers: { 'Content-Type': 'application/json', 'X-UMB-XSRF-TOKEN': xsrf },
        body: payload ? JSON.stringify(payload) : undefined,
      });
      const text = await response.text();
      const json = text.startsWith(prefix) ? text.slice(prefix.length) : text;
      return { status: response.status, body: json ? JSON.parse(json) : null };
    }, { method, path, body, prefix: ANGULAR_JSON_PREFIX });
  }

  async function saveDataType(name, editor, preValues) {
    const response = await api('POST', 'datatype/PostSave', { id: 0, parentId: -1, name, selectedEditor: editor, action: 'saveNew', preValues });
    expect(response.status, `Data type "${name}": ${JSON.stringify(response.body)}`).toBe(OK);
    return response.body;
  }

  async function saveContentType({ name, alias, isElement, properties, template = null }) {
    const model = (await api('GET', 'contenttype/GetEmpty?parentId=-1')).body;
    Object.assign(model, {
      name, alias, isElement, allowAsRoot: !isElement, icon: isElement ? 'icon-bar-chart' : 'icon-document', action: 'saveNew',
      allowedTemplates: template ? [template] : [], defaultTemplate: template, compositeContentTypes: [], allowedContentTypes: [],
      groups: [{
        name: 'Content', alias: 'content', type: 0, sortOrder: 0,
        properties: properties.map((property, index) => ({
          id: 0, alias: property.alias, label: property.label, dataTypeId: property.dataTypeId, sortOrder: index, validation: { mandatory: false },
          allowCultureVariant: false, allowSegmentVariant: false, labelOnTop: false, isSensitiveData: false,
        })),
      }],
    });
    const response = await api('POST', 'contenttype/PostSave', model);
    expect(response.status, `Content type "${name}": ${JSON.stringify(response.body)}`).toBe(OK);
    return response.body;
  }

  async function saveTemplate(name, alias, content) {
    const scaffold = (await api('GET', 'template/GetScaffold?id=-1')).body;
    const created = await api('POST', 'template/PostSave', { ...scaffold, name, alias, content });
    expect(created.status, `Template "${name}"`).toBe(OK);
    const template = (await api('GET', `template/GetById?id=${created.body.id}`)).body;
    const updated = await api('POST', 'template/PostSave', { ...template, content });
    expect(updated.status, `Template "${name}" content`).toBe(OK);
  }

  const modelValueOf = (editor) => editor.evaluate((element) => window.angular.element(element.parentElement).scope().model.value);

  const isFormDirty = () => page.evaluate(() => window.angular.element(document.querySelector('form[name=contentForm]')).controller('form').$dirty);

  async function addBlock(index) {
    const before = await page.locator(EDITOR).count();
    await page.getByText(/^Add Data Visualization/).nth(index).click();
    const editor = page.locator(EDITOR).nth(before);
    await editor.getByLabel('Spreadsheet data').waitFor();
    return editor;
  }

  async function closeBlockDialog(buttonName, editor) {
    await page.getByRole('button', { name: buttonName }).last().click();
    await editor.waitFor({ state: 'detached' });
  }

  async function reopenBlock(entry) {
    const before = await page.locator(EDITOR).count();
    await entry.click();
    const editor = page.locator(EDITOR).nth(before);
    await editor.getByLabel('Spreadsheet data').waitFor();
    return editor;
  }

  return { logIn, api, saveDataType, saveContentType, saveTemplate, modelValueOf, isFormDirty, addBlock, closeBlockDialog, reopenBlock };
}
