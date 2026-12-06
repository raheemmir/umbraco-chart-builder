import { readChartValue, resolveLabelPosition } from '../settings/chart-value.js';

const NO_CHART_REASONS = Object.freeze({
  noRows: 'Add a header row and at least one data row to see a chart.',
  noNumbers: 'No numeric columns were found, so there is nothing to chart.',
  allOff: 'All series are off. Show at least one series as bars or a line.',
});

const MINIMUM_BARS_TO_STACK = 2;

export const chooseAxis = (unit, firstShownUnit) => (unit === firstShownUnit ? 'left' : 'right');

function sharedUnit(series) {
  const units = new Set(series.map((s) => s.unit));
  return units.size === 1 ? [...units][0] : '';
}

export function describeChart(chart) {
  const shown = chart.series.filter((s) => s.type !== 'off');
  if (chart.labels.length === 0 || shown.length === 0) return null;

  const firstShownUnit = shown[0].unit;
  const withAxes = shown.map((s) => ({ ...s, axis: chooseAxis(s.unit, firstShownUnit) }));
  const seriesOnAxis = (side) => withAxes.filter((s) => s.axis === side);
  const rightSeries = seriesOnAxis('right');
  const canStackBars = shown.filter((s) => s.type === 'bar').length >= MINIMUM_BARS_TO_STACK;

  return {
    labelColumn: chart.labelColumn,
    categories: chart.labels,
    canStackBars,
    stackBars: canStackBars && chart.stacked,
    axes: {
      left: { title: chart.axes.left.title, unit: sharedUnit(seriesOnAxis('left')), visible: chart.axes.left.visible },
      right: rightSeries.length > 0 ? { title: chart.axes.right.title, unit: sharedUnit(rightSeries), visible: chart.axes.right.visible } : null,
    },
    series: withAxes.map(({ name, type, axis, unit, decimals, showValues, labelPosition, values, color }) => ({
      name, display: type, axis, unit, decimals, showValues, labelPosition: resolveLabelPosition(type, labelPosition), values, color,
    })),
  };
}

function explainMissingChart(chart) {
  if (chart.labels.length === 0) return NO_CHART_REASONS.noRows;
  return chart.series.length === 0 ? NO_CHART_REASONS.noNumbers : NO_CHART_REASONS.allOff;
}

export function buildRenderModel(chart, notices = []) {
  const described = describeChart(chart);
  return {
    title: chart.title,
    description: chart.description,
    source: chart.source,
    chart: described,
    noChartReason: described ? '' : explainMissingChart(chart),
    warnings: notices.map((notice) => notice.text),
  };
}

export function toRenderModel(savedValue, options) {
  const { chart, notices } = readChartValue(savedValue, options);
  return buildRenderModel(chart, notices);
}
