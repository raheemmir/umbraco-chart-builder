import { expect } from '@playwright/test';
import { EDITOR } from './charts.mjs';

const COOKIE_TOKEN_PLACEHOLDER = 'Bearer [redacted]';
const CREATED = 201;

export function documentType(name, alias, isElement, properties, templateId = null) {
  const container = crypto.randomUUID();
  return {
    alias, name, description: null, icon: isElement ? 'icon-bar-chart' : 'icon-document', allowedAsRoot: !isElement,
    variesByCulture: false, variesBySegment: false, collection: null, isElement,
    containers: [{ id: container, parent: null, name: 'Content', type: 'Group', sortOrder: 0 }],
    properties: properties.map((property, index) => ({
      id: crypto.randomUUID(), container: { id: container }, alias: property.alias, name: property.name, description: null,
      dataType: { id: property.dataType }, variesByCulture: false, variesBySegment: false, sortOrder: index,
      validation: { mandatory: false, mandatoryMessage: null, regEx: null, regExMessage: null },
      appearance: { labelOnTop: false },
    })),
    allowedTemplates: templateId ? [{ id: templateId }] : [],
    defaultTemplate: templateId ? { id: templateId } : null,
    cleanup: { preventCleanup: false, keepAllVersionsNewerThanDays: null, keepLatestVersionPerDayForDays: null },
    allowedDocumentTypes: [],
    compositions: [],
  };
}

export function umbraco17Backoffice(page, { elementTypeName }) {
  async function logIn({ email, password }) {
    await page.goto('/umbraco');
    await page.getByLabel('Email').fill(email);
    await page.locator('#password-input').fill(password);
    await page.getByRole('button', { name: /login/i }).click();
    await page.waitForURL(/section/);
  }

  async function api(method, path, body) {
    return page.evaluate(async ({ method: httpMethod, path: apiPath, body: payload, authorization }) => {
      const response = await fetch(`/umbraco/management/api/v1/${apiPath}`, {
        method: httpMethod,
        headers: { Authorization: authorization, 'Content-Type': 'application/json' },
        body: payload ? JSON.stringify(payload) : undefined,
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null };
    }, { method, path, body, authorization: COOKIE_TOKEN_PLACEHOLDER });
  }

  async function create(path, body) {
    const id = crypto.randomUUID();
    const response = await api('POST', path, { id, ...body });
    expect(response.status, `POST ${path}: ${JSON.stringify(response.body)}`).toBe(CREATED);
    return id;
  }

  async function addBlock(index) {
    const before = await page.locator(EDITOR).count();
    await page.getByText(/^Add Data Visualization/).nth(index).click();
    const card = page.getByRole('link', { name: new RegExp(`^${elementTypeName}`) });
    await card.or(page.locator(EDITOR).nth(before)).first().waitFor();
    if (await card.isVisible()) await card.click();
    const editor = page.locator(EDITOR).nth(before);
    await editor.getByLabel('Spreadsheet data').waitFor();
    return editor;
  }

  async function closeBlockDialog(buttonName, editor) {
    await page.getByRole('button', { name: buttonName }).last().click();
    await editor.waitFor({ state: 'detached' });
  }

  async function reopenBlock(preview) {
    const before = await page.locator(EDITOR).count();
    await preview.click();
    const editor = page.locator(EDITOR).nth(before);
    await editor.getByLabel('Spreadsheet data').waitFor();
    return editor;
  }

  return { logIn, api, create, addBlock, closeBlockDialog, reopenBlock };
}
