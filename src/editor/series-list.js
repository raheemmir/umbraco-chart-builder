import { isChartable } from '../parsing/classify-columns.js';
import { LABEL_POSITIONS, LABEL_POSITIONS_FOR_TYPE, resolveLabelPosition } from '../settings/chart-value.js';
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

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const LABELS_OFF = 'off';
const LABELS_GROUP_TITLE = 'Labels';

const LABEL_CHOICES = Object.freeze({
  [LABELS_OFF]: Object.freeze({ word: 'Off', hint: 'No labels' }),
  [LABEL_POSITIONS.outside]: Object.freeze({ word: 'Outside', hint: 'Above the bar' }),
  [LABEL_POSITIONS.inside]: Object.freeze({ word: 'Inside', hint: 'In the top of the bar' }),
  [LABEL_POSITIONS.centre]: Object.freeze({ word: 'Centre', hint: 'Middle of the bar' }),
  [LABEL_POSITIONS.above]: Object.freeze({ word: 'Above', hint: 'Above each point' }),
  [LABEL_POSITIONS.below]: Object.freeze({ word: 'Below', hint: 'Below each point' }),
});

const LABEL_ICON_SHAPES = Object.freeze({
  [LABELS_OFF]: [['rect', { class: 'cb-icon-shape', x: 4.5, y: 6, width: 7, height: 9, rx: 1 }], ['path', { class: 'cb-icon-stroke', d: 'M3 3l10 10' }]],
  [LABEL_POSITIONS.outside]: [['rect', { class: 'cb-icon-shape', x: 4.5, y: 7, width: 7, height: 8, rx: 1 }], ['rect', { x: 4, y: 1.5, width: 8, height: 3.5, rx: 1 }]],
  [LABEL_POSITIONS.inside]: [['rect', { class: 'cb-icon-shape', x: 4.5, y: 1.5, width: 7, height: 13.5, rx: 1 }], ['rect', { x: 5.5, y: 3, width: 5, height: 3, rx: 0.75 }]],
  [LABEL_POSITIONS.centre]: [['rect', { class: 'cb-icon-shape', x: 4.5, y: 1.5, width: 7, height: 13.5, rx: 1 }], ['rect', { x: 5.5, y: 6.75, width: 5, height: 3, rx: 0.75 }]],
  [LABEL_POSITIONS.above]: [['path', { class: 'cb-icon-stroke cb-icon-shape', d: 'M1 12.5L8 10l7 2.5' }], ['circle', { cx: 8, cy: 10, r: 2 }], ['rect', { x: 4, y: 1.5, width: 8, height: 3.5, rx: 1 }]],
  [LABEL_POSITIONS.below]: [['path', { class: 'cb-icon-stroke cb-icon-shape', d: 'M1 6L8 3.5 15 6' }], ['circle', { cx: 8, cy: 3.5, r: 2 }], ['rect', { x: 4, y: 11, width: 8, height: 3.5, rx: 1 }]],
  chevron: [['path', { class: 'cb-icon-stroke', d: 'M4 6.5l4 4 4-4' }]],
  tick: [['path', { class: 'cb-icon-stroke', d: 'M3.5 8.5l3 3 6-6.5' }]],
});

function svgIcon(name, className) {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  for (const [tag, attributes] of LABEL_ICON_SHAPES[name]) {
    const shape = document.createElementNS(SVG_NAMESPACE, tag);
    for (const [attribute, value] of Object.entries(attributes)) shape.setAttribute(attribute, String(value));
    svg.append(shape);
  }
  return svg;
}

const labelPositionsForDisplay = (display) => LABEL_POSITIONS_FOR_TYPE[display] ?? LABEL_POSITIONS_FOR_TYPE.bar;
const labelsChoice = (series) => (series.showValues === true ? resolveLabelPosition(series.display, series.labelPosition) ?? LABELS_OFF : LABELS_OFF);

function labelsMenu(columnName) {
  const menu = createElement('details', 'cb-labels');
  const summary = createElement('summary', 'cb-labels__pill');
  summary.append(createElement('span', 'cb-labels__current'), svgIcon('chevron', 'cb-labels__chevron'));
  const options = createElement('div', 'cb-labels__menu');
  options.setAttribute('role', 'radiogroup');
  options.setAttribute('aria-label', `Labels for ${columnName}`);
  const title = createElement('div', 'cb-labels__title', LABELS_GROUP_TITLE);
  title.setAttribute('aria-hidden', 'true');
  options.append(title);
  menu.append(summary, options);
  return menu;
}

function labelsOption(choice, { columnName, groupName }) {
  const { word, hint } = LABEL_CHOICES[choice];
  const option = createElement('label', 'cb-labels__option');
  const radio = Object.assign(document.createElement('input'), { type: 'radio', name: groupName, value: choice, className: 'cb-visually-hidden' });
  Object.assign(radio.dataset, { setting: 'seriesLabels', column: columnName });
  const text = createElement('span', 'cb-labels__word', word);
  text.append(createElement('small', 'cb-labels__hint', hint));
  option.append(radio, svgIcon(choice, 'cb-icon cb-labels__icon'), text, svgIcon('tick', 'cb-labels__tick'));
  return option;
}

function fillLabelsMenu(menu, { series, columnName, groupName, notApplicable }) {
  const choices = [LABELS_OFF, ...labelPositionsForDisplay(series.display)];
  const options = menu.querySelector('.cb-labels__menu');
  const signature = choices.join(' ');
  if (options.dataset.signature !== signature) {
    options.dataset.signature = signature;
    options.replaceChildren(options.firstElementChild, ...choices.map((choice) => labelsOption(choice, { columnName, groupName })));
  }

  const current = labelsChoice(series);
  for (const radio of options.querySelectorAll('input')) {
    setChecked(radio, radio.value === current);
    markNotApplicable(radio, notApplicable);
  }

  const isOn = current !== LABELS_OFF;
  const summary = menu.querySelector('summary');
  summary.classList.toggle('cb-labels__pill--on', isOn);
  summary.setAttribute('aria-label', `Labels for ${columnName}: ${LABEL_CHOICES[current].word}`);
  summary.querySelector('.cb-labels__current').replaceChildren(
    ...(isOn ? [svgIcon(current, 'cb-icon cb-labels__icon')] : []),
    document.createTextNode(isOn ? LABEL_CHOICES[current].word : LABELS_GROUP_TITLE),
  );
  menu.classList.toggle('cb-labels--not-applicable', notApplicable);
  menu.inert = notApplicable;
  if (notApplicable) menu.removeAttribute('open');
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
    labelsMenu(column.name),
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
    fillLabelsMenu(row.querySelector('.cb-labels'), {
      series,
      columnName: series.column,
      groupName: `${view.instanceId}-labels-${rowIndex}`,
      notApplicable: !isChartable(column) || series.display === 'off',
    });
  });
}
