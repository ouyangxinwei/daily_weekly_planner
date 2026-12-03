// Create credential inputs only when the corresponding sign-in UI is explicitly opened.
// This keeps Firefox and other password managers from scanning dormant entry/sync forms.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);

  function ensureLoginForm() {
    const form = $('access-form');
    if (!form || form.dataset.credentialsReady === 'true') return;
    form.innerHTML = `
      <h1 id="login-entry-title">个人入口</h1><p id="login-entry-description">使用现有数据库账号登录，进入个人计划和工作管理。</p>
      <label for="gate-url">Supabase 项目 URL</label><input id="gate-url" type="url" autocomplete="url" required>
      <label for="gate-key">Publishable / anon key</label><input id="gate-key" type="text" autocomplete="off" spellcheck="false" placeholder="公开客户端 key" required>
      <label for="gate-username">用户名</label><input id="gate-username" type="text" value="oooo" autocomplete="username" required>
      <label for="gate-password">密码</label><input id="gate-password" type="password" autocomplete="current-password" required>
      <div class="entry-login-actions"><button class="secondary" id="personal-back" type="button">返回入口</button><button class="primary" id="gate-submit" type="submit">登录并进入个人工作区</button></div>
      <p class="access-error" id="access-error" role="alert" aria-live="polite"></p><small class="field-hint">登录密码由 Supabase 校验。连续输错 5 次会暂停登录 10 分钟。</small>
    `;
    $('gate-url').value = $('sync-url')?.value || 'https://kopvznygsqsheibsjjvv.supabase.co';
    $('gate-key').value = $('sync-key')?.value || '';
    form.dataset.credentialsReady = 'true';
  }

  function clearLoginForm() {
    const form = $('access-form');
    if (!form) return;
    form.replaceChildren();
    delete form.dataset.credentialsReady;
  }

  function ensureSyncPasswordField() {
    const host = $('sync-password-field');
    if (!host || $('sync-password')) return;
    host.innerHTML = '<label for="sync-password">数据库密码</label><input id="sync-password" type="password" autocomplete="current-password">';
  }

  function clearSyncPasswordField() {
    $('sync-password-field')?.replaceChildren();
  }

  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('#cloud-account, #open-cloud-account, #sync-logout')) ensureSyncPasswordField();
  }, true);

  $('sync-dialog')?.addEventListener('close', clearSyncPasswordField);

  window.PlannerCredentialFields = Object.freeze({
    ensureLoginForm,
    clearLoginForm,
    ensureSyncPasswordField,
    clearSyncPasswordField
  });
})();
