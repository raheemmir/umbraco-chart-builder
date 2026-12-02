export const CHART_STYLE = Object.freeze({
  fontSize: 12,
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
  }),
  valueLabels: Object.freeze({
    offset: 6,
    headroom: 22,
    fontWeight: '600',
    hideAboveCategoryCount: 24,
  }),
  legend: Object.freeze({
    markerSize: 8,
    itemSpacing: 16,
    gapBelow: 12,
  }),
  tooltip: Object.freeze({
    background: 'rgba(15, 23, 42, 0.92)',
    titleColor: '#fff',
    bodyColor: '#e2e8f0',
    padding: 10,
    cornerRadius: 8,
  }),
});
