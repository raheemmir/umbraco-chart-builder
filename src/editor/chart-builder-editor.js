import { gridToTabSeparated } from '../parsing/convert-to-tab-separated.js';
import { hasData, parseSpreadsheet } from '../parsing/parse-spreadsheet.js';
import { splitIntoGrid } from '../parsing/parse-table.js';
import { detectChartType } from '../settings/chart-type.js';
import { createDefaultSettings } from '../settings/default-settings.js';
import { toSavedValueText } from '../settings/chart-value.js';
import { readSavedValue, toChartValue, writeSavedValue } from '../settings/saved-value.js';
import { carrySeriesToNewData, matchSeriesToColumns } from '../settings/series-settings.js';
import { updateSetting } from '../settings/update-setting.js';
import { buildRenderModel } from '../rendering/render-model.js';
import { renderChartPanel } from './chart-panel.js';
import { readCsvFile } from './csv-import.js';
import { DATA_SOURCES, renderDataPanel, sameTextIgnoringLineEndings } from './data-panel.js';
import { readEditorConfig } from './editor-config.js';
import { createEditorView } from './editor-view.js';
import { applyReadonly, committingEventFor, controlValue } from './form-controls.js';
import { focusCell } from './table-editor.js';
import { addColumn, addRow, gridFromTabSeparated, pasteBlock, removeColumn, removeRow, setCell } from './table-grid.js';
import './chart-preview.js';

const ELEMENT_NAME = 'chart-builder-editor';
const LISTENED_EVENTS = Object.freeze(['input', 'change', 'click', 'paste', 'dragover', 'dragleave', 'drop']);
const DRAG_OVER_CLASS = 'cb-dropzone--active';

const pastesSeveralCells = (text) => text.includes('\t') || text.includes('\n');

class ChartBuilderEditor extends HTMLElement {
  static observedAttributes = ['readonly'];

  #settings = createDefaultSettings();
  #spreadsheet = parseSpreadsheet('');
  #savedValue = '';
  #notices = [];
  #config = readEditorConfig({});
  #isReadonly = false;
  #dataSource = DATA_SOURCES.paste;
  #tableGrid = null;
  #csvImportMessage = '';
  #view = null;
  #listeners = null;

  get value() {
    return this.#savedValue;
  }

  set value(savedValue) {
    const text = toSavedValueText(savedValue);
    if (text === this.#savedValue) return;
    const { settings, notices } = readSavedValue(text);
    this.#spreadsheet = parseSpreadsheet(settings.pastedText);
    this.#settings = { ...settings, series: matchSeriesToColumns(settings.series, this.#spreadsheet.columns) };
    this.#savedValue = text;
    this.#notices = notices;
    this.#render();
  }

  get config() {
    return { ...this.#config };
  }

  set config(config) {
    this.#config = readEditorConfig(config);
    this.#render();
  }

  get readonly() {
    return this.#isReadonly;
  }

  set readonly(readonly) {
    this.#isReadonly = Boolean(readonly);
    this.#render();
  }

  attributeChangedCallback(name, _oldValue, newValue) {
    if (name === 'readonly') this.readonly = newValue !== null;
  }

  connectedCallback() {
    this.#view ??= createEditorView(this);
    this.#listeners = new AbortController();
    for (const eventType of LISTENED_EVENTS) {
      this.#view.root.addEventListener(eventType, (event) => this.#onEvent(event), { signal: this.#listeners.signal });
    }
    this.#render();
  }

  disconnectedCallback() {
    this.#listeners?.abort();
    this.#view?.preview.dispose();
  }

  #onEvent(event) {
    if (event.type === 'input' || event.type === 'change') event.stopPropagation();
    const actionElement = event.target.closest?.('[data-action]');
    if (actionElement) this.#onAction(event, actionElement);
    else if (event.type === 'input' || event.type === 'change') this.#onSettingControl(event);
  }

  #onAction(event, element) {
    const { action } = element.dataset;
    if (action === 'choose-data-source' && event.type === 'click') this.#chooseDataSource(element.dataset.dataSource);
    if (this.#isReadonly) return;

    const rowIndex = Number(element.dataset.row);
    const columnIndex = Number(element.dataset.column);
    if (action === 'edit-cell' && event.type === 'input') this.#editTable((grid) => setCell(grid, rowIndex, columnIndex, element.value));
    if (action === 'edit-cell' && event.type === 'paste') this.#pasteIntoTable(event, rowIndex, columnIndex);
    if (action === 'add-row' && event.type === 'click') this.#addRowAndFocusIt();
    if (action === 'add-column' && event.type === 'click') this.#editTable(addColumn);
    if (action === 'remove-row' && event.type === 'click') this.#editTable((grid) => removeRow(grid, rowIndex));
    if (action === 'remove-column' && event.type === 'click') this.#editTable((grid) => removeColumn(grid, columnIndex));
    if (action === 'import-csv' && event.type === 'change') this.#importCsv(element.files?.[0], element);
    if (action === 'drop-csv') this.#onCsvDrag(event, element);
  }

  #onSettingControl(event) {
    const control = event.target;
    const setting = control.dataset?.setting;
    if (!setting || this.#isReadonly || event.type !== committingEventFor(control)) return;
    const nextSettings = this.#settingsAfterChange(setting, controlValue(control), control.dataset.column);
    if (setting === 'seriesColor' && control.type === 'radio') control.closest('details')?.removeAttribute('open');
    if (nextSettings) this.#commit(nextSettings);
  }

  #settingsAfterChange(setting, value, column) {
    const settings = this.#settings;
    if (setting === 'pastedText') return sameTextIgnoringLineEndings(value, settings.pastedText) ? null : this.#withNewPastedData(value);
    return updateSetting(settings, setting, value, { column, columns: this.#spreadsheet.columns });
  }

  #withNewPastedData(pastedText) {
    const spreadsheet = parseSpreadsheet(pastedText);
    const series = carrySeriesToNewData(this.#settings.series, this.#spreadsheet.columns, spreadsheet.columns);
    this.#spreadsheet = spreadsheet;
    this.#notices = [];
    return { ...this.#settings, pastedText, series };
  }

  #commit(nextSettings) {
    this.#settings = nextSettings;
    this.#savedValue = writeSavedValue(nextSettings, { spreadsheet: this.#spreadsheet, palette: this.#config.palette });
    this.#render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #chooseDataSource(dataSource) {
    if (!Object.values(DATA_SOURCES).includes(dataSource)) return;
    this.#dataSource = dataSource;
    this.#render();
  }

  #currentTableGrid() {
    const tableStillMatchesData = this.#tableGrid
      && sameTextIgnoringLineEndings(gridToTabSeparated(this.#tableGrid), this.#settings.pastedText);
    if (!tableStillMatchesData) this.#tableGrid = gridFromTabSeparated(this.#settings.pastedText);
    return this.#tableGrid;
  }

  #editTable(changeGrid) {
    this.#tableGrid = changeGrid(this.#currentTableGrid());
    const pastedText = gridToTabSeparated(this.#tableGrid);
    if (sameTextIgnoringLineEndings(pastedText, this.#settings.pastedText)) this.#render();
    else this.#commit(this.#withNewPastedData(pastedText));
  }

  #addRowAndFocusIt() {
    this.#editTable(addRow);
    focusCell(this.#view.parts.tablePanel, this.#tableGrid.length - 1, 0);
  }

  #pasteIntoTable(event, rowIndex, columnIndex) {
    const pasted = event.clipboardData?.getData('text/plain') ?? '';
    if (!pastesSeveralCells(pasted)) return;
    event.preventDefault();
    this.#editTable((grid) => pasteBlock(grid, rowIndex, columnIndex, splitIntoGrid(pasted).grid));
  }

  async #importCsv(file, fileInput) {
    if (!file) return;
    const { text, notices, message } = await readCsvFile(file);
    if (fileInput) fileInput.value = '';
    this.#csvImportMessage = message;
    if (!text) {
      this.#notices = notices;
      this.#render();
      return;
    }
    const nextSettings = this.#withNewPastedData(text);
    this.#notices = notices;
    this.#commit(nextSettings);
  }

  #onCsvDrag(event, dropZone) {
    if (event.type === 'dragover') {
      event.preventDefault();
      dropZone.classList.add(DRAG_OVER_CLASS);
    }
    if (event.type === 'dragleave') dropZone.classList.remove(DRAG_OVER_CLASS);
    if (event.type === 'drop') {
      event.preventDefault();
      dropZone.classList.remove(DRAG_OVER_CLASS);
      this.#importCsv(event.dataTransfer?.files?.[0]);
    }
  }

  #render() {
    const view = this.#view;
    if (!view || !this.isConnected) return;

    const settings = this.#settings;
    const spreadsheet = this.#spreadsheet;
    const { palette, allowCustomColors } = this.#config;
    const chartValue = toChartValue(settings, { spreadsheet, palette });
    const model = buildRenderModel(chartValue);

    renderDataPanel(view, {
      settings,
      spreadsheet,
      notices: [...this.#notices, ...spreadsheet.notices],
      dataSource: this.#dataSource,
      tableGrid: this.#dataSource === DATA_SOURCES.table ? this.#currentTableGrid() : null,
      csvImportMessage: this.#csvImportMessage,
    });
    view.parts.chartPanel.hidden = !hasData(spreadsheet);
    view.parts.previewPanel.hidden = !hasData(spreadsheet);

    view.preview.show(model);
    renderChartPanel(view, {
      settings,
      spreadsheet,
      chartValue,
      chart: model.chart,
      chartType: detectChartType(settings.series, spreadsheet.columns),
      palette,
      allowCustomColors,
    });
    applyReadonly(view.root, this.#isReadonly);
  }
}

if (!customElements.get(ELEMENT_NAME)) customElements.define(ELEMENT_NAME, ChartBuilderEditor);
