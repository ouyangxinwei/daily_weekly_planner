// Small page helpers shared by the views and the entry module.
import { STATUS } from './language-model.js';

let root = null;
export function setRoot(element) { root = element; }
export function getRoot() { return root; }
export const $ = id => root.querySelector('#' + id);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtDate = v => v ? new Date(v).toLocaleDateString() : '';
export const fmtTime = v => v ? new Date(v).toLocaleString() : '';
export function statusBadge(s) { return '<span class="lw-state ' + esc(s) + '">' + esc(STATUS[s] || STATUS.not_started) + '</span>'; }

export function toast(s) {
  const n = $('lw-toast');
  if (!n) return;
  n.textContent = s;
  n.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => n.classList.remove('show'), 2600);
}
