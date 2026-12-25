// Startup entry routing — choose a display mode, authenticate, then open the workspace.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const gate = $('access-gate'), chooser = $('entry-screen'), login = $('access-form');
  const app = $('app-shell');
  let selectedRole = 'personal';

  // Temporary diagnostics deliberately exclude account names, passwords and connection settings.
  function diagnose(stage, details = {}) {
    console.info('[Planner Entry Diagnostic]', {
      stage, at: new Date().toISOString(), pathname: window.location.pathname,
      visibilityState: document.visibilityState, selectedRole,
      appliedRole: document.documentElement.dataset.role || null,
      gateHidden: gate?.hidden ?? null, chooserHidden: chooser?.hidden ?? null,
      loginHidden: login?.hidden ?? null, appHidden: app?.hidden ?? null, ...details
    });
  }

  const WORKSPACE_RETURN_KEY = 'planner.workspace.return.v1';

  function clearWorkspaceReturn() {
    try { sessionStorage.removeItem(WORKSPACE_RETURN_KEY); } catch {}
  }

  function showEntry(reason = 'unspecified') {
    clearWorkspaceReturn();
    diagnose('show-entry-before', { reason });
    gate.hidden = false;
    chooser.hidden = false;
    if (login) login.hidden = true;
    window.PlannerCredentialFields?.clearLoginForm();
    app.hidden = true;
    diagnose('show-entry-after', { reason });
  }

  function showLogin(role, event) {
    window.PlannerCredentialFields?.ensureLoginForm();
    selectedRole = role;
    window.PlannerRole?.setRole(role);
    gate.hidden = false;
    chooser.hidden = true;
    if (login) login.hidden = false;
    app.hidden = true;
    $('login-entry-title').textContent = role === 'admin' ? '管理员入口' : '个人入口';
    $('login-entry-description').textContent = role === 'admin'
      ? '使用现有数据库账号登录，进入管理员管理界面。'
      : '使用现有数据库账号登录，进入个人计划和工作管理。';
    $('gate-submit').textContent = role === 'admin' ? '登录并进入管理员工作区' : '登录并进入个人工作区';
    diagnose('show-login', { isTrusted: event?.isTrusted ?? null, triggerId: event?.currentTarget?.id || null });
    $('gate-username')?.focus();
  }

  function enterWorkspace(event) {
    diagnose('workspace-entry-start', { eventType: event?.type || null, eventIsTrusted: event?.isTrusted ?? null });
    if (!window.PlannerRole?.setRole(selectedRole)) {
      diagnose('workspace-entry-blocked', { reason: 'PlannerRole.setRole returned false' });
      return;
    }
    if (selectedRole === 'admin') {
      delete document.documentElement.dataset.workspace;
      const tagline = $('brand-tagline');
      if (tagline) tagline.textContent = '系统管理与维护工具';
    } else {
      const tagline = $('brand-tagline');
      if (tagline) tagline.textContent = '把想做的事，一件件完成';
    }
    try {
      sessionStorage.setItem(WORKSPACE_RETURN_KEY, JSON.stringify({ role: selectedRole }));
    } catch {}
    gate.hidden = true;
    if (login) login.hidden = true;
    window.PlannerCredentialFields?.clearLoginForm();
    app.hidden = false;
    diagnose('workspace-entry-complete');
    window.dispatchEvent(new CustomEvent('planner-workspace-entry', { detail: { role: selectedRole } }));
    diagnose('workspace-entry-event-dispatched');
  }

  function openExisting(id, source, event) {
    diagnose('forward-existing-click', { source, targetId: id, isTrusted: event?.isTrusted ?? null });
    const target = $(id);
    if (target) target.click();
    else diagnose('forward-existing-target-missing', { source, targetId: id });
  }

  $('choose-personal')?.addEventListener('click', event => showLogin('personal', event));
  $('choose-admin')?.addEventListener('click', event => showLogin('admin', event));
  document.addEventListener('click', event => {
    const backButton = event.target instanceof Element ? event.target.closest('#personal-back') : null;
    if (!backButton) return;
    diagnose('personal-back-click', { isTrusted: event.isTrusted });
    showEntry('personal-back');
  });
  $('workspace-logout')?.addEventListener('click', event => {
    clearWorkspaceReturn();
    openExisting('sync-logout', 'workspace-logout', event);
  });
  $('admin-return-entry')?.addEventListener('click', event => {
    clearWorkspaceReturn();
    openExisting('sync-logout', 'admin-return-entry', event);
  });
  $('sync-logout')?.addEventListener('click', clearWorkspaceReturn);

  window.addEventListener('planner-cloud-authenticated', event => {
    diagnose('cloud-authenticated-received', { eventIsTrusted: event.isTrusted });
    enterWorkspace(event);
  });
  window.addEventListener('planner-auth-change', event => {
    clearWorkspaceReturn();
    diagnose('auth-change-received', { eventIsTrusted: event.isTrusted });
    if (app.hidden && !gate.hidden) showEntry('planner-auth-change');
    else diagnose('auth-change-ignored', { reason: 'workspace/gate state did not match logout transition' });
  });

  const params = new URLSearchParams(window.location.search);
  const requestedEntry = params.get('entry');
  const requestedReturn = params.get('return') === 'workspace';
  let savedWorkspace = null;
  if (requestedReturn) {
    try { savedWorkspace = JSON.parse(sessionStorage.getItem(WORKSPACE_RETURN_KEY) || 'null'); } catch {}
  }
  diagnose('entry-flow-initialized', { requestedEntry, requestedReturn, hasSavedWorkspace: Boolean(savedWorkspace) });
  if (requestedEntry === 'admin') showLogin('admin');
  else if (requestedReturn && ['personal', 'admin'].includes(savedWorkspace?.role)) {
    selectedRole = savedWorkspace.role;
    enterWorkspace(null);
  } else showEntry('initial');
})();
