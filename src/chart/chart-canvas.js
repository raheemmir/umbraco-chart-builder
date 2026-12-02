const axisIds = (chartOptions) => Object.keys(chartOptions.scales ?? {}).sort().join();

export function createChartCanvas(ChartClass) {
  const findChart = (canvas) => (canvas ? ChartClass.getChart(canvas) ?? null : null);

  function drawChart(canvas, chartConfig) {
    const existing = findChart(canvas);
    const canUpdateInPlace = existing && existing.config.type === chartConfig.type && axisIds(existing.options) === axisIds(chartConfig.options);
    if (canUpdateInPlace) {
      existing.data = chartConfig.data;
      existing.options = chartConfig.options;
      existing.update('none');
      return existing;
    }
    existing?.destroy();
    return new ChartClass(canvas, chartConfig);
  }

  const removeChart = (canvas) => findChart(canvas)?.destroy();

  return { findChart, drawChart, removeChart };
}
