const MONTHS = Object.freeze(['2026-07', '2026-08', '2026-09', '2026-10']);

export const BRAND_EDITOR_CONFIG = Object.freeze({ colors: ['#00c85a', '#0b1f3a', '#f5b700', '#c4148c', '#3aa0ff'], allowCustomColors: true });

export const SALES_AND_SATISFACTION = Object.freeze({
  version: 1,
  title: 'Sales and satisfaction',
  description: 'Monthly sales and the share of customers who rated their order 4 or 5 stars.',
  source: 'Example data',
  labelColumn: 'Month',
  labels: MONTHS,
  series: [
    { name: 'Stores', type: 'off', color: '#3b6fe0', unit: '', decimals: 0, showValues: false, values: [12, 14, 15, 18] },
    { name: 'Sales ($K)', type: 'bar', color: '#00c85a', unit: '$', decimals: 1, showValues: false, values: [48.5, 52, 61.3, 74] },
    { name: 'Satisfaction %', type: 'line', color: '#0b1f3a', unit: '%', decimals: 1, showValues: true, values: [82.4, 83, 85.1, 86.2] },
    { name: 'Customers', type: 'off', color: '#e3555a', unit: '', decimals: 0, showValues: false, values: [12840, 13975, 15210, 17302] },
    { name: 'Average order', type: 'off', color: '#8b6fd6', unit: '$', decimals: 0, showValues: false, values: [38, 41, 44, 47] },
  ],
  stacked: false,
  axes: { left: { title: '$ Thousands', visible: true }, right: { title: '', visible: false } },
});

export const SALES_BY_CHANNEL = Object.freeze({
  version: 1,
  title: 'Sales by channel',
  labelColumn: 'Month',
  labels: MONTHS,
  series: [
    { name: 'Online', type: 'line', color: '#00c85a', unit: '$', decimals: 1, showValues: false, values: [30.2, 33.5, 40.1, 49.6] },
    { name: 'In store', type: 'line', color: '#0b1f3a', unit: '$', decimals: 1, showValues: false, values: [14.1, 15, 17.2, 19.9] },
    { name: 'Phone', type: 'line', color: '#f5b700', unit: '$', decimals: 1, showValues: false, values: [4.2, 3.5, 4, 4.4] },
    { name: 'Wholesale', type: 'line', color: '#c4148c', unit: '$', decimals: 1, showValues: false, values: [0, 0, 0, 0.1] },
    { name: 'Total', type: 'off', color: '#3b6fe0', unit: '$', decimals: 1, showValues: false, values: [48.5, 52, 61.3, 74] },
  ],
  stacked: false,
  axes: { left: { title: '$ Thousands', visible: true }, right: { title: '', visible: true } },
});

export const REVENUE_BY_REGION_WITHOUT_OPTIONAL_FIELDS = Object.freeze({
  version: 1,
  title: 'Revenue by region',
  labelColumn: 'Quarter',
  labels: ['Q1', 'Q2', 'Q3'],
  series: [
    { name: 'East', type: 'bar', color: '#00c85a', unit: '$', values: [120, 140, null] },
    { name: 'West', type: 'bar', color: '#0b1f3a', unit: '$', values: [80, 95, 110] },
  ],
  stacked: true,
  axes: { left: { title: 'Revenue' }, right: { title: '' } },
});

export const VISITORS_DRAWN_BY_PROJECT_CODE = Object.freeze({
  version: 1,
  title: 'Drawn by project code',
  labelColumn: 'Year',
  labels: ['2024', '2025'],
  series: [{ name: 'Visitors', type: 'line', color: '#c4148c', unit: '', values: [1200, 1800] }],
  stacked: false,
  axes: { left: { title: '' }, right: { title: '' } },
});
