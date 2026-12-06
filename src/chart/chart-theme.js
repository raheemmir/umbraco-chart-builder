export const DEFAULT_CHART_THEME = Object.freeze({
  textColor: '#171717',
  axisColor: '#525252',
  gridColor: 'rgba(0, 0, 0, 0.1)',
  fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  fontSize: 12,
  tooltipBackground: 'rgba(0, 0, 0, 0.8)',
  tooltipTitleColor: '#fff',
  tooltipBodyColor: '#fff',
});

const CHART_CSS_PROPERTIES = Object.freeze({
  textColor: '--chart-text-color',
  axisColor: '--chart-axis-color',
  gridColor: '--chart-grid-color',
  fontFamily: '--chart-font-family',
  fontSize: '--chart-font-size',
  tooltipBackground: '--chart-tooltip-background',
  tooltipTextColor: '--chart-tooltip-text-color',
});

function measureFontSize(element, cssValue) {
  const plainPixels = Number(cssValue);
  if (Number.isFinite(plainPixels)) return plainPixels > 0 ? plainPixels : null;

  const probe = element.ownerDocument.createElement('span');
  probe.hidden = true;
  probe.style.fontSize = cssValue;
  if (!probe.style.fontSize) return null;
  element.append(probe);
  const pixels = Number.parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return Number.isFinite(pixels) && pixels > 0 ? pixels : null;
}

export function readChartTheme(element) {
  const style = getComputedStyle(element);
  const read = (property, fallback) => style.getPropertyValue(property).trim() || fallback;
  const fontSize = read(CHART_CSS_PROPERTIES.fontSize, '');
  const tooltipTextColor = read(CHART_CSS_PROPERTIES.tooltipTextColor, '');
  return {
    textColor: read(CHART_CSS_PROPERTIES.textColor, DEFAULT_CHART_THEME.textColor),
    axisColor: read(CHART_CSS_PROPERTIES.axisColor, DEFAULT_CHART_THEME.axisColor),
    gridColor: read(CHART_CSS_PROPERTIES.gridColor, DEFAULT_CHART_THEME.gridColor),
    fontFamily: read(CHART_CSS_PROPERTIES.fontFamily, style.fontFamily || DEFAULT_CHART_THEME.fontFamily),
    fontSize: (fontSize && measureFontSize(element, fontSize)) || DEFAULT_CHART_THEME.fontSize,
    tooltipBackground: read(CHART_CSS_PROPERTIES.tooltipBackground, DEFAULT_CHART_THEME.tooltipBackground),
    tooltipTitleColor: tooltipTextColor || DEFAULT_CHART_THEME.tooltipTitleColor,
    tooltipBodyColor: tooltipTextColor || DEFAULT_CHART_THEME.tooltipBodyColor,
  };
}

export const isSameChartTheme = (first, second) =>
  Object.keys(DEFAULT_CHART_THEME).every((key) => first?.[key] === second?.[key]);
