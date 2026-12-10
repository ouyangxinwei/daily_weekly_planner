// Host-owned workspace switching (modular framework batch 3a).
// Moved out of src/language-learning/language-workspace.js with unchanged behaviour:
// same global (window.PlannerWorkspace), event ('planner-workspace-change'),
// storage key, <html data-workspace> attribute and aria-pressed handling.
// Design: docs/modular-framework-batch3-design-2026-12-10.md section 4.
(function (global) {
  'use strict';
  if (global.PlannerWorkspace) return;

  const WORKSPACE_KEY = 'personal-planner:active-workspace:v1';
  const WORKSPACES = ['plan', 'language', 'company', 'ai'];
  const $ = id => document.getElementById(id);

  function current() {
    const value = document.documentElement.dataset.workspace;
    return ['language', 'company', 'ai'].includes(value) ? value : 'plan';
  }

  function set(ws, options) {
    const notify = !options || options.notify !== false;
    const next = ['language', 'company', 'ai'].includes(ws) ? ws : 'plan';
    if (next === 'plan') delete document.documentElement.dataset.workspace;
    else document.documentElement.dataset.workspace = next;
    try { localStorage.setItem(WORKSPACE_KEY, next); } catch (e) { /* storage unavailable */ }
    WORKSPACES.forEach(id => $('workspace-' + id)?.setAttribute('aria-pressed', String(next === id)));
    if (notify) global.dispatchEvent(new CustomEvent('planner-workspace-change'));
    return next;
  }

  function init() {
    WORKSPACES.forEach(id => $('workspace-' + id)?.addEventListener('click', () => set(id)));
    // Sync aria-pressed with the workspace restored by the <head> boot script; no event at boot.
    set(current(), { notify: false });
  }

  global.PlannerWorkspace = Object.freeze({ set, current });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(window);
