// Tasks, runs, their steps and the report.
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import {
  API, createTask, openAgent, openRun, posts, runShown, status, isError
} from './agent-helpers.js';

const stepStatus = (app, index) => app.$$('.agent-step')[index].lastElementChild.textContent;

export const tests = {
  async '创建任务后出现在列表中'() {
    const { app } = await openAgent();
    await createTask(app, { title: 'TASK-TWO', repository: 'c/d' });
    contains(status(app), 'Task 已创建：t2', 'task is created');
    contains(app.text('#agent-task-list'), 'TASK-TWO', 'listed');
    equal(posts(app, API)[0].body, {
      title: 'TASK-TWO', description: '', task_type: 'repository_audit', target_repository: 'c/d',
      scope: { standard_repository: 'ouyangxinwei/oooo_Dev_Standard' }
    }, 'request');
    noErrors(app);
  },
  async '标准仓库留空时使用默认值，不发送空名称'() {
    const { app } = await openAgent();
    await createTask(app, { standard: '' });
    equal(posts(app, API)[0].body.scope, {}, 'the service uses its default');
  },
  async '创建 Run 后显示步骤'() {
    const { app } = await openRun();
    contains(app.text('#agent-run-title'), 'Run #1 · queued', 'run is shown');
    contains(app.text('#agent-run-steps'), 'TITLE-summarize', 'steps');
    contains(status(app), 'Run 已创建', 'message');
  },
  async '已有未结束的 Run 时再次创建：说明原因'() {
    const { app, service } = await openRun();
    await app.click('[data-agent-run]');
    contains(status(app), '该任务已有未结束的 Run', 'explanation');
    equal(service.tasks[0].runs.length, 1, 'only one run');
  },
  async '快速连点“创建 Run”只发一次请求'() {
    const { app } = await openAgent();
    const button = app.$('[data-agent-run]');
    button.click();
    button.click();
    await app.click('#agent-status');
    equal(posts(app, '/runs').length, 1, 'one request');
  },
  async '每次最多执行 5 步；完成后显示报告'() {
    const { app } = await openRun();
    await app.click('#agent-execute');
    contains(status(app), '本次执行 5 个', 'five steps');
    equal(posts(app, '/execute').length, 5, 'five requests');
    contains(app.text('#agent-run-title'), 'completed', 'finished');
    contains(app.text('#agent-report'), 'REPORT-t1-run1', 'report');
    check(app.$('#agent-execute').hidden && app.$('#agent-pause').hidden, 'nothing left to do');
  },
  async '某一步失败时继续执行，并提示查看报告中的失败数量'() {
    const { app, service } = await openRun();
    service.failStep = 'inspect_code';
    await app.click('#agent-execute');
    contains(status(app), '1 个失败', 'failures are counted');
    equal(stepStatus(app, 1), 'failed', 'the failed step');
    contains(app.text('#agent-report'), 'REPORT-', 'report');
  },
  async '执行中途失败：说明原因，并显示已完成的步骤'() {
    const { app, service } = await openRun();
    service.stuckAfter = 2;
    await app.click('#agent-execute');
    contains(status(app), '上一个步骤仍在执行', 'explanation');
    equal(stepStatus(app, 1), 'completed', 'finished steps');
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
  async '暂停成功但读取 Run 失败：说明已经暂停'() {
    const { app } = await openRun();
    app.cloud.on('/agent/runs/', ({ method }) => (method === 'GET' ? offline() : undefined));
    await app.click('#agent-pause');
    contains(status(app), 'Run 已暂停', 'paused');
    contains(status(app), '刷新失败', 'the page is old');
  },
  async '“详情”显示最新的 Run'() {
    const { app } = await openRun();
    await app.click('#agent-close');
    await app.click('#open-agent-workspace');
    await app.type('#agent-password', 'agent-password');
    await app.click('#agent-connect');
    await app.click('[data-agent-detail]');
    contains(app.text('#agent-run-title'), 'Run #1', 'latest run');
  },
  async '没有 Run 的任务：不再显示其他任务的 Run'() {
    const { app } = await openRun();
    await createTask(app);
    await app.click('[data-agent-detail="t2"]');
    contains(status(app), '该任务尚无 Run', 'message');
    check(!runShown(app), 'the run of the other task is hidden');
  },
  async '服务返回的错误用中文说明'() {
    const { app } = await openAgent();
    let code = 'SOURCE_REVISION_UNAVAILABLE';
    app.cloud.on('/runs', () => json({ error: code }, 503));
    await app.click('[data-agent-run]');
    contains(status(app), '无法读取仓库', 'repository is not readable');
    code = 'VALIDATION_ERROR';
    await app.click('[data-agent-run]');
    contains(status(app), '输入内容不符合要求', 'bad input');
    check(isError(app), 'shown as an error');
  }
};
