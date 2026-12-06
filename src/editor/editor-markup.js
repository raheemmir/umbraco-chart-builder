import { CHART_TYPES } from '../settings/chart-type.js';

const icon = (shapes) => `<svg class="cb-icon" viewBox="0 0 16 16" aria-hidden="true">${shapes}</svg>`;

const CHART_TYPE_ICONS = {
  [CHART_TYPES.bars]: icon('<rect x="2" y="7" width="3" height="7" rx="1"/><rect x="6.5" y="3" width="3" height="11" rx="1"/><rect x="11" y="5" width="3" height="9" rx="1"/>'),
  [CHART_TYPES.lines]: icon('<polyline points="2,12 6,7 10,9 14,3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  [CHART_TYPES.barsAndLine]: icon('<rect x="2" y="8" width="3" height="6" rx="1" opacity=".55"/><rect x="6.5" y="6" width="3" height="8" rx="1" opacity=".55"/><rect x="11" y="9" width="3" height="5" rx="1" opacity=".55"/><polyline points="2,6 7,3 13,5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
};

const chartTypeOption = (chartType, label) => `
  <label class="cb-segment">
    <input type="radio" value="${chartType}" data-setting="chartType" data-radio-group="chart-type">${CHART_TYPE_ICONS[chartType]}<span>${label}</span>
  </label>`;

const labelledField = (id, label, control) => `
  <div class="cb-field">
    <label class="cb-label" data-label-for="${id}">${label}</label>
    ${control}
  </div>`;

const textInput = (id, setting) => `<input class="cb-input" type="text" data-id="${id}" data-setting="${setting}">`;

const switchControl = (setting, label) => `
  <label class="cb-switch">
    <input type="checkbox" role="switch" data-setting="${setting}"><span>${label}</span>
  </label>`;

const UPLOAD_ICON = icon('<path d="M8 11V3M5 6l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 11v2h10v-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>');

const panelTitle = (step, title) => `<h3 class="cb-panel__title"><span class="cb-panel__step" aria-hidden="true">${step}</span>${title}</h3>`;

const dataSourceTab = (dataSource, label) => `
  <button type="button" role="tab" class="cb-tab" data-action="choose-data-source" data-data-source="${dataSource}"
    data-id="tab-${dataSource}" data-controls="panel-${dataSource}">${label}</button>`;

const dataSourcePanel = (dataSource, content) => `
  <div role="tabpanel" class="cb-tab-panel" data-part="${dataSource}Panel" data-id="panel-${dataSource}" data-labelled-by="tab-${dataSource}">${content}</div>`;

const PASTE_PANEL = `
  <label class="cb-visually-hidden" data-label-for="pasted-text">Spreadsheet data</label>
  <textarea class="cb-textarea" data-id="pasted-text" data-setting="pastedText" rows="7" spellcheck="false" wrap="off"
    placeholder="Copy cells in Excel and paste them here. The first row should contain the column headers."></textarea>`;

const CSV_PANEL = `
  <div class="cb-dropzone" data-action="drop-csv" data-part="csvDropZone">
    ${UPLOAD_ICON}
    <p class="cb-dropzone__title">Drop a CSV file here</p>
    <label class="cb-button">
      <input type="file" class="cb-visually-hidden" accept=".csv,text/csv,.txt,text/plain" data-action="import-csv">Choose CSV file
    </label>
    <p class="cb-hint">The first row should contain the column headers.</p>
  </div>
  <p class="cb-hint cb-hint--success" data-part="csvStatus" role="status"></p>`;

const DATA_PANEL = `
  <section class="cb-panel">
    <header class="cb-panel__header">
      ${panelTitle(1, 'Data')}
      <span class="cb-badge" data-part="rowAndColumnCount" role="status"></span>
    </header>
    <div class="cb-tabs" role="tablist" aria-label="Data source" data-part="dataSourceTabs">
      ${dataSourceTab('paste', 'Paste from Excel')}${dataSourceTab('csv', 'Import CSV')}${dataSourceTab('table', 'Edit as table')}
    </div>
    ${dataSourcePanel('paste', PASTE_PANEL)}
    ${dataSourcePanel('csv', CSV_PANEL)}
    ${dataSourcePanel('table', '')}
    <ul class="cb-messages" data-part="notices" aria-live="polite"></ul>
  </section>`;

const CHART_PANEL = `
  <section class="cb-panel" data-part="chartPanel">
    <header class="cb-panel__header">${panelTitle(2, 'Chart')}</header>
    <div class="cb-field">
      <span class="cb-label" aria-hidden="true">Chart type</span>
      <div class="cb-segmented" role="radiogroup" aria-label="Chart type" data-part="chartTypes">
        ${chartTypeOption(CHART_TYPES.bars, 'Bars')}${chartTypeOption(CHART_TYPES.lines, 'Lines')}${chartTypeOption(CHART_TYPES.barsAndLine, 'Bars + line')}
      </div>
    </div>
    <div class="cb-field">
      <span class="cb-label">Series</span>
      <div class="cb-series" data-part="seriesList"></div>
    </div>
    <div class="cb-row cb-row--start">
      <div data-part="stackBarsOption">${switchControl('stackBars', 'Stack bars')}</div>
      <div data-part="rightAxisOption">${switchControl('showRightAxis', 'Show right axis')}</div>
    </div>
    <details class="cb-disclosure">
      <summary>Title, description and labels</summary>
      <div class="cb-fields">
        ${labelledField('title', 'Title', textInput('title', 'title'))}
        ${labelledField('source', 'Source', textInput('source', 'source'))}
        <div class="cb-field cb-field--wide">
          <label class="cb-label" data-label-for="description">Description</label>
          <textarea class="cb-input cb-input--multiline" rows="2" data-id="description" data-setting="description"></textarea>
        </div>
        ${labelledField('axis-title', 'Axis title', textInput('axis-title', 'axisTitle'))}
        <div class="cb-field" data-part="rightAxisTitleField">
          <label class="cb-label" data-label-for="right-axis-title">Right axis title</label>
          ${textInput('right-axis-title', 'rightAxisTitle')}
        </div>
      </div>
    </details>
  </section>`;

const PREVIEW_PANEL = `
  <section class="cb-panel cb-panel--preview" data-part="previewPanel">
    <header class="cb-panel__header">${panelTitle(3, 'Preview')}</header>
    <figure data-part="figure"></figure>
  </section>`;

export const EDITOR_MARKUP = `<div class="cb-editor">${DATA_PANEL}${CHART_PANEL}${PREVIEW_PANEL}</div>`;
