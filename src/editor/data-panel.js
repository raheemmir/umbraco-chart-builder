import { isChartable } from '../parsing/classify-columns.js';
import { hasData } from '../parsing/parse-spreadsheet.js';
import { unifyLineEndings } from '../parsing/text.js';
import { renderTableEditor } from './table-editor.js';

export const DATA_SOURCES = Object.freeze({ paste: 'paste', csv: 'csv', table: 'table' });

export const sameTextIgnoringLineEndings = (a, b) => unifyLineEndings(a) === unifyLineEndings(b);

const LABEL_COLUMN_INDEX = 0;

const numericValueColumns = (spreadsheet) => new Set(spreadsheet.columns
  .filter((column) => column.index !== LABEL_COLUMN_INDEX && isChartable(column))
  .map((column) => column.index));

const countLabel = (count, noun) => `${count.toLocaleString('en')} ${noun}${count === 1 ? '' : 's'}`;

function renderNotices(list, notices) {
  list.replaceChildren(...notices.map(({ level, text }) => {
    const item = document.createElement('li');
    item.className = `cb-message cb-message--${level}`;
    item.textContent = text;
    return item;
  }));
  list.hidden = notices.length === 0;
}

function renderDataSourceTabs(parts, chosenSource) {
  for (const tab of parts.dataSourceTabs.querySelectorAll('[role="tab"]')) {
    const isChosen = tab.dataset.dataSource === chosenSource;
    tab.setAttribute('aria-selected', String(isChosen));
    tab.tabIndex = isChosen ? 0 : -1;
  }
  for (const source of Object.values(DATA_SOURCES)) parts[`${source}Panel`].hidden = source !== chosenSource;
}

function renderCsvImportMessage(status, message) {
  status.textContent = message;
  status.hidden = !message;
}

export function renderDataPanel(view, { settings, spreadsheet, notices, dataSource, tableGrid, csvImportMessage }) {
  const { controls, parts } = view;
  renderDataSourceTabs(parts, dataSource);

  if (!sameTextIgnoringLineEndings(controls.pastedText.value, settings.pastedText)) controls.pastedText.value = settings.pastedText;
  renderCsvImportMessage(parts.csvStatus, csvImportMessage);
  if (dataSource === DATA_SOURCES.table) renderTableEditor(parts.tablePanel, tableGrid, numericValueColumns(spreadsheet));

  const isFilled = hasData(spreadsheet);
  parts.rowAndColumnCount.textContent = isFilled
    ? `${countLabel(spreadsheet.rows.length, 'row')} · ${countLabel(spreadsheet.headers.length, 'column')}`
    : '';
  parts.rowAndColumnCount.hidden = !isFilled;
  renderNotices(parts.notices, notices);
}
