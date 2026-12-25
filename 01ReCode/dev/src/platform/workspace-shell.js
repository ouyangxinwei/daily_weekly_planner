// Workspace switching. Keeps <html data-workspace>, the switch buttons and the saved choice in step,
// and announces changes with 'planner-workspace-change'. The inline boot script of the host page
// restores the attribute before first paint.
const WORKSPACE_KEY = 'personal-planner:active-workspace:v1';
const WORKSPACES = ['plan', 'language', 'company', 'ai'];

const known = value => (WORKSPACES.includes(value) ? value : 'plan');
const button = id => document.getElementById('workspace-' + id);
const current = () => known(document.documentElement.dataset.workspace);

function set(workspace, options) {
  const next = known(workspace);
  if (next === 'plan') delete document.documentElement.dataset.workspace;
  else document.documentElement.dataset.workspace = next;
  try { localStorage.setItem(WORKSPACE_KEY, next); } catch { /* storage unavailable: this page only */ }
  WORKSPACES.forEach(id => button(id)?.setAttribute('aria-pressed', String(next === id)));
  if (!options || options.notify !== false) window.dispatchEvent(new CustomEvent('planner-workspace-change'));
  return next;
}

function init() {
  WORKSPACES.forEach(id => button(id)?.addEventListener('click', () => set(id)));
  set(current(), { notify: false });
}

if (!window.PlannerWorkspace) {
  window.PlannerWorkspace = Object.freeze({ set, current });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}
