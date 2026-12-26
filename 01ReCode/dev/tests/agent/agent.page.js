import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { createCloud, json } from '../shared/fake-cloud.js';

const status = app => app.text('#agent-status');
const connectedView = app => !app.$('#agent-main-panel').hidden;

// A small Agent service with one task and one run.
function agentCloud() {
  const cloud = createCloud();
  const agent = { runStatus: 'running', stepsDone: 0, failAfter: Infinity };
  cloud.on('agent-api', ({ method, url }) => {
    if (url.endsWith('/execute')) {
      if (agent.stepsDone >= agent.failAfter) return json({ error: 'STEP_IN_PROGRESS' }, 409);
      agent.stepsDone++;
      return json({ data: { next_step_available: true } });
    }
    if (url.endsWith('/pause')) agent.runStatus = 'paused';
    if (url.endsWith('/resume')) agent.runStatus = 'running';
    if (url.includes('/agent/runs/')) {
      const steps = [{ title: 'DONE-' + agent.stepsDone, step_key: 'scan', status: 'done' }];
      return json({ data: { id: 'r1', run_number: 1, status: agent.runStatus, steps } });
    }
    if (url.endsWith('/tasks/t1/runs')) return json({ data: { id: 'r1' } });
    if (method === 'POST') return json({ data: { id: 't2' } });
    return json({ data: { items: [{ id: 't1', title: 'TASK-ONE', target_repository: 'a/b', status: 'open' }] } });
  });
  return { cloud, agent };
}

async function connect(app) {
  await app.type('#agent-username', 'agent-user');
  await app.type('#agent-password', 'agent-password');
  await app.click('#agent-connect');
}
async function openAgent({ connected = true } = {}) {
  const { cloud, agent } = agentCloud();
  const app = await openApp({ cloud });
  await app.click('#open-agent-workspace');
  if (connected) await connect(app);
  return { app, agent };
}
async function openRun() {
  const opened = await openAgent();
  await opened.app.click('[data-agent-run]');
  return opened;
}

export const tests = {
  async '没有账号或密码错误时不能进入，之后可以重新连接'() {
    const { app } = await openAgent({ connected: false });
    await app.click('#agent-connect');
    contains(status(app), '请输入账号和密码', 'account is required');
    let wrong = true;
    app.cloud.on('agent-api', () => (wrong ? json({ error: 'AUTHENTICATION_FAILED' }, 401) : undefined));
    await connect(app);
    contains(status(app), '账号或密码错误', 'wrong password');
    check(!connectedView(app), 'the task list stays hidden');
    wrong = false;
    await connect(app);
    contains(status(app), '连接成功', 'connected');
    contains(app.text('#agent-task-list'), 'TASK-ONE', 'task list');
  },
  async '创建任务和 Run；每次最多执行 5 步'() {
    const { app } = await openRun();
    contains(app.text('#agent-run-title'), 'Run #1', 'run is shown');
    await app.click('#agent-execute');
    contains(status(app), '本次执行 5 个', 'five steps');
    equal(app.cloud.find('/execute').length, 5, 'five requests');
    await app.type('#agent-task-title', 'NEW');
    await app.type('#agent-target-repository', 'a/b');
    await app.submit('#agent-create-task');
    contains(status(app), 'Task 已创建：t2', 'task is created');
    noErrors(app);
  },
  async '执行中途失败：说明原因，并显示已完成的步骤'() {
    const { app, agent } = await openRun();
    agent.failAfter = 2;
    await app.click('#agent-execute');
    contains(status(app), '上一个步骤仍在执行', 'explanation');
    contains(app.text('#agent-run-steps'), 'DONE-2', 'finished steps');
  },
  async '暂停和恢复'() {
    const { app } = await openRun();
    await app.click('#agent-pause');
    contains(status(app), '已暂停', 'paused');
    check(app.$('#agent-execute').hidden && !app.$('#agent-resume').hidden, 'only resume is offered');
    await app.click('#agent-resume');
    contains(status(app), '已恢复', 'resumed');
    check(!app.$('#agent-execute').hidden, 'execute is offered again');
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
  }
};
