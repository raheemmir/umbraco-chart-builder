import { createChartBuilder, startOnPageLoad } from './chart-builder-api.js';

const GLOBAL_NAME = 'ChartBuilder';
const MISSING_CHART_JS = 'Chart Builder: chart-builder.no-chartjs.js needs Chart.js 4 on the page (window.Chart) before it runs.';

if (typeof window !== 'undefined') {
  if (window.Chart) startOnPageLoad(GLOBAL_NAME, createChartBuilder({ ChartClass: window.Chart }));
  else console.error(MISSING_CHART_JS);
}
