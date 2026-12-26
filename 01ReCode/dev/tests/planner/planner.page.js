import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { localMinute, planState } from '../shared/data.js';

function catchNotifications(app) {
  const shown = [];
  app.page.Notification = class { constructor(title, { body }) { shown.push(body); } close() {} };
  app.page.Notification.permission = 'granted';
  return shown;
}
const oneMinuteLater = app => app.page.testing.minuteTimers.forEach(callback => callback());

export const tests = {
  async '到期提醒：检查全部分区，每个计划只提醒一次'() {
    const dueAt = localMinute(-1);
    const app = await openApp({ storage: {
      'personal-planner:v1': planState('a', 'PLAN-A', { dueAt }),
      'personal-work:v1': planState('b', 'WORK-B', { dueAt }),
      'personal-memo:v1': planState('c', 'MEMO-LATER', { dueAt: localMinute(60) })
    } });
    const shown = catchNotifications(app);
    oneMinuteLater(app);
    equal(shown.length, 2, 'two reminders');
    contains(shown.join(), 'PLAN-A', 'reminder of the open partition');
    contains(shown.join(), 'WORK-B', 'reminder of another partition');
    oneMinuteLater(app);
    equal(shown.length, 2, 'no reminder is repeated');
    for (const key of ['personal-planner:v1', 'personal-work:v1']) {
      equal(JSON.parse(localStorage.getItem(key)).plans[0].notifiedFor, dueAt, key + ' is marked');
    }
    noErrors(app);
  },
  async '无法识别的分区数据保持原样'() {
    const app = await openApp({ storage: { 'personal-planner:v1': planState('a', 'PLAN-A'), 'personal-work:v1': '{broken' } });
    catchNotifications(app);
    oneMinuteLater(app);
    equal(localStorage.getItem('personal-work:v1'), '{broken', 'the original text is kept');
    check(!app.errors.length, 'no script errors', app.errors);
  }
};
