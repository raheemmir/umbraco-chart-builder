export const DIRECT_DATA = 'Quarter\tRevenue\tCosts\tMargin\r\nQ1 2025\t$12,400\t$9,100\t26.6%\r\nQ2 2025\t$13,950\tN/A\t29.7%\r\nQ3 2025\t$11,200\t$10,050\t10.3%\r\nQ4 2025\t$(2,100)\t$3,000\t-\r\n';
export const DIRECT_LABELS = Object.freeze(['Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025']);
export const LIST_DATA = 'Region\tUnits\tShare\nNorth\t1,200\t40%\nSouth\t950\t31.7%\nEast\t#N/A\t\nWest\t850\t28.3%\n';
export const LARGE_ROW_COUNT = 5000;
export const LARGE_DATA = ['Day\tVisitors\tSignups\tRevenue\tConversion\tNotes', ...Array.from({ length: LARGE_ROW_COUNT }, (_, k) => {
  const i = k + 1;
  return `Day ${i}\t${(1000 + i * 3).toLocaleString('en')}\t${i % 97}\t$${(i * 12.5).toLocaleString('en', { minimumFractionDigits: 2 })}\t${(i % 50 / 10).toFixed(1)}%\tnote ${i}`;
})].join('\n');

export const PICKED_COLOR = '#f5b700';
export const LIST_COLORS = Object.freeze(['#00c85a', PICKED_COLOR]);

export const EXPECTED_TYPED_CHARTS = Object.freeze({
  direct: '4 labels; Revenue:bar:#00c85a:0 gaps; Costs:bar:#0b1f3a:1 gaps; Margin:line:#f5b700:1 gaps',
  blockList: '4 labels; Units:bar:#00c85a:1 gaps; Share:bar:#f5b700:1 gaps',
});

export const EDITOR = 'chart-builder-editor';

export async function paste(page, editor, text) {
  await page.evaluate((clipboardText) => navigator.clipboard.writeText(clipboardText), text);
  await editor.getByLabel('Spreadsheet data').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('ControlOrMeta+V');
}

export async function pickColor(editor, column, color) {
  await editor.locator(`summary[aria-label="Colour for ${column}"]`).click();
  await editor.getByRole('radiogroup', { name: `Colour for ${column}` }).locator(`label[title="${color}"]`).click();
}

export const valueOf = (editor) => editor.evaluate((element) => element.value);

export const asChart = (value) => (typeof value === 'string' ? JSON.parse(value) : value);

export const uniqueSuffix = () => Date.now().toString(36);
