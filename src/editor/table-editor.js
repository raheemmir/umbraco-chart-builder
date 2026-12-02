import { gridWidth } from './table-grid.js';

const TABLE_EDITOR_ROW_LIMIT = 200;

const REMOVE_ICON = '<svg class="cb-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

function createElement(tag, { className, text, attributes = {}, dataset = {} } = {}) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  Object.assign(element.dataset, dataset);
  return element;
}

function iconButton(label, dataset) {
  const button = createElement('button', { className: 'cb-icon-button', attributes: { type: 'button', 'aria-label': label, title: label }, dataset });
  button.insertAdjacentHTML('afterbegin', REMOVE_ICON);
  return button;
}

const cellLabel = (rowIndex, columnIndex) => (rowIndex === 0
  ? `Header for column ${columnIndex + 1}`
  : `Row ${rowIndex}, column ${columnIndex + 1}`);

function cellInput(value, rowIndex, columnIndex) {
  const input = createElement('input', {
    className: 'cb-grid__input',
    attributes: {
      type: 'text',
      'aria-label': cellLabel(rowIndex, columnIndex),
      placeholder: rowIndex === 0 ? `Column ${columnIndex + 1}` : '',
      spellcheck: 'false',
    },
    dataset: { action: 'edit-cell', row: String(rowIndex), column: String(columnIndex) },
  });
  input.value = value;
  return input;
}

function columnControlsRow(width) {
  const row = createElement('tr', { className: 'cb-grid__controls' });
  row.append(createElement('th'));
  for (let columnIndex = 0; columnIndex < width; columnIndex += 1) {
    const cell = createElement('th');
    cell.append(iconButton(`Remove column ${columnIndex + 1}`, { action: 'remove-column', column: String(columnIndex) }));
    row.append(cell);
  }
  row.append(createElement('th'));
  return row;
}

function gridRow(cells, rowIndex, width) {
  const isHeaderRow = rowIndex === 0;
  const row = createElement('tr', { className: isHeaderRow ? 'cb-grid__header-row' : '' });
  row.append(createElement('th', { className: 'cb-grid__row-label', text: isHeaderRow ? 'Headers' : String(rowIndex), attributes: { scope: 'row' } }));
  for (let columnIndex = 0; columnIndex < width; columnIndex += 1) {
    const cell = createElement('td');
    cell.append(cellInput(cells[columnIndex] ?? '', rowIndex, columnIndex));
    row.append(cell);
  }
  const removeCell = createElement('td', { className: 'cb-grid__row-action' });
  if (!isHeaderRow) removeCell.append(iconButton(`Remove row ${rowIndex}`, { action: 'remove-row', row: String(rowIndex) }));
  row.append(removeCell);
  return row;
}

function buildTableEditor(grid) {
  const width = gridWidth(grid);
  const table = createElement('table', { className: 'cb-grid' });
  table.createTHead().append(columnControlsRow(width));
  const body = table.createTBody();
  grid.forEach((cells, rowIndex) => body.append(gridRow(cells, rowIndex, width)));

  const scroller = createElement('div', { className: 'cb-grid__scroller' });
  scroller.append(table);
  const actions = createElement('div', { className: 'cb-row cb-row--start' });
  actions.append(
    createElement('button', { className: 'cb-button cb-button--secondary', text: 'Add row', attributes: { type: 'button' }, dataset: { action: 'add-row' } }),
    createElement('button', { className: 'cb-button cb-button--secondary', text: 'Add column', attributes: { type: 'button' }, dataset: { action: 'add-column' } }),
  );
  return [scroller, actions];
}

function tooLargeMessage(grid) {
  const rows = (grid.length - 1).toLocaleString('en');
  return createElement('p', {
    className: 'cb-hint',
    text: `This data has ${rows} rows, which is too many to edit here. Edit it in Excel and paste it again, or import it as a CSV file.`,
  });
}

function showCellValues(container, grid) {
  for (const input of container.querySelectorAll('.cb-grid__input')) {
    const value = grid[Number(input.dataset.row)]?.[Number(input.dataset.column)] ?? '';
    if (input.value !== value && !input.matches(':focus')) input.value = value;
  }
}

export function renderTableEditor(container, grid) {
  const shape = `${grid.length}x${gridWidth(grid)}`;
  if (container.dataset.shape !== shape) {
    container.dataset.shape = shape;
    container.replaceChildren(...(grid.length - 1 > TABLE_EDITOR_ROW_LIMIT ? [tooLargeMessage(grid)] : buildTableEditor(grid)));
  }
  showCellValues(container, grid);
}

export function focusCell(container, rowIndex, columnIndex) {
  container.querySelector(`.cb-grid__input[data-row="${rowIndex}"][data-column="${columnIndex}"]`)?.focus();
}
