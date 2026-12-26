// Language, phone width and switching to other areas.
import { check, contains, equal, noErrors } from '../shared/check.js';
import { connectedView, createTask, openAgent, openRun, status } from './agent-helpers.js';

const fits = element => element.scrollWidth <= element.clientWidth;

export const tests = {
  async '切换到英文或日文时，窗口保持中文，任务内容不被翻译'() {
    const { app } = await openRun();
    await createTask(app, { title: '计划', repository: 'a/b' });
    for (const code of ['en', 'ja', 'zh']) {
      await app.language(code);
      equal(app.text('.agent-task-item strong'), '计划', 'user content in ' + code);
      equal(app.text('#agent-pause'), '暂停', 'button in ' + code);
      contains(app.text('#agent-workspace-dialog'), '执行报告', 'heading in ' + code);
    }
    noErrors(app);
  },
  async '手机宽度下不需要左右滚动'() {
    const { app } = await openAgent({ width: 360 });
    await createTask(app, { title: 'T'.repeat(150), repository: 'owner-' + 'o'.repeat(60) + '/' + 'r'.repeat(80) });
    await app.click('[data-agent-run]');
    await app.click('#agent-execute');
    const dialog = app.$('#agent-workspace-dialog');
    check(app.visible('#agent-run-title'), 'the run is visible');
    check(fits(dialog), 'the dialog fits', dialog.scrollWidth + ' > ' + dialog.clientWidth);
    check(fits(app.doc.documentElement), 'the page fits', app.doc.documentElement.scrollWidth);
  },
  async '切换管理模块时关闭并断开，需要重新输入密码'() {
    const { app } = await openAgent();
    await app.click('#admin-module-data');
    await app.click('#admin-module-agent');
    await app.click('#open-agent-workspace');
    contains(status(app), '已断开连接', 'disconnected');
    check(!connectedView(app), 'sign-in is needed again');
    equal(app.$('#agent-password').value, '', 'password is cleared');
    noErrors(app);
  },
  async '切换工作区后再回来，窗口仍能使用'() {
    const { app } = await openRun();
    for (const workspace of ['company', 'language', 'ai', 'plan']) app.page.PlannerWorkspace.set(workspace);
    await app.click('#agent-pause');
    contains(status(app), '已暂停', 'still works');
    noErrors(app);
  }
};
