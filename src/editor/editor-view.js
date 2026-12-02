import { EDITOR_MARKUP } from './editor-markup.js';
import { createPreviewPanel } from './preview-panel.js';

const createInstanceId = () => `cb-${Math.random().toString(36).slice(2, 10)}`;

function collect(root, attribute, toKey = (element) => element.getAttribute(attribute)) {
  return Object.fromEntries([...root.querySelectorAll(`[${attribute}]`)].map((element) => [toKey(element), element]));
}

function linkLabelsToControls(root, instanceId) {
  for (const control of root.querySelectorAll('[data-id]')) control.id = `${instanceId}-${control.dataset.id}`;
  for (const label of root.querySelectorAll('[data-label-for]')) label.htmlFor = `${instanceId}-${label.dataset.labelFor}`;
  for (const radio of root.querySelectorAll('[data-radio-group]')) radio.name = `${instanceId}-${radio.dataset.radioGroup}`;
  for (const tab of root.querySelectorAll('[data-controls]')) tab.setAttribute('aria-controls', `${instanceId}-${tab.dataset.controls}`);
  for (const panel of root.querySelectorAll('[data-labelled-by]')) panel.setAttribute('aria-labelledby', `${instanceId}-${panel.dataset.labelledBy}`);
}

export function createEditorView(host) {
  const instanceId = createInstanceId();
  const template = document.createElement('template');
  template.innerHTML = EDITOR_MARKUP;
  const root = template.content.firstElementChild;
  linkLabelsToControls(root, instanceId);

  const parts = collect(root, 'data-part');
  const controls = Object.fromEntries(
    [...root.querySelectorAll('[data-setting]:not([type="radio"])')].map((control) => [control.dataset.setting, control]),
  );

  host.replaceChildren(root);
  return {
    instanceId,
    root,
    parts,
    controls,
    preview: createPreviewPanel(parts.figure),
  };
}
