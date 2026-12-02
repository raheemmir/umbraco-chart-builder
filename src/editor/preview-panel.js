import { buildChartOptions } from '../chart/chart-options.js';
import { bundledChartCanvas } from '../chart/bundled-chart.js';
import { readChartTheme } from '../chart/chart-theme.js';
import { createChartFigure } from '../rendering/chart-figure.js';

export function createPreviewPanel(figureElement) {
  const { drawChart, removeChart } = bundledChartCanvas;
  const figure = createChartFigure(figureElement);

  function show(model) {
    const { hasChart } = figure.show(model, { explainMissingChart: true });
    if (hasChart) drawChart(figure.canvas, buildChartOptions(model.chart, readChartTheme(figureElement)));
    else removeChart(figure.canvas);
  }

  return { show, dispose: () => removeChart(figure.canvas) };
}
