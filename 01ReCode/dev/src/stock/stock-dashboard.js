// Entry: lifecycle and refresh flow. Shared capabilities come only from the registry ctx.
import { copy, setI18n } from './stock-text.js';
import { TTL, cache, request, setReportError } from './stock-data.js';
import { mountShell, render, renderAgain } from './stock-view.js';

let host = null;
let reportError = () => {};
let busy = false;

async function refresh(force = false) {
  if (busy) return;
  const old = cache();
  if (!force && old && Date.now() - old.fetchedAt < TTL) {
    render(host, old, false, 'cached');
    return;
  }
  busy = true;
  const button = host.querySelector('[data-stock-refresh]');
  button.disabled = true;
  button.textContent = copy().refreshing;
  try {
    render(host, await request(), false, 'updated');
  } catch (error) {
    reportError(error, 'refresh');
    const fallback = cache() || old;
    if (fallback) render(host, fallback, true, 'offline');
    else render(host, null, false, 'failed');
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
  render(host, old, Boolean(old && Date.now() - old.fetchedAt >= TTL), 'loading');
  host.querySelector('[data-stock-refresh]').addEventListener('click', () => refresh(true));
  window.addEventListener('planner-language-change', () => renderAgain(host));
  refresh(false);
}

window.PlannerModules.register({
  id: 'stock', name: 'Magnificent Seven', owner: '项目所有者',
  mount: '#stock-dashboard', workspace: 'plan', init, activate: () => refresh(false)
});
