import { openApp, until, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { day } from '../shared/data.js';
import { tests as analysisTests } from './company-analysis.page.js';
import { tests as listTests } from './company-lists.page.js';
import { tests as recordTests } from './company-records.page.js';
import { tests as sessionTests } from './company-session.page.js';

const CUSTOMERS = '/customers?';

async function openCompany(tab) {
  const app = await openApp();
  await app.click('#workspace-company');
  await until(() => app.$('[data-customer-id]'), 'the customer list');
  if (tab) await showTab(app, tab);
  return app;
}
async function showTab(app, tab) {
  app.page.CompanyBusiness.switchTab(tab);
  await wait(250);
}
const visibleButton = (app, label) => app.$$('button').find(button => button.offsetParent && button.textContent.trim() === label);
const lastChange = app => app.cloud.requests.filter(request => request.method === 'PATCH').at(-1)?.body;

export const tests = {
  async '加载中连续更改筛选，以最后的条件为准'() {
    const app = await openCompany();
    const before = app.cloud.find(CUSTOMERS).length;
    const held = app.cloud.hold(CUSTOMERS);
    await app.type('#cw-business-filter', 'trade', 'change');
    await held.reached;
    await app.type('#cw-status-filter', 'active', 'change');
    await app.type('#cw-business-filter', 'software', 'change');
    held.release();
    await wait(150);
    const requests = app.cloud.find(CUSTOMERS).slice(before);
    equal(requests.length, 2, 'the changes are read together');
    contains(requests.at(-1).url, /business_type=software.*status=active/, 'last filters');
    noErrors(app);
  },
  async '修改客户和跟进时，保留表单中没有的数据'() {
    const app = await openCompany();
    await app.click(app.button('[data-customer-id]', '编辑'));
    await app.type('#cw-notes', 'NOTE');
    await app.submit('#cw-editor-form');
    equal([lastChange(app)?.data.unknown_field, lastChange(app)?.data.notes], ['keep', 'NOTE'], 'customer');
    await showTab(app, 'followups');
    await app.click(visibleButton(app, '编辑'));
    await app.type('#cw-biz-notes', 'FOLLOW');
    app.$('#cw-biz-notes').closest('form').requestSubmit();
    await wait(150);
    equal([lastChange(app)?.data.unknown_field, lastChange(app)?.data.notes], ['keep', 'FOLLOW'], 'follow-up');
  },
  async '交付分析用开始日期和截止日期计算计划进度'() {
    const app = await openCompany('deliveryAnalysis');
    contains(app.text('#company-workspace-root'), '50%', 'half of the time has passed');
  },
  async '待办中心：“未来 7 天”含今天共 7 天'() {
    const app = await openCompany('todos');
    const todos = app.text('#cw-todo-sections');
    contains(todos, 'F-ONE', 'pending follow-up');
    check(!todos.includes('K-ONE'), 'a task due in 7 days is not included', todos);
  },
  async '新增交易的日期默认为今天'() {
    const app = await openCompany('transactions');
    await app.click('#cw-records-new');
    equal(app.$('#cw-rec-date').value, day(), 'date');
  },
  async '退出登录后不再显示业务记录，加载中的结果也不显示'() {
    const app = await openCompany('transactions');
    contains(app.text('#cw-records-list'), 'X-ONE', 'shown while signed in');
    const held = app.cloud.hold('record_type=transaction');
    await app.click('#cw-records-refresh');
    await held.reached;
    await app.signOut();
    held.release();
    await wait(150);
    check(!app.text('#cw-records-list').includes('X-ONE'), 'the list is empty', app.text('#cw-records-list'));
    noErrors(app);
  },
  ...listTests, ...recordTests, ...analysisTests, ...sessionTests
};
