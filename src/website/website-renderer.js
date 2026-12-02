import { BundledChart } from '../chart/bundled-chart.js';
import { createChartBuilder, startOnPageLoad } from './chart-builder-api.js';

const GLOBAL_NAME = 'ChartBuilder';

if (typeof window !== 'undefined') startOnPageLoad(GLOBAL_NAME, createChartBuilder({ ChartClass: BundledChart }));
