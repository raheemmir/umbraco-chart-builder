export const FIXTURE_PALETTE = Object.freeze(['#3b6fe0', '#0b1f3a', '#c4148c']);

export const FIXTURE_SETTINGS = Object.freeze({
  pastedText: 'Quarter\tRevenue\tCosts\tMargin\tNotes\nQ1 2025\t$12,400\t$9,100\t26.6%\tok\nQ2 2025\t$13,950\tN/A\t29.7%\tok\nQ3 2025\t$(2,100.50)\t$3,000\t-\tlate',
  series: [
    { column: 'Revenue', display: 'bar', color: '#00c85a', showValues: true, labelPosition: 'inside' },
    { column: 'Costs', display: 'off', color: '', showValues: false },
    { column: 'Margin', display: 'line', color: '#F5B700', showValues: true, labelPosition: 'below' },
  ],
  stackBars: true,
  showRightAxis: false,
  text: { title: 'Quarterly results', description: 'Revenue and margin', source: 'Finance', axisTitle: 'Dollars', rightAxisTitle: 'Margin' },
});
