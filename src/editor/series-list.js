import { isChartable } from '../parsing/classify-columns.js';
import { markNotApplicable, setChecked } from './form-controls.js';

const DISPLAY_OPTIONS = Object.freeze([['bar', 'Bar'], ['line', 'Line'], ['off', 'Off']]);
const NOT_CHARTABLE_NOTES = Object.freeze({ unsupported: 'Unsupported number format', default: 'Not numeric' });
const SWATCH_COLOR_PROPERTY = '--cb-swatch';

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function segmentedOptions({ label, groupName, options, setting, columnName }) {
  const group = createElement('div', 'cb-segmented cb-segmented--small');
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', label);
  for (const [value, text] of options) {
    const option = createElement('label', 'cb-segment');
    const radio = Object.assign(document.createElement('input'), { type: 'radio', name: groupName, value });
    Object.assign(radio.dataset, { setting, column: columnName });
    option.append(radio, createElement('span', '', text));
    group.append(option);
  }
  return group;
}

function colorPicker(column) {
  const picker = createElement('details', 'cb-color');
  const summary = createElement('summary', 'cb-swatch');
  summary.setAttribute('aria-label', `Colour for ${column.name}`);
  const menu = createElement('div', 'cb-color__menu');
  menu.setAttribute('role', 'radiogroup');
  menu.setAttribute('aria-label', `Colour for ${column.name}`);
  picker.append(summary, menu);
  return picker;
}

function colorOption(color, { columnName, groupName }) {
  const option = createElement('label', 'cb-color__option');
  option.title = color;
  const radio = Object.assign(document.createElement('input'), { type: 'radio', name: groupName, value: color, className: 'cb-visually-hidden' });
  Object.assign(radio.dataset, { setting: 'seriesColor', column: columnName });
  const chip = createElement('span', 'cb-color__chip');
  chip.style.setProperty(SWATCH_COLOR_PROPERTY, color);
  option.append(radio, chip, createElement('span', 'cb-visually-hidden', color));
  return option;
}

function customColorOption(color, columnName) {
  const option = createElement('label', 'cb-color__custom', 'Custom');
  const input = Object.assign(document.createElement('input'), { type: 'color', value: color });
  Object.assign(input.dataset, { setting: 'seriesColor', column: columnName });
  option.prepend(input);
  return option;
}

function fillColorMenu(menu, { color, palette, allowCustomColors, columnName, groupName }) {
  const choices = palette.includes(color) || !color ? palette : [...palette, color];
  const signature = JSON.stringify([choices, allowCustomColors]);
  if (menu.dataset.signature !== signature) {
    menu.dataset.signature = signature;
    menu.replaceChildren(
      ...choices.map((choice) => colorOption(choice, { columnName, groupName })),
      ...(allowCustomColors ? [customColorOption(color || palette[0], columnName)] : []),
    );
  }
  for (const radio of menu.querySelectorAll('input[type="radio"]')) setChecked(radio, radio.value === color);
  const custom = menu.querySelector('input[type="color"]');
  if (custom && color && custom.value !== color) custom.value = color;
}

function valuesToggle(columnName) {
  const toggle = createElement('label', 'cb-values-toggle');
  toggle.title = `Show values on the chart for ${columnName}`;
  const checkbox = Object.assign(document.createElement('input'), { type: 'checkbox', className: 'cb-visually-hidden' });
  checkbox.setAttribute('aria-label', `Show values for ${columnName}`);
  Object.assign(checkbox.dataset, { setting: 'seriesShowValues', column: columnName });
  toggle.append(checkbox, createElement('span', '', 'Values'));
  return toggle;
}

function seriesRow(column, rowIndex, instanceId) {
  const row = createElement('div', 'cb-series__row');
  row.dataset.column = column.name;

  const name = createElement('span', 'cb-series__name', column.name);
  if (!isChartable(column)) name.append(createElement('span', 'cb-series__note', NOT_CHARTABLE_NOTES[column.kind] ?? NOT_CHARTABLE_NOTES.default));

  row.append(
    isChartable(column) ? colorPicker(column) : createElement('span', 'cb-swatch cb-swatch--none'),
    name,
    segmentedOptions({
      label: `Display for ${column.name}`,
      groupName: `${instanceId}-display-${rowIndex}`,
      options: DISPLAY_OPTIONS,
      setting: 'seriesDisplay',
      columnName: column.name,
    }),
    valuesToggle(column.name),
  );
  return row;
}

const rowsSignature = (columns) => JSON.stringify(columns.map((column) => [column.name, column.kind]));

export function renderSeriesList(view, { settings, columns, colorByColumn, palette, allowCustomColors }) {
  const list = view.parts.seriesList;
  const seriesColumns = settings.series.map((s) => columns.find((column) => column.name === s.column)).filter(Boolean);

  const signature = rowsSignature(seriesColumns);
  if (list.dataset.signature !== signature) {
    list.dataset.signature = signature;
    list.replaceChildren(...seriesColumns.map((column, rowIndex) => seriesRow(column, rowIndex, view.instanceId)));
  }

  [...list.children].forEach((row, rowIndex) => {
    const series = settings.series.find((s) => s.column === row.dataset.column);
    const column = columns.find((c) => c.name === row.dataset.column);
    const color = colorByColumn.get(series.column) ?? '';

    row.classList.toggle('cb-series__row--off', series.display === 'off' || !isChartable(column));
    const swatch = row.querySelector('summary.cb-swatch');
    swatch?.style.setProperty(SWATCH_COLOR_PROPERTY, color || 'transparent');
    const menu = row.querySelector('.cb-color__menu');
    if (menu) {
      fillColorMenu(menu, { color, palette, allowCustomColors, columnName: series.column, groupName: `${view.instanceId}-color-${rowIndex}` });
    }
    for (const radio of row.querySelectorAll('[data-setting="seriesDisplay"]')) {
      setChecked(radio, radio.value === series.display);
      markNotApplicable(radio, !isChartable(column));
    }
    const valuesCheckbox = row.querySelector('[data-setting="seriesShowValues"]');
    setChecked(valuesCheckbox, series.showValues === true);
    markNotApplicable(valuesCheckbox, !isChartable(column) || series.display === 'off');
  });
}
