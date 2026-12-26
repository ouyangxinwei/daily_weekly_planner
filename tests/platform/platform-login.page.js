// Entry page, sign-in, failed sign-ins and sign-out.
import { openPage, until, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import {
  LOGIN, PASSWORD, fillLogin, inWorkspace, logIn, loginCloud, loginError, logins, openEntry, signedIn
} from './platform-helpers.js';

const passwordIn = text => text.includes(PASSWORD);
const stored = app => JSON.stringify({ ...app.page.localStorage });
const logText = async app => JSON.stringify(await app.page.AppLogger.list({}));

async function openSyncDialog(app) {
  await app.click('#cloud-account');
  await app.type('#sync-key', 'test-key');
  await app.type('#sync-password', PASSWORD);
}

export const tests = {
  async '两个入口显示各自的文字；返回时删除登录表单'() {
    const app = await openEntry();
    await app.click('#choose-admin');
    contains(app.text('#login-entry-title'), '管理员入口', 'admin sign-in');
    await app.click('#personal-back');
    check(app.visible('#entry-screen') && !app.$('#gate-password'), 'entry page without a password field');
    await app.click('#choose-personal');
    contains(app.text('#login-entry-title'), '个人入口', 'personal sign-in');
  },
  async '地址带 ?entry=admin 时直接显示管理员登录'() {
    const app = await openPage('index.html?entry=admin', { cloud: loginCloud() });
    await until(() => app.$('#login-entry-title'), 'the sign-in form', 15000);
    contains(app.text('#login-entry-title'), '管理员入口', 'admin sign-in');
  },
  async '有项目没有填写时不发送请求'() {
    const app = await openEntry();
    for (const empty of ['key', 'username', 'password']) await logIn(app, { [empty]: '' });
    equal(logins(app).length, 0, 'no request');
  },
  async '登录成功后进入工作区；密码只在内存中'() {
    const app = await openEntry();
    await logIn(app);
    check(inWorkspace(app) && signedIn(app), 'signed in');
    check(!app.$('#gate-password'), 'the form is removed');
    check(!passwordIn(stored(app)), 'no password in the storage');
    check(!passwordIn(await logText(app)), 'no password in the log');
    noErrors(app);
  },
  async '从管理员入口登录后是管理员界面'() {
    const app = await openEntry();
    await logIn(app, { role: 'admin' });
    equal(app.doc.documentElement.dataset.role, 'admin', 'role');
    check(app.visible('#admin-module-nav'), 'admin tools');
  },
  async '密码错误：说明原因并清空密码，可以再试'() {
    const app = await openEntry();
    await logIn(app, { password: 'wrong' });
    contains(loginError(app), '用户名或密码不正确', 'explanation');
    check(!inWorkspace(app) && !signedIn(app), 'not signed in');
    equal(app.$('#gate-password').value, '', 'password is cleared');
    await app.type('#gate-password', PASSWORD);
    await app.submit('#access-form');
    check(inWorkspace(app), 'the second try succeeds');
  },
  async '连续多次失败时网页端不自行拦截，每次都由数据库判断'() {
    const app = await openEntry();
    await app.click('#choose-personal');
    for (let count = 0; count < 6; count++) {
      await fillLogin(app, { password: 'wrong' });
      await app.submit('#access-form');
    }
    equal(logins(app).length, 6, 'six requests');
    app.cloud.on(LOGIN, () => json({ message: '账号已暂停登录' }, 400));
    await fillLogin(app);
    await app.submit('#access-form');
    contains(loginError(app), '账号已暂停登录', 'the reason from the database is shown');
  },
  async '登录时网络失败：用中文说明，可以再试'() {
    const app = await openEntry();
    let down = true;
    app.cloud.on(LOGIN, () => (down ? offline() : undefined));
    await logIn(app);
    contains(loginError(app), '网络请求失败', 'explanation');
    check(!passwordIn(await logText(app)), 'no password in the log');
    down = false;
    await app.type('#gate-password', PASSWORD);
    await app.submit('#access-form');
    check(inWorkspace(app), 'signed in');
  },
  async '验证中连续提交只发送一次请求'() {
    const app = await openEntry();
    await app.click('#choose-personal');
    await fillLogin(app);
    const held = app.cloud.hold(LOGIN);
    await app.submit('#access-form');
    await held.reached;
    await app.submit('#access-form');
    held.release();
    await wait(200);
    equal(logins(app).length, 1, 'one request');
    check(inWorkspace(app), 'signed in');
    noErrors(app);
  },
  async '验证中返回入口：不再登录，之后可以重新登录'() {
    const app = await openEntry();
    await app.click('#choose-personal');
    await fillLogin(app);
    const held = app.cloud.hold(LOGIN);
    await app.submit('#access-form');
    await held.reached;
    await app.click('#personal-back');
    held.release();
    await wait(200);
    check(!inWorkspace(app) && !signedIn(app), 'not signed in');
    check(app.visible('#entry-screen'), 'still on the entry page');
    noErrors(app);
    await logIn(app);
    check(inWorkspace(app), 'signing in again works');
  },
  async '两个退出按钮都回到入口页并清除登录状态'() {
    const app = await openEntry();
    for (const [role, button] of [['personal', '#workspace-logout'], ['admin', '#admin-return-entry']]) {
      await logIn(app, { role });
      await app.click(button);
      check(app.visible('#entry-screen') && !inWorkspace(app), 'entry page after ' + button);
      check(!signedIn(app), 'signed out');
      equal(app.page.PlannerRole.getRole(), null, 'role is cleared');
      equal(app.$('#sync-password'), null, 'no password field is left');
    }
    noErrors(app);
  },
  async '“账号与同步”窗口：密码错误时说明原因，成功后清空密码'() {
    const app = await openEntry();
    await logIn(app);
    await app.click('#sync-logout');
    await logIn(app);
    await openSyncDialog(app);
    await app.type('#sync-password', 'wrong');
    await app.click('#sync-login');
    contains(app.text('#sync-message'), '用户名或密码不正确', 'explanation');
    equal(app.$('#sync-password').value, '', 'password is cleared');
    await app.type('#sync-password', PASSWORD);
    await app.click('#sync-login');
    contains(app.text('#sync-message'), '登录成功', 'signed in');
    equal(app.$('#sync-password').value, '', 'password is cleared');
    noErrors(app);
  },
  async '“账号与同步”窗口：验证中关闭时不再登录，也不出错'() {
    const app = await openEntry();
    await logIn(app);
    await openSyncDialog(app);
    const held = app.cloud.hold(LOGIN);
    app.page.PlannerAuth.signOut();
    await app.click('#sync-login');
    await held.reached;
    await app.click('#sync-close');
    held.release();
    await wait(200);
    check(!signedIn(app), 'not signed in');
    noErrors(app);
  }
};
