const HIGHLIGHT_CLASS = 'cb-highlight';

export function highlightChange(element) {
  if (!element || element.hidden) return;
  element.classList.remove(HIGHLIGHT_CLASS);
  void element.offsetWidth;
  element.classList.add(HIGHLIGHT_CLASS);
  element.addEventListener('animationend', () => element.classList.remove(HIGHLIGHT_CLASS), { once: true });
}
