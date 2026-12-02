export function setChecked(control, checked) {
  if (control.checked !== checked) control.checked = checked;
}

export function setValue(control, value) {
  if (control.value !== value) control.value = value;
}

export function markNotApplicable(control, notApplicable) {
  control.dataset.notApplicable = String(notApplicable);
}

const EDITING_CONTROLS = 'input, select, textarea, button:not([role="tab"])';

export function applyReadonly(root, readonly) {
  for (const control of root.querySelectorAll(EDITING_CONTROLS)) {
    if (control.tagName === 'TEXTAREA' || control.type === 'text') control.readOnly = readonly;
    else control.disabled = readonly || control.dataset.notApplicable === 'true';
  }
}

const isTypingControl = (control) => control.tagName === 'TEXTAREA' || control.type === 'text';

export const committingEventFor = (control) => (isTypingControl(control) ? 'input' : 'change');

export const controlValue = (control) => (control.type === 'checkbox' ? control.checked : control.value);
