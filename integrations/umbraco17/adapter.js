import './editor.bundle.js';

const ELEMENT_NAME = 'chart-builder-property-editor-ui';
const STYLESHEET_URLS = ['chart-builder.css', 'editor.css'].map((file) => new URL(`./${file}`, import.meta.url).href);

const asSavedValueText = (value) => {
  if (value === null || value === undefined) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
};

const createStylesheetLink = (href) => Object.assign(document.createElement('link'), { rel: 'stylesheet', href });

export class ChartBuilderPropertyEditorUi extends HTMLElement {
  #editor = document.createElement('chart-builder-editor');
  #value = '';

  constructor() {
    super();
    this.#editor.addEventListener('change', (event) => this.#announceChangeToUmbraco(event));
    this.attachShadow({ mode: 'open' }).append(...STYLESHEET_URLS.map(createStylesheetLink), this.#editor);
  }

  get value() {
    return this.#value;
  }

  set value(value) {
    this.#value = asSavedValueText(value);
    this.#editor.value = this.#value;
  }

  set config(dataTypeConfig) {
    this.#editor.config = {
      colors: dataTypeConfig?.getValueByAlias?.('colors'),
      allowCustomColors: dataTypeConfig?.getValueByAlias?.('allowCustomColors'),
    };
  }

  get readonly() {
    return this.#editor.readonly;
  }

  set readonly(readonly) {
    this.#editor.readonly = Boolean(readonly);
  }

  #announceChangeToUmbraco(editorChange) {
    editorChange.stopPropagation();
    this.#value = this.#editor.value;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: false }));
  }
}

if (!customElements.get(ELEMENT_NAME)) customElements.define(ELEMENT_NAME, ChartBuilderPropertyEditorUi);

export { ChartBuilderPropertyEditorUi as element };
export default ChartBuilderPropertyEditorUi;
