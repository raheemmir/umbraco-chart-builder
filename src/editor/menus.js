const MENU_SELECTOR = '.cb-color, .cb-labels';
const MENU_OPTIONS_SELECTOR = '.cb-color__menu, .cb-labels__menu';
const CONFIRM_KEY = 'Enter';

export const MENU_SETTINGS = Object.freeze(new Set(['seriesColor', 'seriesLabels']));

export function closeMenu(menu, { focusSummary = false } = {}) {
  if (!menu?.open) return;
  menu.open = false;
  if (focusSummary) menu.querySelector('summary')?.focus();
}

export function closeMenusOutside(root, event) {
  const path = event.composedPath();
  for (const menu of root.querySelectorAll(`:is(${MENU_SELECTOR})[open]`)) {
    if (!path.includes(menu)) closeMenu(menu);
  }
}

export const isInMenuOptions = (target) => Boolean(target.closest?.(MENU_OPTIONS_SELECTOR));

export function closeMenuOnConfirm(event) {
  if (event.key !== CONFIRM_KEY || event.target.type !== 'radio' || !isInMenuOptions(event.target)) return false;
  event.preventDefault();
  closeMenu(event.target.closest(MENU_SELECTOR), { focusSummary: true });
  return true;
}

export function closeMenuOnEscape(event) {
  if (event.key !== 'Escape') return false;
  const menu = event.target.closest?.(MENU_SELECTOR);
  if (!menu?.open) return false;
  event.preventDefault();
  event.stopPropagation();
  closeMenu(menu, { focusSummary: true });
  return true;
}
