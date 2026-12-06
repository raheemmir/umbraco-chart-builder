import { LABEL_POSITIONS, resolveLabelPosition } from '../settings/chart-value.js';
import { CHART_STYLE } from './chart-style.js';
import { DEFAULT_CHART_THEME } from './chart-theme.js';
import { contrastTextColor } from './contrast-text.js';
import { axisTickFormatter, formatValue } from './format-value.js';

const AXIS_ID = Object.freeze({ left: 'y', right: 'y1' });
const DRAWING_ORDER = Object.freeze({ linesInFront: 0, barsBehind: 1 });

const keepColumnOrder = (a, b) => a.datasetIndex - b.datasetIndex;

export const VALUE_LABELS_PLUGIN_ID = 'chartBuilderValueLabels';

const valueLabelSpace = (theme) => theme.fontSize + CHART_STYLE.valueLabels.offset + CHART_STYLE.valueLabels.spaceAboveText;

const outsideLabel = (y, offset, pointsDown) => ({ y: y + (pointsDown ? offset : -offset), baseline: pointsDown ? 'top' : 'bottom', inside: false });

export function placeValueLabel({ type, position, value, element, offset, insidePadding, label }) {
  if (type !== 'bar') return outsideLabel(element.y, offset, position === LABEL_POSITIONS.below);
  const isNegative = value < 0;
  const fitsInside = Math.abs(element.base - element.y) >= label.height + 2 * insidePadding && element.width >= label.width + insidePadding;
  if (!fitsInside) return outsideLabel(element.y, offset, isNegative);
  if (position === LABEL_POSITIONS.centre) return { y: (element.y + element.base) / 2, baseline: 'middle', inside: true };
  if (position === LABEL_POSITIONS.inside) {
    return { y: element.y + (isNegative ? -insidePadding : insidePadding), baseline: isNegative ? 'bottom' : 'top', inside: true };
  }
  return outsideLabel(element.y, offset, isNegative);
}

const drawValueLabels = {
  id: VALUE_LABELS_PLUGIN_ID,
  afterDatasetsDraw(chartInstance, _args, options) {
    if (chartInstance.data.labels.length > options.hideAboveCategoryCount) return;
    const { ctx } = chartInstance;
    ctx.save();
    ctx.font = `${options.fontWeight} ${options.fontSize}px ${options.fontFamily}`;
    ctx.textAlign = 'center';
    chartInstance.data.datasets.forEach((dataset, datasetIndex) => {
      if (!dataset.showValues || !chartInstance.isDatasetVisible(datasetIndex)) return;
      const insideColor = contrastTextColor(dataset.backgroundColor, options.insideText);
      chartInstance.getDatasetMeta(datasetIndex).data.forEach((element, index) => {
        const value = dataset.data[index];
        if (value === null || value === undefined) return;
        const text = formatValue(value, dataset.unit, { decimals: dataset.decimals });
        const placed = placeValueLabel({
          type: dataset.type,
          position: dataset.labelPosition,
          value,
          element: element.getProps(['y', 'base', 'width'], true),
          offset: options.offset,
          insidePadding: options.insidePadding,
          label: { width: ctx.measureText(text).width, height: options.fontSize },
        });
        ctx.textBaseline = placed.baseline;
        ctx.fillStyle = placed.inside ? insideColor : options.color;
        ctx.fillText(text, element.x, placed.y);
      });
    });
    ctx.restore();
  },
};

const valueLabelOptions = (theme) => ({
  color: theme.textColor,
  fontFamily: theme.fontFamily,
  fontSize: theme.fontSize,
  fontWeight: CHART_STYLE.valueLabels.fontWeight,
  offset: CHART_STYLE.valueLabels.offset,
  hideAboveCategoryCount: CHART_STYLE.valueLabels.hideAboveCategoryCount,
  insidePadding: CHART_STYLE.valueLabels.insidePadding,
  insideText: { ...CHART_STYLE.valueLabels.insideText },
});

export function axisStartsAtZero(chart, side) {
  const seriesOnAxis = chart.series.filter((series) => series.axis === side);
  if (seriesOnAxis.some((series) => series.display === 'bar')) return true;

  const values = seriesOnAxis.flatMap((series) => series.values).filter((value) => value !== null);
  if (values.length === 0) return true;
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const positiveAndNearZero = lowest >= 0 && lowest <= highest / 2;
  const negativeAndNearZero = highest <= 0 && highest >= lowest / 2;
  return positiveAndNearZero || negativeAndNearZero;
}

function barDataset(series, color, chart) {
  const { bars } = CHART_STYLE;
  return {
    type: 'bar',
    backgroundColor: color,
    hoverBackgroundColor: color,
    borderRadius: chart.stackBars ? 0 : bars.cornerRadius,
    borderSkipped: 'start',
    maxBarThickness: bars.maxThickness,
    categoryPercentage: bars.categoryWidth,
    barPercentage: bars.barWidth,
    order: DRAWING_ORDER.barsBehind,
    stack: chart.stackBars ? `stacked-bars-${series.axis}` : series.name,
  };
}

function lineDataset(series, color, chart) {
  const { lines } = CHART_STYLE;
  const showPoints = chart.categories.length <= lines.hidePointsAboveCategoryCount;
  return {
    type: 'line',
    borderColor: color,
    backgroundColor: color,
    borderWidth: lines.width,
    tension: 0,
    pointRadius: showPoints ? lines.pointRadius : 0,
    pointHoverRadius: lines.pointHoverRadius,
    pointBackgroundColor: color,
    pointBorderColor: lines.pointBorderColor,
    pointBorderWidth: lines.pointBorderWidth,
    spanGaps: false,
    order: DRAWING_ORDER.linesInFront,
    stack: `line-${series.name}`,
  };
}

function datasetFor(series, chart) {
  const { color } = series;
  const style = series.display === 'line' ? lineDataset(series, color, chart) : barDataset(series, color, chart);
  return {
    label: series.name,
    data: series.values,
    unit: series.unit,
    decimals: series.decimals ?? null,
    showValues: series.showValues === true,
    labelPosition: resolveLabelPosition(series.display, series.labelPosition),
    yAxisID: AXIS_ID[series.axis],
    ...style,
  };
}

const axisTitle = (text, theme) => ({
  display: Boolean(text),
  text,
  color: theme.axisColor,
  font: { size: theme.fontSize, weight: '500' },
  padding: { bottom: 6 },
});

function valueAxis(chart, side, theme) {
  const { title, unit } = chart.axes[side];
  const startsAtZero = axisStartsAtZero(chart, side);
  return {
    display: chart.axes[side].visible !== false,
    position: side,
    stacked: chart.stackBars,
    beginAtZero: startsAtZero,
    grace: startsAtZero ? 0 : CHART_STYLE.axes.lineOnlyAxisPadding,
    border: { display: false },
    grid: { color: theme.gridColor, drawTicks: false, drawOnChartArea: side === 'left' },
    ticks: {
      color: theme.axisColor,
      padding: CHART_STYLE.axes.tickPadding,
      maxTicksLimit: CHART_STYLE.axes.maxTickCount,
      font: { size: theme.fontSize },
      callback: axisTickFormatter(unit),
    },
    title: axisTitle(title, theme),
  };
}

const drawsLabelsBelowTheData = (series) => {
  if (!series.showValues) return false;
  const position = resolveLabelPosition(series.display, series.labelPosition);
  if (position === LABEL_POSITIONS.below) return true;
  return series.display === 'bar' && series.values.some((value) => value !== null && value < 0);
};

function categoryAxis(chart, theme) {
  const labelsBelow = chart.series.some(drawsLabelsBelowTheData);
  return {
    stacked: chart.stackBars,
    grid: { display: false },
    border: { color: theme.gridColor },
    ticks: {
      color: theme.axisColor,
      maxRotation: 0,
      autoSkipPadding: 16,
      font: { size: theme.fontSize },
      padding: labelsBelow ? valueLabelSpace(theme) : CHART_STYLE.axes.categoryTickPadding,
    },
  };
}

function scales(chart, theme) {
  const result = { x: categoryAxis(chart, theme), [AXIS_ID.left]: valueAxis(chart, 'left', theme) };
  if (chart.axes.right) result[AXIS_ID.right] = valueAxis(chart, 'right', theme);
  return result;
}

function legend(chart, theme) {
  const { legend: style } = CHART_STYLE;
  return {
    display: chart.series.length > 1,
    position: 'bottom',
    align: 'center',
    labels: {
      color: theme.textColor,
      usePointStyle: true,
      pointStyle: 'circle',
      boxWidth: style.markerSize,
      boxHeight: style.markerSize,
      padding: style.itemSpacing,
      font: { size: theme.fontSize },
      sort: keepColumnOrder,
    },
  };
}

function tooltip(theme) {
  const { tooltip: style } = CHART_STYLE;
  return {
    backgroundColor: theme.tooltipBackground,
    titleColor: theme.tooltipTitleColor,
    bodyColor: theme.tooltipBodyColor,
    titleFont: { size: theme.fontSize, weight: '600' },
    bodyFont: { size: theme.fontSize },
    padding: style.padding,
    cornerRadius: style.cornerRadius,
    boxPadding: 4,
    usePointStyle: true,
    filter: (item) => item.parsed.y !== null && item.parsed.y !== undefined,
    callbacks: {
      label: (item) => ` ${item.dataset.label}: ${formatValue(item.parsed.y, item.dataset.unit, { decimals: item.dataset.decimals })}`,
    },
  };
}

const LABEL_POSITIONS_ABOVE_THE_DATA = Object.freeze([LABEL_POSITIONS.outside, LABEL_POSITIONS.above]);

const showsLabelsAboveTheData = (series) =>
  series.showValues && LABEL_POSITIONS_ABOVE_THE_DATA.includes(resolveLabelPosition(series.display, series.labelPosition));

function topPadding(chart, theme) {
  return chart.series.some(showsLabelsAboveTheData) ? valueLabelSpace(theme) : CHART_STYLE.layout.topPadding;
}

export function buildChartOptions(chart, theme = DEFAULT_CHART_THEME) {
  return {
    type: 'bar',
    data: { labels: chart.categories, datasets: chart.series.map((series) => datasetFor(series, chart)) },
    plugins: [drawValueLabels],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      color: theme.textColor,
      font: { family: theme.fontFamily },
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: topPadding(chart, theme) } },
      plugins: {
        title: { display: false },
        legend: legend(chart, theme),
        tooltip: tooltip(theme),
        [VALUE_LABELS_PLUGIN_ID]: valueLabelOptions(theme),
      },
      scales: scales(chart, theme),
    },
  };
}
