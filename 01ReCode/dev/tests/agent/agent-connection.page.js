// Connecting, network errors, closing and signing out.
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import {
  API, catchLog, connect, connectedView, createTask, isError, openAgent, openRun, posts, requests, runShown, status
} from './agent-helpers.js';

export const tests = {
  async '没有账号或密码错误时不能进入，之后可以重新连接'() {
    const { app } = await openAgent({ connected: false });
    await app.click('#agent-connect');
    contains(status(app), '请输入账号和密码', 'account is required');
    let wrong = true;
    app.cloud.on(API, () => (wrong ? json({ error: 'AUTHENTICATION_FAILED' }, 401) : undefined));
    await connect(app);
    contains(status(app), '账号或密码错误', 'wrong password');
    check(!connectedView(app), 'the task list stays hidden');
    wrong = false;
    await connect(app);
    contains(status(app), '连接成功', 'connected');
    contains(app.text('#agent-task-list'), 'TASK-ONE', 'task list');
    noErrors(app);
  },
  async '账号错误不记为程序错误；服务器错误记录一次，日志中没有密码'() {
    const { app } = await openAgent({ connected: false });
    const log = catchLog(app);
    let answer = () => json({ error: 'AUTHENTICATION_FAILED' }, 401);
    app.cloud.on(API, () => answer());
    await connect(app);
    equal(log.length, 0, 'a wrong password is not logged');
    answer = () => json({ error: 'DATABASE_ERROR' }, 500);
    await connect(app);
    equal(log.length, 1, 'a server error is logged once');
    check(!JSON.stringify(log).includes('agent-password'), 'no password in the log', log);
  },
  async '连接时网络失败：用中文说明，可以再次连接'() {
    const { app } = await openAgent({ connected: false });
    let down = true;
    app.cloud.on(API, () => (down ? offline() : undefined));
    await connect(app);
    contains(status(app), '网络请求失败', 'explanation');
    check(isError(app) && !connectedView(app), 'shown as an error, not connected');
    down = false;
    await connect(app);
    contains(status(app), '连接成功', 'connected');
  },
  async '创建任务时网络失败：保留填写的内容，提示先刷新确认，不自动重试'() {
    const { app } = await openAgent();
    app.cloud.on(API, ({ method }) => (method === 'POST' ? offline() : undefined));
    await createTask(app, { title: 'KEEP-ME' });
    contains(status(app), '操作可能已经完成', 'the result is unknown');
    equal(app.$('#agent-task-title').value, 'KEEP-ME', 'input is kept');
    equal(posts(app, API).length, 1, 'one request');
  },
  async '任务已创建但列表读取失败：说明已经创建，并清空表单'() {
    const { app } = await openAgent();
    app.cloud.on(API, ({ method }) => (method === 'GET' ? offline() : undefined));
    await createTask(app);
    contains(status(app), 'Task 已创建', 'created');
    contains(status(app), '刷新失败', 'the list is old');
    equal(app.$('#agent-task-title').value, '', 'form is cleared');
  },
  async '成功回应的格式不对时视为失败'() {
    const { app } = await openAgent({ connected: false });
    app.cloud.on(API, () => new Response('not json', { status: 200 }));
    await connect(app);
    contains(status(app), '无效 JSON', 'explanation');
    check(!connectedView(app), 'not connected');
  },
  async '请求没有回应时可以关闭；之后的回应不再显示，密码被清除'() {
    const { app } = await openAgent();
    const held = app.cloud.hold('/agent/tasks');
    await app.click('#agent-refresh');
    await held.reached;
    await app.click('#agent-close');
    await app.click('#open-agent-workspace');
    held.release();
    await app.click('#agent-status');
    contains(status(app), '已断开连接', 'the late answer is not shown');
    check(!connectedView(app) && !app.$('#agent-connect').disabled, 'connecting again is possible');
    equal(app.$('#agent-password').value, '', 'password is cleared');
  },
  async '执行中关闭并重新连接后，之前的执行不再发请求'() {
    const { app } = await openRun();
    const held = app.cloud.hold('/execute');
    await app.click('#agent-execute');
    await held.reached;
    await app.click('#agent-close');
    await app.click('#open-agent-workspace');
    await connect(app);
    const before = requests(app).length;
    held.release();
    await app.click('#agent-status');
    equal(requests(app).length, before, 'no further requests');
    contains(status(app), '连接成功', 'status of the new connection');
    check(!runShown(app), 'the old run is not shown');
  },
  async '关闭后任务和报告从页面中清除'() {
    const { app } = await openRun();
    await app.click('#agent-execute');
    await app.click('#agent-close');
    const left = app.$('#agent-workspace-dialog').textContent;
    check(!/TASK-ONE|TITLE-|REPORT-/.test(left), 'no data is left', left);
  },
  async '退出主应用后断开 Agent，清除密码、账号和填写的内容'() {
    const { app } = await openRun();
    await app.type('#agent-task-title', 'PRIVATE');
    await app.signOut();
    equal(app.$('#agent-username').value, '', 'account is cleared');
    equal(app.$('#agent-task-title').value, '', 'form is cleared');
    check(!connectedView(app) && !runShown(app), 'disconnected');
    check(!app.$('#agent-workspace-dialog').textContent.includes('TASK-ONE'), 'no data is left');
  }
};
