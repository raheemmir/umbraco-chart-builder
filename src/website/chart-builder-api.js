import { buildChartOptions } from '../chart/chart-options.js';
import { createChartCanvas } from '../chart/chart-canvas.js';
import { DEFAULT_CHART_THEME, isSameChartTheme, readChartTheme } from '../chart/chart-theme.js';
import { readChartValue } from '../settings/chart-value.js';
import { createDataTable, FIGURE_CLASSES } from '../rendering/chart-figure.js';
import { toRenderModel } from '../rendering/render-model.js';

const CHART_SELECTOR = '[data-chart-builder]';
const BEFORE_RENDER_EVENT = 'chart-builder:before-render';
const VALUE_ATTRIBUTE = 'data-chart-value';
const RENDER_MODES = Object.freeze({ automatic: 'auto', manual: 'manual' });

const readValue = (savedValue) => readChartValue(savedValue).chart;

function dataTableContainer(figureElement) {
  const existing = figureElement.querySelector(`.${FIGURE_CLASSES.data}`);
  if (existing) return existing;
  const container = document.createElement('div');
  container.className = `${FIGURE_CLASSES.data} ${FIGURE_CLASSES.visuallyHidden}`;
  figureElement.querySelector(`.${FIGURE_CLASSES.chart}`)?.after(container);
  return container;
}

export function toChartJsConfig(savedValue, element) {
  const { chart } = toRenderModel(savedValue);
  if (!chart) return null;
  return buildChartOptions(chart, element ? readChartTheme(element) : DEFAULT_CHART_THEME);
}

export function createChartBuilder({ ChartClass }) {
  const canvasApi = createChartCanvas(ChartClass);
  const beforeRenderHooks = [];
  const drawnThemes = new WeakMap();
  const resizeObserver = new ResizeObserver((entries) => entries.forEach(({ target }) => redrawIfThemeChanged(target.closest(CHART_SELECTOR))));

  function redrawIfThemeChanged(figureElement) {
    if (!figureElement || !drawnThemes.has(figureElement)) return;
    if (isSameChartTheme(readChartTheme(figureElement), drawnThemes.get(figureElement))) return;
    render(figureElement);
  }

  function applyHooks(config, context) {
    return beforeRenderHooks.reduce((current, hook) => hook(current, context) ?? current, config);
  }

  function render(figureElement) {
    const savedValue = figureElement.getAttribute(VALUE_ATTRIBUTE) ?? '';
    const model = toRenderModel(savedValue);
    const canvas = figureElement.querySelector('canvas');
    if (!canvas) return null;

    canvas.parentElement.hidden = !model.chart;
    dataTableContainer(figureElement).replaceChildren(...(model.chart ? [createDataTable(model.chart)] : []));
    if (!model.chart || figureElement.dataset.chartRender === RENDER_MODES.manual) {
      canvasApi.removeChart(canvas);
      return null;
    }

    const theme = readChartTheme(figureElement);
    drawnThemes.set(figureElement, theme);
    resizeObserver.observe(canvas.parentElement);
    const context = { element: figureElement, value: readValue(savedValue) };
    const detail = { ...context, config: applyHooks(buildChartOptions(model.chart, theme), context) };
    const shouldDraw = figureElement.dispatchEvent(new CustomEvent(BEFORE_RENDER_EVENT, { bubbles: true, cancelable: true, detail }));
    if (!shouldDraw) {
      canvasApi.removeChart(canvas);
      return null;
    }
    return canvasApi.drawChart(canvas, detail.config);
  }

  function renderAll(root = document) {
    return [...root.querySelectorAll(CHART_SELECTOR)].map((figureElement) => {
      try {
        return render(figureElement);
      } catch (error) {
        console.error('Chart could not be rendered.', error);
        return null;
      }
    });
  }

  function onBeforeRender(hook) {
    beforeRenderHooks.push(hook);
    return () => beforeRenderHooks.splice(beforeRenderHooks.indexOf(hook), 1);
  }

  return {
    render,
    renderAll,
    onBeforeRender,
    getChart: (figureElement) => canvasApi.findChart(figureElement.querySelector('canvas')),
    readValue,
    toRenderModel,
    toChartJsConfig,
  };
}

export function startOnPageLoad(globalName, chartBuilder) {
  if (window[globalName]) return;
  window[globalName] = chartBuilder;
  let hasRendered = false;
  const renderOnce = () => {
    if (hasRendered) return;
    hasRendered = true;
    chartBuilder.renderAll();
  };
  if (document.readyState === 'complete') renderOnce();
  else {
    document.addEventListener('DOMContentLoaded', renderOnce, { once: true });
    window.addEventListener('load', renderOnce, { once: true });
  }
}
