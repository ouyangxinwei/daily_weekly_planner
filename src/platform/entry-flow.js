// Startup entry routing: choose a display mode, sign in, then open the workspace.
const $ = id => document.getElementById(id);

const ENTRY_TEXT = {
  personal: {
    title: '个人入口',
    description: '使用现有数据库账号登录，进入个人计划和工作管理。',
    submit: '登录并进入个人工作区',
    tagline: '把想做的事，一件件完成'
  },
  admin: {
    title: '管理员入口',
    description: '使用现有数据库账号登录，进入管理员管理界面。',
    submit: '登录并进入管理员工作区',
    tagline: '系统管理与维护工具'
  }
};

const gate = $('access-gate');
const chooser = $('entry-screen');
const login = $('access-form');
const app = $('app-shell');
let selectedRole = 'personal';

// Temporary diagnostics. They deliberately exclude account names, passwords and connection settings.
function diagnose(stage, details = {}) {
  if (window.__PLANNER_ENTRY_DEBUG__ !== true) return;
  console.info('[Planner Entry Diagnostic]', {
    stage, at: new Date().toISOString(), pathname: window.location.pathname,
    visibilityState: document.visibilityState, selectedRole,
    appliedRole: document.documentElement.dataset.role || null,
    gateHidden: gate?.hidden ?? null, chooserHidden: chooser?.hidden ?? null,
    loginHidden: login?.hidden ?? null, appHidden: app?.hidden ?? null, ...details
  });
}

function setText(id, value) {
  const node = $(id);
  if (node) node.textContent = value;
}

function showEntry(reason = 'unspecified') {
  diagnose('show-entry-before', { reason });
  if (gate) gate.hidden = false;
  if (chooser) chooser.hidden = false;
  if (login) login.hidden = true;
  window.PlannerCredentialFields?.clearLoginForm();
  if (app) app.hidden = true;
  diagnose('show-entry-after', { reason });
}

function showLogin(role, event) {
  window.PlannerCredentialFields?.ensureLoginForm();
  selectedRole = role;
  window.PlannerRole?.setRole(role);
  if (gate) gate.hidden = false;
  if (chooser) chooser.hidden = true;
  if (login) login.hidden = false;
  if (app) app.hidden = true;
  const text = ENTRY_TEXT[role];
  setText('login-entry-title', text.title);
  setText('login-entry-description', text.description);
  setText('gate-submit', text.submit);
  diagnose('show-login', { isTrusted: event?.isTrusted ?? null, triggerId: event?.currentTarget?.id || null });
  $('gate-username')?.focus();
}

function enterWorkspace(event) {
  diagnose('workspace-entry-start', { eventType: event?.type || null, eventIsTrusted: event?.isTrusted ?? null });
  if (!window.PlannerRole?.setRole(selectedRole)) {
    diagnose('workspace-entry-blocked', { reason: 'PlannerRole.setRole returned false' });
    return;
  }
  if (selectedRole === 'admin') delete document.documentElement.dataset.workspace;
  setText('brand-tagline', ENTRY_TEXT[selectedRole].tagline);
  if (gate) gate.hidden = true;
  if (login) login.hidden = true;
  window.PlannerCredentialFields?.clearLoginForm();
  if (app) app.hidden = false;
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
$('workspace-logout')?.addEventListener('click', event => openExisting('sync-logout', 'workspace-logout', event));
$('admin-return-entry')?.addEventListener('click', event => openExisting('sync-logout', 'admin-return-entry', event));

window.addEventListener('planner-cloud-authenticated', event => {
  diagnose('cloud-authenticated-received', { eventIsTrusted: event.isTrusted });
  enterWorkspace(event);
});
window.addEventListener('planner-auth-change', event => {
  diagnose('auth-change-received', { eventIsTrusted: event.isTrusted });
  if (app?.hidden && gate && !gate.hidden) showEntry('planner-auth-change');
  else diagnose('auth-change-ignored', { reason: 'workspace/gate state did not match logout transition' });
});

const requestedEntry = new URLSearchParams(window.location.search).get('entry');
diagnose('entry-flow-initialized', { requestedEntry });
if (requestedEntry === 'admin') showLogin('admin');
else showEntry('initial');
