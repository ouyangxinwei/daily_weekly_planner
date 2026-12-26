// Entry: lifecycle and refresh flow. Shared capabilities come only from the registry ctx.
import { copy, setI18n } from './stock-text.js';
import { cache, isFresh, request, setReportError } from './stock-data.js';
import { mountShell, render, renderAgain } from './stock-view.js';

let host = null;
let reportError = () => {};
let busy = false;

async function refresh(force = false) {
  if (busy) return;
  const old = cache();
  if (!force && old && isFresh(old)) {
    render(host, { data: old, status: 'cached' });
    return;
  }
  busy = true;
  const button = host.querySelector('[data-stock-refresh]');
  button.disabled = true;
  button.textContent = copy().refreshing;
  try {
    render(host, { data: await request(), status: 'updated' });
  } catch (error) {
    reportError(error, 'refresh');
    const fallback = cache() || old;
    render(host, fallback ? { data: fallback, status: 'offline', outdated: true } : { status: 'failed' });
  } finally {
    busy = false;
    button.disabled = false;
    button.textContent = copy().refresh;
  }
}

function init(ctx) {
  host = ctx.root;
  reportError = ctx.reportError;
  setReportError(reportError);
  setI18n(ctx.i18n);
  mountShell(host);
  const old = cache();
  render(host, { data: old, status: 'loading', outdated: Boolean(old && !isFresh(old)) });
  host.querySelector('[data-stock-refresh]').addEventListener('click', () => refresh(true));
  window.addEventListener('planner-language-change', () => renderAgain(host));
  refresh(false);
}

window.PlannerModules.register({
  id: 'stock', name: 'Magnificent Seven', owner: '项目所有者',
  mount: '#stock-dashboard', workspace: 'plan', init, activate: () => refresh(false)
});
