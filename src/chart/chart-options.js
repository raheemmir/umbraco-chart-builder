import { CHART_STYLE } from './chart-style.js';
import { DEFAULT_CHART_THEME } from './chart-theme.js';
import { axisTickFormatter, formatValue } from './format-value.js';

const AXIS_ID = Object.freeze({ left: 'y', right: 'y1' });
const DRAWING_ORDER = Object.freeze({ linesInFront: 0, barsBehind: 1 });

const keepColumnOrder = (a, b) => a.datasetIndex - b.datasetIndex;

const addSpaceBelowLegend = {
  id: 'chartBuilderLegendSpacing',
  beforeInit(chart) {
    const fitLegend = chart.legend?.fit;
    if (!fitLegend) return;
    chart.legend.fit = function fitLegendWithSpaceBelow() {
      fitLegend.call(this);
      this.height += CHART_STYLE.legend.gapBelow;
    };
  },
};

export const VALUE_LABELS_PLUGIN_ID = 'chartBuilderValueLabels';

const drawValueLabels = {
  id: VALUE_LABELS_PLUGIN_ID,
  afterDatasetsDraw(chartInstance, _args, options) {
    if (chartInstance.data.labels.length > options.hideAboveCategoryCount) return;
    const { ctx } = chartInstance;
    ctx.save();
    ctx.font = `${options.fontWeight} ${options.fontSize}px ${options.fontFamily}`;
    ctx.fillStyle = options.color;
    ctx.textAlign = 'center';
    chartInstance.data.datasets.forEach((dataset, datasetIndex) => {
      if (!dataset.showValues || !chartInstance.isDatasetVisible(datasetIndex)) return;
      chartInstance.getDatasetMeta(datasetIndex).data.forEach((element, index) => {
        const value = dataset.data[index];
        if (value === null || value === undefined) return;
        const isBelow = dataset.type === 'bar' && value < 0;
        ctx.textBaseline = isBelow ? 'top' : 'bottom';
        const y = element.y + (isBelow ? options.offset : -options.offset);
        ctx.fillText(formatValue(value, dataset.unit, { decimals: dataset.decimals }), element.x, y);
      });
    });
    ctx.restore();
  },
};

const valueLabelOptions = (theme) => ({
  color: theme.textColor,
  fontFamily: theme.fontFamily,
  fontSize: CHART_STYLE.fontSize,
  fontWeight: CHART_STYLE.valueLabels.fontWeight,
  offset: CHART_STYLE.valueLabels.offset,
  hideAboveCategoryCount: CHART_STYLE.valueLabels.hideAboveCategoryCount,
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
    yAxisID: AXIS_ID[series.axis],
    ...style,
  };
}

const axisTitle = (text, theme) => ({
  display: Boolean(text),
  text,
  color: theme.axisColor,
  font: { size: CHART_STYLE.fontSize, weight: '500' },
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
      font: { size: CHART_STYLE.fontSize },
      callback: axisTickFormatter(unit),
    },
    title: axisTitle(title, theme),
  };
}

function categoryAxis(chart, theme) {
  return {
    stacked: chart.stackBars,
    grid: { display: false },
    border: { color: theme.gridColor },
    ticks: { color: theme.axisColor, maxRotation: 0, autoSkipPadding: 16, font: { size: CHART_STYLE.fontSize } },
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
    position: 'top',
    align: 'start',
    labels: {
      color: theme.textColor,
      usePointStyle: true,
      pointStyle: 'circle',
      boxWidth: style.markerSize,
      boxHeight: style.markerSize,
      padding: style.itemSpacing,
      font: { size: CHART_STYLE.fontSize },
      sort: keepColumnOrder,
    },
  };
}

function tooltip() {
  const { tooltip: style } = CHART_STYLE;
  return {
    backgroundColor: style.background,
    titleColor: style.titleColor,
    bodyColor: style.bodyColor,
    titleFont: { size: CHART_STYLE.fontSize, weight: '600' },
    bodyFont: { size: CHART_STYLE.fontSize },
    padding: style.padding,
    cornerRadius: style.cornerRadius,
    boxPadding: 4,
    usePointStyle: true,
    callbacks: {
      label: (item) => ` ${item.dataset.label}: ${formatValue(item.parsed.y, item.dataset.unit, { decimals: item.dataset.decimals })}`,
    },
  };
}

export function buildChartOptions(chart, theme = DEFAULT_CHART_THEME) {
  return {
    type: 'bar',
    data: { labels: chart.categories, datasets: chart.series.map((series) => datasetFor(series, chart)) },
    plugins: [addSpaceBelowLegend, drawValueLabels],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      color: theme.textColor,
      font: { family: theme.fontFamily },
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: chart.series.some((series) => series.showValues) ? CHART_STYLE.valueLabels.headroom : 4 } },
      plugins: {
        title: { display: false },
        legend: legend(chart, theme),
        tooltip: tooltip(),
        [VALUE_LABELS_PLUGIN_ID]: valueLabelOptions(theme),
      },
      scales: scales(chart, theme),
    },
  };
}
