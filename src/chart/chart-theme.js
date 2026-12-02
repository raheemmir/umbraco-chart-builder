export const DEFAULT_CHART_THEME = Object.freeze({
  textColor: '#1e293b',
  axisColor: '#64748b',
  gridColor: '#e8ecf2',
  fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
});

const CHART_CSS_PROPERTIES = Object.freeze({
  textColor: '--chart-text-color',
  axisColor: '--chart-axis-color',
  gridColor: '--chart-grid-color',
  fontFamily: '--chart-font-family',
});

export function readChartTheme(element) {
  const style = getComputedStyle(element);
  const read = (property, fallback) => style.getPropertyValue(property).trim() || fallback;
  return {
    textColor: read(CHART_CSS_PROPERTIES.textColor, DEFAULT_CHART_THEME.textColor),
    axisColor: read(CHART_CSS_PROPERTIES.axisColor, DEFAULT_CHART_THEME.axisColor),
    gridColor: read(CHART_CSS_PROPERTIES.gridColor, DEFAULT_CHART_THEME.gridColor),
    fontFamily: read(CHART_CSS_PROPERTIES.fontFamily, style.fontFamily || DEFAULT_CHART_THEME.fontFamily),
  };
}
