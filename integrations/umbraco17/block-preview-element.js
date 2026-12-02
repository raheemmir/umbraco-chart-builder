import './editor.bundle.js';

const ELEMENT_NAME_PREFIX = 'spreadsheet-block-preview-';
const STYLESHEET_URLS = ['chart-builder.css', 'editor.css'].map((file) => new URL(`./${file}`, import.meta.url).href);

const createStylesheetLink = (href) => Object.assign(document.createElement('link'), { rel: 'stylesheet', href });

const toElementName = (contentTypeAlias) => `${ELEMENT_NAME_PREFIX}${[...contentTypeAlias.toLowerCase()]
  .map((character) => (character >= 'a' && character <= 'z') || (character >= '0' && character <= '9') ? character : '-')
  .join('')}`;

class SpreadsheetBlockPreview extends HTMLElement {
  static source = { propertyAlias: '', config: {} };

  #link = Object.assign(document.createElement('a'), { className: 'cb-block-preview' });
  #preview = document.createElement('chart-builder-preview');

  constructor() {
    super();
    this.#preview.config = this.constructor.source.config;
    this.#link.append(this.#preview);
    this.attachShadow({ mode: 'open' }).append(...STYLESHEET_URLS.map(createStylesheetLink), this.#link);
  }

  set content(content) {
    this.#preview.value = content?.[this.constructor.source.propertyAlias] ?? '';
  }

  set config(blockConfig) {
    const editPath = blockConfig?.editContentPath;
    if (editPath) this.#link.href = editPath;
    else this.#link.removeAttribute('href');
  }
}

export function blockPreviewElementFor(contentTypeAlias, source) {
  const elementName = toElementName(contentTypeAlias);
  const existing = customElements.get(elementName);
  if (existing) return existing;
  const element = class extends SpreadsheetBlockPreview {
    static source = source;
  };
  customElements.define(elementName, element);
  return element;
}
