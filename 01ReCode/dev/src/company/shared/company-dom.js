// Small DOM helpers shared by the Company parts. Text is always set through textContent.
export const $ = id => document.getElementById(id);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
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
