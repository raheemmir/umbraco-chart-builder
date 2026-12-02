import { formatValue } from '../chart/format-value.js';

export const FIGURE_CLASSES = Object.freeze({
  figure: 'chart-builder',
  header: 'chart-builder__header',
  title: 'chart-builder__title',
  description: 'chart-builder__description',
  chart: 'chart-builder__chart',
  noChart: 'chart-builder__empty',
  data: 'chart-builder__data',
  source: 'chart-builder__source',
  sourceLabel: 'chart-builder__source-label',
  visuallyHidden: 'chart-builder__visually-hidden',
});

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function showText(element, text) {
  element.textContent = text;
  element.hidden = !text;
}

export function createDataTable(chart) {
  const table = createElement('table');
  const headerRow = table.createTHead().insertRow();
  for (const heading of [chart.labelColumn, ...chart.series.map((s) => s.name)]) {
    const cell = createElement('th', '', heading);
    cell.scope = 'col';
    headerRow.append(cell);
  }
  const body = table.createTBody();
  chart.categories.forEach((category, rowIndex) => {
    const row = body.insertRow();
    row.append(createElement('th', '', category), ...chart.series.map((s) => createElement('td', '', formatValue(s.values[rowIndex], s.unit))));
    row.firstChild.scope = 'row';
  });
  return table;
}

export function createChartFigure(figureElement) {
  const parts = {
    header: createElement('figcaption', FIGURE_CLASSES.header),
    title: createElement('div', FIGURE_CLASSES.title),
    description: createElement('p', FIGURE_CLASSES.description),
    chart: createElement('div', FIGURE_CLASSES.chart),
    canvas: createElement('canvas'),
    noChart: createElement('p', FIGURE_CLASSES.noChart),
    data: createElement('div', `${FIGURE_CLASSES.data} ${FIGURE_CLASSES.visuallyHidden}`),
    source: createElement('p', FIGURE_CLASSES.source),
  };
  parts.canvas.setAttribute('role', 'img');
  parts.header.append(parts.title, parts.description);
  parts.chart.append(parts.canvas);
  figureElement.classList.add(FIGURE_CLASSES.figure);
  figureElement.replaceChildren(parts.header, parts.chart, parts.noChart, parts.data, parts.source);

  function showSource(source) {
    parts.source.replaceChildren();
    if (source) parts.source.append(createElement('span', FIGURE_CLASSES.sourceLabel, 'Source: '), source);
    parts.source.hidden = !source;
  }

  function show(model, { explainMissingChart = false, includeDataTable = false } = {}) {
    showText(parts.title, model.title);
    showText(parts.description, model.description);
    parts.header.hidden = !model.title && !model.description;
    parts.canvas.setAttribute('aria-label', model.title || 'Chart');

    const hasChart = Boolean(model.chart);
    parts.chart.hidden = !hasChart;
    showText(parts.noChart, explainMissingChart && !hasChart ? model.noChartReason : '');
    parts.data.replaceChildren(...(includeDataTable && hasChart ? [createDataTable(model.chart)] : []));
    parts.data.hidden = !(includeDataTable && hasChart);
    showSource(model.source);
    return { hasChart };
  }

  return { element: figureElement, canvas: parts.canvas, show };
}
