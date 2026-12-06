export const CHART_STYLE = Object.freeze({
  bars: Object.freeze({
    cornerRadius: 4,
    maxThickness: 64,
    categoryWidth: 0.72,
    barWidth: 0.88,
  }),
  lines: Object.freeze({
    width: 2.5,
    pointRadius: 3.5,
    pointHoverRadius: 5,
    pointBorderColor: '#fff',
    pointBorderWidth: 1.5,
    hidePointsAboveCategoryCount: 24,
  }),
  axes: Object.freeze({
    maxTickCount: 6,
    tickPadding: 8,
    compactTicksFrom: 10_000,
    lineOnlyAxisPadding: '10%',
    categoryTickPadding: 3,
  }),
  valueLabels: Object.freeze({
    offset: 6,
    spaceAboveText: 4,
    fontWeight: '600',
    hideAboveCategoryCount: 24,
    insidePadding: 4,
    insideText: Object.freeze({ light: '#ffffff', dark: '#000000' }),
  }),
  layout: Object.freeze({
    topPadding: 4,
  }),
  legend: Object.freeze({
    markerSize: 8,
    itemSpacing: 16,
  }),
  tooltip: Object.freeze({
    padding: 10,
    cornerRadius: 8,
  }),
});
