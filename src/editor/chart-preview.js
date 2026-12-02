import { toSavedValueText } from '../settings/chart-value.js';
import { toRenderModel } from '../rendering/render-model.js';
import { readEditorConfig } from './editor-config.js';
import { createPreviewPanel } from './preview-panel.js';

const ELEMENT_NAME = 'chart-builder-preview';
const EMPTY_MESSAGE = 'No data yet. Open this block and paste a table from Excel.';
const CSS_CLASSES = Object.freeze({ empty: 'cb-block-preview__empty' });

class ChartBuilderPreview extends HTMLElement {
  #value = '';
  #config = readEditorConfig({});
  #figureElement = document.createElement('figure');
  #emptyMessage = Object.assign(document.createElement('p'), { className: CSS_CLASSES.empty, textContent: EMPTY_MESSAGE });
  #preview = null;

  get value() {
    return this.#value;
  }

  set value(savedValue) {
    const text = toSavedValueText(savedValue);
    if (text === this.#value) return;
    this.#value = text;
    this.#render();
  }

  set config(config) {
    this.#config = readEditorConfig(config);
    this.#render();
  }

  connectedCallback() {
    if (!this.#preview) {
      this.replaceChildren(this.#figureElement, this.#emptyMessage);
      this.#preview = createPreviewPanel(this.#figureElement);
    }
    this.#render();
  }

  disconnectedCallback() {
    this.#preview?.dispose();
  }

  #render() {
    if (!this.#preview || !this.isConnected) return;
    const isEmpty = !this.#value.trim();
    this.#figureElement.hidden = isEmpty;
    this.#emptyMessage.hidden = !isEmpty;
    if (!isEmpty) this.#preview.show(toRenderModel(this.#value, { palette: this.#config.palette }));
  }
}

if (!customElements.get(ELEMENT_NAME)) customElements.define(ELEMENT_NAME, ChartBuilderPreview);
