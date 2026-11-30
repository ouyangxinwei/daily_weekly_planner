// Startup entry routing — choose a display mode, authenticate, then open the workspace.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const gate = $('access-gate'), chooser = $('entry-screen'), login = $('access-form');
  const app = $('app-shell');
  let selectedRole = 'personal';

  function showEntry() {
    gate.hidden = false;
    chooser.hidden = false;
    if (login) login.hidden = true;
    app.hidden = true;
  }

  function showLogin(role) {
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
    $('gate-username')?.focus();
  }

  function enterWorkspace() {
    if (!window.PlannerRole?.setRole(selectedRole)) return;
    if (selectedRole === 'admin') {
      delete document.documentElement.dataset.workspace;
      const tagline = $('brand-tagline');
      if (tagline) tagline.textContent = '系统管理与维护工具';
    } else {
      const tagline = $('brand-tagline');
      if (tagline) tagline.textContent = '把想做的事，一件件完成';
    }
    gate.hidden = true;
    if (login) login.hidden = true;
    app.hidden = false;
    window.dispatchEvent(new CustomEvent('planner-workspace-entry', { detail: { role: selectedRole } }));
  }

  function openExisting(id) {
    const target = $(id);
    if (target) target.click();
  }

  $('choose-personal')?.addEventListener('click', () => showLogin('personal'));
  $('choose-admin')?.addEventListener('click', () => showLogin('admin'));
  $('personal-back')?.addEventListener('click', showEntry);
  $('workspace-logout')?.addEventListener('click', () => openExisting('sync-logout'));
  $('admin-return-entry')?.addEventListener('click', () => openExisting('sync-logout'));

  window.addEventListener('planner-cloud-authenticated', enterWorkspace);
  window.addEventListener('planner-auth-change', () => {
    if (app.hidden && !gate.hidden) showEntry();
  });

  if (new URLSearchParams(window.location.search).get('entry') === 'admin') showLogin('admin');
  else showEntry();
})();
