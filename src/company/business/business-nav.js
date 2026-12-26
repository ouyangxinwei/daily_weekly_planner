// Company navigation. Each view registers a page; this file shows one page at a time.
import { $, button, el } from '../shared/company-dom.js';
import { parts } from '../shared/company-parts.js';
import { isListTab, state } from './business-state.js';
import { t } from './business-text.js';

// Page: {
//   tab, label (text key), panelId,
//   open()     called when the tab is entered
//   refresh()  called after a write, a sign-in change or on returning to the workspace
//   relabel()  called when the language changes while the page is open
//   onClick()  optional, called only when the user clicks the tab
// }
const pages = new Map();

export function registerPages(list) {
  for (const page of list) pages.set(page.tab, page);
}

export function mountNav(before) {
  const nav = el('nav', 'cw-business-nav');
  nav.id = 'cw-business-nav';
  nav.setAttribute('aria-label', t('sections'));
  for (const page of pages.values()) {
    const tab = button(t(page.label), 'cw-business-tab', () => { switchTab(page.tab); page.onClick?.(); });
    tab.dataset.tab = page.tab;
    nav.append(tab);
  }
  before.before(nav);
}

export function switchTab(tab) {
  state.tab = tab;
  const page = pages.get(tab); // undefined for the tabs of the records part
  for (const { panelId } of pages.values()) $(panelId).hidden = panelId !== page?.panelId;
  $('cw-business-nav').querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.tab === tab)));
  // The records part shows and loads its own panels.
  window.dispatchEvent(new CustomEvent('company-business-tab-change', { detail: { tab } }));
  page?.open?.();
}

// Only the pages of this part; refreshCurrentTab() includes the tabs of the records part.
export const refreshPage = () => pages.get(state.tab)?.refresh?.();
export const refreshCurrentTab = () => (pages.has(state.tab) ? refreshPage() : parts.records?.reload());

export function relabelNav() {
  $('cw-business-nav').setAttribute('aria-label', t('sections'));
  $('cw-business-nav').querySelectorAll('button').forEach(item => {
    const page = pages.get(item.dataset.tab);
    if (page) item.textContent = t(page.label);
  });
  pages.get(state.tab)?.relabel?.();
}

// ---------- Jumps between lists ----------
function openList(tab, filters) {
  Object.assign(state.lists[tab], { offset: 0, ...filters });
  switchTab(tab);
}
// Opens a list with only the given filters set.
export function showList(tab, filters = {}) {
  const cleared = Object.fromEntries(Object.keys(state.lists[tab]).map(key => [key, '']));
  openList(tab, { ...cleared, offset: 0, ...filters });
}
export const showCustomerProjects = customerId => openList('projects', { customerId: customerId || '', due: '' });
export const showCustomerFollowups = customerId => openList('followups', { customerId: customerId || '', projectId: '' });
export const showProjectFollowups = projectId => openList('followups', { projectId: projectId || '', customerId: '' });
export const showProjectTasks = projectId => openList('tasks', { projectId: projectId || '' });

export function openCustomer(customerId) {
  switchTab('customers');
  parts.customers?.focusCustomer(customerId);
}

// Status line of the page that is open: the lists share one.
export function listFeedback(message = '', isError = false) {
  if (!isListTab()) return;
  const host = $('cw-business-feedback');
  host.textContent = message;
  host.classList.toggle('error', isError);
}
