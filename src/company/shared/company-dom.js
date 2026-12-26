// Small DOM helpers shared by the Company parts. Text is always set through textContent.
import { createElement } from '../../platform/shared/dom.js';

export const $ = id => document.getElementById(id);

export function el(tag, className, text) {
  const node = createElement(tag, className ? { className } : {});
  // Keep the Company helper's exact text coercion, including false and null values.
  if (text !== undefined) node.textContent = text ?? '';
  return node;
}

export function button(label, className, onClick) {
  const node = el('button', className, label);
  node.type = 'button';
  if (onClick) node.addEventListener('click', onClick);
  return node;
}

export function locale() {
  const lang = (document.documentElement.lang || 'zh-CN').toLowerCase();
  return lang.startsWith('ja') ? 'ja' : lang.startsWith('en') ? 'en' : 'zh';
}

export function setOptions(select, choices, selected) {
  select.replaceChildren(...choices.map(([value, label]) => {
    const option = el('option', '', label);
    option.value = value;
    option.selected = value === selected;
    return option;
  }));
}

// Status line: sets the text and `<baseClass> <kind>`. Does nothing while the element is missing.
export function showMessage(id, message = '', kind = '', baseClass = 'cw-feedback') {
  const host = $(id);
  if (!host) return;
  host.textContent = message;
  host.className = baseClass + (kind ? ' ' + kind : '');
}

export const dateLocale = () => ({ zh: 'zh-CN', en: 'en-US', ja: 'ja-JP' })[locale()];

export function dateText(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value).slice(0, 10) : date.toLocaleDateString(dateLocale());
}

// Labelled form field. type: 'select' (with `choices`), 'textarea' or an <input> type.
// `props` are set on the input itself. Returns { wrap, input }.
export function formField({ label, id, type = 'text', value = '', choices, props = {}, wide = false, className = 'field' }) {
  const wrap = el('div', className + (wide ? ' cw-field-wide' : ''));
  const labelNode = el('label', '', label);
  labelNode.htmlFor = id;
  const input = el(type === 'select' || type === 'textarea' ? type : 'input');
  if (input.tagName === 'INPUT') input.type = type;
  if (type === 'select') setOptions(input, choices, value);
  else input.value = value ?? '';
  Object.assign(input, { id, ...props });
  wrap.append(labelNode, input);
  return { wrap, input };
}
