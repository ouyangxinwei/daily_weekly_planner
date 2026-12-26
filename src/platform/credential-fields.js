// Credential inputs exist only while a sign-in form is open, so that password managers do not scan
// dormant entry and sync forms.
import { PROJECT_URL } from './shared/project.js';

const $ = id => document.getElementById(id);

const LOGIN_FORM = `
  <h1 id="login-entry-title">个人入口</h1><p id="login-entry-description">使用现有数据库账号登录，进入个人计划和工作管理。</p>
  <label for="gate-url">Supabase 项目 URL</label><input id="gate-url" type="url" autocomplete="url" required>
  <label for="gate-key">Publishable / anon key</label><input id="gate-key" type="text" autocomplete="off" spellcheck="false" placeholder="公开客户端 key" required>
  <label for="gate-username">用户名</label><input id="gate-username" type="text" value="oooo" autocomplete="username" required>
  <label for="gate-password">密码</label><input id="gate-password" type="password" autocomplete="current-password" required>
  <div class="entry-login-actions"><button class="secondary" id="personal-back" type="button">返回入口</button><button class="primary" id="gate-submit" type="submit">登录并进入个人工作区</button></div>
  <p class="access-error" id="access-error" role="alert" aria-live="polite"></p><small class="field-hint">登录密码由 Supabase 校验。连续输错 5 次会暂停登录 10 分钟。</small>
`;
const SYNC_PASSWORD = '<label for="sync-password">数据库密码</label><input id="sync-password" type="password" autocomplete="current-password">';

function ensureLoginForm() {
  const form = $('access-form');
  if (!form || form.dataset.credentialsReady === 'true') return;
  form.innerHTML = LOGIN_FORM;
  $('gate-url').value = $('sync-url')?.value || PROJECT_URL;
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
  host.innerHTML = SYNC_PASSWORD;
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
  ensureLoginForm, clearLoginForm, ensureSyncPasswordField, clearSyncPasswordField
});
