// Customers, projects, tasks and follow-ups. Run as a part of company.page.js.
import { until, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { day } from '../shared/data.js';
import { offline } from '../shared/fake-cloud.js';
import { card, customer, failure, fillIn, followup, many, openCompany, press, project, saved, send, showTab, task, titles, transaction, writes } from './company-helpers.js';

const CUSTOMERS = '#cw-customer-list';
const LIST = '#cw-business-list';
const LISTS = [['projects', name => project(name, 'A')], ['tasks', name => task(name, 'P')], ['followups', name => followup(name, 'A')]];

export const tests = {
  async '客户：新增、修改、删除'() {
    const app = await openCompany([customer('A')]);
    await app.click('#cw-new');
    await fillIn(app, { 'cw-title': ' B ', 'cw-business-type': 'software', 'cw-status': 'prospect', 'cw-email': 'b@example.com' });
    await send(app, '#cw-editor-form');
    equal([saved(app, 'B')?.business_type, saved(app, 'B')?.status, saved(app, 'B')?.data.email], ['software', 'prospect', 'b@example.com'], 'saved');
    equal([titles(app, CUSTOMERS), app.$('#cw-editor').open, app.text('#cw-feedback')], [['B', 'A'], false, '客户已新增。'], 'shown');
    await press(app, card(app, CUSTOMERS, 'B'), '编辑');
    equal([app.$('#cw-title').value, app.$('#cw-email').value], ['B', 'b@example.com'], 'the editor shows the record');
    await fillIn(app, { 'cw-title': 'B2' });
    await send(app, '#cw-editor-form');
    app.answer = false;
    await press(app, card(app, CUSTOMERS, 'B2'), '删除');
    check(saved(app, 'B2'), 'kept when the question is answered with no');
    app.answer = true;
    await press(app, card(app, CUSTOMERS, 'B2'), '删除');
    contains(app.questions.at(-1), 'B2', 'the question names the customer');
    equal([titles(app, CUSTOMERS), app.text('#cw-feedback')], [['A'], '客户已删除。'], 'deleted');
    noErrors(app);
  },
  async '客户：内容不正确时不保存，并说明原因；保存失败时保留输入'() {
    const app = await openCompany([customer('A')]);
    await app.click('#cw-new');
    app.$('#cw-editor-form').noValidate = true; // reaches the checks of the module
    for (const [values, reason] of [
      [{ 'cw-title': ' ' }, '客户名称'], [{ 'cw-title': 'B', 'cw-email': 'b@' }, '电子邮箱'], [{ 'cw-email': '', 'cw-website': 'ftp://b' }, 'https://']
    ]) {
      await fillIn(app, values);
      await send(app, '#cw-editor-form');
      contains(app.text('#cw-form-error'), reason, 'reason');
    }
    equal(writes(app), [], 'nothing is sent');
    await fillIn(app, { 'cw-website': '' });
    app.cloud.on('/customers', ({ method }) => method === 'POST' && offline());
    await send(app, '#cw-editor-form');
    contains(app.text('#cw-form-error'), '无法连接', 'reason');
    equal([app.$('#cw-editor').open, app.$('#cw-title').value, app.$('#cw-save').disabled], [true, 'B', false], 'can be sent again');
  },
  async '客户：搜索、筛选和分页'() {
    const app = await openCompany([...many(45, number => customer('C' + number)), customer('OTHER', { status: 'inactive' })]);
    equal([titles(app, CUSTOMERS).length, app.text('#cw-total'), app.text('#cw-pagination span')], [20, '46', '1 / 3'], 'first page');
    equal([app.button('#cw-pagination', '上一页').disabled, app.button('#cw-pagination', '下一页').disabled], [true, false], 'buttons');
    await press(app, '#cw-pagination', '下一页');
    await press(app, '#cw-pagination', '下一页');
    equal([titles(app, CUSTOMERS).at(-1), app.button('#cw-pagination', '下一页').disabled], ['OTHER', true], 'last page');
    await app.type('#cw-search', 'c4');
    await send(app, '#cw-search-form');
    equal([titles(app, CUSTOMERS), app.text('#cw-pagination')], [['C40', 'C41', 'C42', 'C43', 'C44', 'C45'], ''], 'search starts at the first page');
    await app.type('#cw-status-filter', 'inactive', 'change');
    await wait(150);
    contains(app.text(CUSTOMERS), '没有找到符合条件的客户', 'nothing found');
  },
  async '删除仍被引用的客户和项目时被阻止，并显示原因'() {
    const app = await openCompany([customer('A'), project('P', 'A'), task('T', 'P')]);
    await press(app, card(app, CUSTOMERS, 'A'), '删除');
    contains(app.text('#cw-feedback'), '仍被其他业务记录关联', 'customer');
    await showTab(app, 'projects');
    await press(app, card(app, LIST, 'P'), '删除');
    contains(app.text('#cw-business-feedback'), '仍有关联', 'project');
    equal(app.server.records.length, 3, 'nothing is deleted');
  },
  async '项目：新增、修改、删除；开始日期保存在 record_date'() {
    const app = await openCompany([customer('A')], 'projects');
    await app.click('#cw-business-new');
    await until(() => app.$('#cw-business-editor').open, 'the editor');
    await fillIn(app, { 'cw-biz-title': 'P', 'cw-biz-customer': 'id-A', 'cw-biz-status': 'active', 'cw-biz-start': '2026-12-01', 'cw-biz-due': '2026-12-31', 'cw-biz-progress': '30' });
    await send(app, '#cw-business-form');
    const found = saved(app, 'P');
    equal([found?.parent_record_id, found?.business_type, found?.status, found?.record_date, found?.due_date], ['id-A', 'trade', 'active', '2026-12-01', '2026-12-31'], 'saved');
    equal([found.data.progress_mode, found.data.progress_percent], ['manual', 30], 'progress');
    contains(card(app, LIST, 'P').textContent, '30%', 'shown');
    await press(app, card(app, LIST, 'P'), '编辑');
    await fillIn(app, { 'cw-biz-title': 'P2' });
    await send(app, '#cw-business-form');
    equal([titles(app, LIST), saved(app, 'P2')?.record_date], [['P2'], '2026-12-01'], 'changed');
    await press(app, card(app, LIST, 'P2'), '删除');
    equal([app.server.records.length, app.visible(LIST + ' .cw-empty')], [1, true], 'deleted');
    noErrors(app);
  },
  async '项目进度：手动和自动切换时，手动填写的值单独保留'() {
    const app = await openCompany([customer('A'), project('P', 'A', { data: { progress_mode: 'manual', progress_percent: 40, manual_progress_percent: 40 } })], 'projects');
    await press(app, card(app, LIST, 'P'), '编辑');
    await fillIn(app, { 'cw-biz-progress-mode': 'auto' });
    check(app.$('#cw-biz-progress').disabled, 'the manual value cannot be changed in automatic mode');
    await send(app, '#cw-business-form');
    // The database calculates the progress in automatic mode.
    Object.assign(saved(app, 'P').data, { progress_percent: 50, progress_task_completed: 1, progress_task_total: 2 });
    await app.click('#cw-business-refresh');
    await wait(150);
    contains(card(app, LIST, 'P').textContent, /1\/2\s*50%/, 'automatic progress');
    await press(app, card(app, LIST, 'P'), '编辑');
    equal(app.$('#cw-biz-progress').value, '40', 'the manual value is remembered');
    await fillIn(app, { 'cw-biz-progress-mode': 'manual' });
    await send(app, '#cw-business-form');
    equal([saved(app, 'P').data.progress_mode, saved(app, 'P').data.progress_percent], ['manual', 40], 'manual again');
  },
  async '任务：必须选择项目；新增、修改、删除'() {
    const app = await openCompany([customer('A'), project('P', 'A')], 'tasks');
    await app.click('#cw-business-new');
    await until(() => app.$('#cw-business-editor').open, 'the editor');
    equal(app.$('#cw-biz-project').options[0].textContent, '选择项目', 'the empty choice asks for a project');
    await fillIn(app, { 'cw-biz-title': 'T' });
    await send(app, '#cw-business-form');
    contains(app.text('#cw-business-error'), '请选择所属项目', 'reason');
    await fillIn(app, { 'cw-biz-project': 'id-P', 'cw-biz-due': day(1) });
    await send(app, '#cw-business-form');
    equal([saved(app, 'T')?.parent_record_id, saved(app, 'T')?.status, saved(app, 'T')?.due_date], ['id-P', 'todo', day(1)], 'saved');
    await press(app, card(app, LIST, 'T'), '编辑');
    await fillIn(app, { 'cw-biz-status': 'completed' });
    await send(app, '#cw-business-form');
    contains(card(app, LIST, 'T').textContent, '已完成', 'changed');
    await press(app, card(app, LIST, 'T'), '删除');
    equal([titles(app, LIST), saved(app, 'T')], [[], undefined], 'deleted');
    noErrors(app);
  },
  async '跟进：关联项目时也记录客户；按本地时间保存；新增和删除'() {
    const app = await openCompany([customer('A'), customer('B'), project('P', 'A')], 'followups');
    await app.click('#cw-business-new');
    await until(() => app.$('#cw-business-editor').open, 'the editor');
    await fillIn(app, { 'cw-biz-title': 'F', 'cw-biz-customer': 'id-B' });
    equal(app.$('#cw-biz-project').options.length, 1, 'only projects of the customer');
    await fillIn(app, { 'cw-biz-customer': 'id-A', 'cw-biz-project': 'id-P', 'cw-biz-date': '2026-12-20T08:30', 'cw-biz-next': day(3) });
    await send(app, '#cw-business-form');
    const found = saved(app, 'F');
    equal([found?.parent_record_id, found?.related_record_ids, found?.data.customer_id, found?.data.project_id], ['id-P', ['id-A'], 'id-A', 'id-P'], 'relations');
    equal([found.record_date, found.data.next_follow_up_date], [new Date(2026, 11, 20, 8, 30).toISOString(), day(3)], 'dates');
    await press(app, card(app, LIST, 'F'), '编辑');
    equal(app.$('#cw-biz-date').value, '2026-12-20T08:30', 'the same time is shown again');
    await app.click('#cw-business-cancel');
    await press(app, card(app, LIST, 'F'), '删除');
    equal(saved(app, 'F'), undefined, 'deleted');
    noErrors(app);
  },
  async '项目、任务、跟进：搜索、状态和日期筛选'() {
    const app = await openCompany([
      customer('A'), project('P late', 'A', { due_date: day(-1) }), project('P done', 'A', { status: 'completed', due_date: day(-1) }),
      task('T late', 'P late', { due_date: day(-1) }), task('T soon', 'P done', { due_date: day(6) }), task('T none', 'P done', { status: 'completed' }),
      followup('F late', 'A', { data: { next_follow_up_date: day(-1) } }), followup('F next', 'A', { data: { next_follow_up_date: day(1) } })
    ], 'projects');
    const filter = async (selector, value) => { await app.type(selector, value, 'change'); await wait(150); return titles(app, LIST); };
    const search = async text => { await app.type('#cw-business-query', text); await send(app, '#cw-business-search'); return titles(app, LIST); };
    equal(await filter('#cw-business-due-filter', 'overdue'), ['P late'], 'overdue projects');
    await filter('#cw-business-due-filter', '');
    equal(await search('DONE'), ['P done'], 'project search');
    await showTab(app, 'tasks');
    equal(await filter('#cw-business-status', '__open__'), ['T late', 'T soon'], 'open tasks');
    equal(await filter('#cw-business-due-filter', 'next7'), ['T soon'], 'next 7 days');
    await filter('#cw-business-status', '');
    equal(await filter('#cw-business-due-filter', 'none'), ['T none'], 'without a date');
    await filter('#cw-business-due-filter', '');
    equal(await filter('#cw-business-project-filter', 'id-P late'), ['T late'], 'by project');
    await showTab(app, 'followups');
    equal(await filter('#cw-business-due-filter', 'overdue'), ['F late'], 'overdue follow-ups');
  },
  async '有筛选条件而没有结果时，说明是筛选造成的'() {
    const app = await openCompany([customer('A'), project('P', 'A'), task('T', 'P'), followup('F', 'A')]);
    for (const [tab] of LISTS) {
      await showTab(app, tab);
      await app.type('#cw-business-query', 'missing');
      await send(app, '#cw-business-search');
      contains(app.text(LIST), '没有符合当前筛选条件', tab);
    }
  },
  async '项目、任务、跟进：分页；删除最后一页的唯一一条后显示前一页'() {
    for (const [tab, create] of LISTS) {
      const app = await openCompany([customer('A'), project('P', 'A'), ...many(tab === 'projects' ? 20 : 21, number => create('N' + number))], tab);
      equal([titles(app, LIST).length, app.text('#cw-business-pagination span')], [20, '1 / 2'], tab + ' first page');
      await press(app, '#cw-business-pagination', '下一页');
      const [last, ...others] = titles(app, LIST);
      equal([others.length, app.button('#cw-business-pagination', '下一页').disabled], [0, true], tab + ' last page');
      await press(app, card(app, LIST, last), '删除');
      equal(titles(app, LIST).length, 20, tab + ' after deleting');
    }
  },
  async '相互跳转：从客户、项目、任务和交易打开关联记录'() {
    const app = await openCompany([
      customer('A'), customer('B'), project('P', 'A'), project('Q', 'B'), task('T', 'P'), task('U', 'Q'),
      followup('F', 'P', { related_record_ids: ['id-A'], data: { customer_id: 'id-A', project_id: 'id-P' } }),
      transaction('X', '5', { data: { customer_id: 'id-A', project_id: 'id-P' } })
    ]);
    await showTab(app, 'transactions'); // before any other list has been opened
    await press(app, card(app, '#cw-records-list', 'X'), 'P');
    equal([app.text('#cw-project-details-title'), app.text('#cw-project-details-customer')], ['P', 'A'], 'project of a transaction');
    contains(app.text('#cw-project-related-tasks'), 'T', 'related tasks');
    await app.click('#cw-project-details-tasks');
    await wait(150);
    equal(titles(app, LIST), ['T'], 'tasks of the project');
    await press(app, '#cw-business-relation-context', '清除关联筛选');
    equal(titles(app, LIST).length, 2, 'all tasks');
    await press(app, card(app, LIST, 'U'), '查看项目');
    await app.click('#cw-project-details-customer-action');
    await wait(150);
    equal(titles(app, CUSTOMERS), ['B'], 'customer of the project');
    await showTab(app, 'customers');
    await press(app, card(app, CUSTOMERS, 'A'), '查看项目');
    equal(titles(app, LIST), ['P'], 'projects of the customer');
    await showTab(app, 'customers');
    await press(app, card(app, CUSTOMERS, 'A'), '查看跟进');
    equal(titles(app, LIST), ['F'], 'follow-ups of the customer');
    await showTab(app, 'customers');
    await app.click('[data-related-record-id="id-T"]');
    await until(() => app.$('#cw-business-editor').open, 'the editor');
    equal(app.$('#cw-biz-title').value, 'T', 'task of the customer card');
    noErrors(app);
  },
  async '客户卡片：关联任务显示状态名称，不显示内部代码'() {
    const app = await openCompany([customer('A'), project('P', 'A'), task('T', 'P', { status: 'in_progress' })]);
    equal(app.text('[data-related-record-id="id-T"]'), 'T · 进行中', 'task');
  },
  async '活动历史：显示操作、状态变化和修改的字段'() {
    const app = await openCompany([customer('A'), project('P', 'A')], 'projects');
    app.server.activity.push(
      { record_id: 'id-P', event_type: 'status_changed', old_status: 'planned', new_status: 'active', occurred_at: '2026-12-20T00:00:00Z' },
      { record_id: 'id-P', event_type: 'updated', changed_fields: ['title', 'data.notes'], occurred_at: '2026-12-19T00:00:00Z' }
    );
    await press(app, card(app, LIST, 'P'), '活动历史');
    const history = app.text('#cw-status-history-list');
    contains(history, '计划中 → 进行中', 'status');
    contains(history, '标题 · 备注', 'fields');
  },
  async '打开编辑窗口期间切换标签，不会用另一种表单打开'() {
    const app = await openCompany([customer('A'), project('P', 'A'), task('T', 'P')], 'projects');
    app.page.CompanyBusiness.invalidateRelations();
    const held = app.cloud.hold('/customers?');
    app.button(LIST, '编辑').click();
    await held.reached;
    app.$('[data-tab="tasks"]').click();
    held.release();
    await wait(300);
    check(!app.$('#cw-business-editor').open, 'no editor', app.text('#cw-business-fields'));
  },
  async '超过请求限制时提示；数据不完整时不显示统计'() {
    const app = await openCompany([customer('A'), project('P', 'A')], 'projects');
    app.cloud.on('/company-api/', () => failure('RATE_LIMITED', 429));
    await app.click('#cw-business-refresh');
    await wait(150);
    contains(app.text('#cw-business-feedback'), '请求过于频繁', 'list');
    await showTab(app, 'customers');
    contains(app.text('#cw-feedback'), '请求过于频繁', 'customers');
    app.cloud.on('record_type=project', () => new Response(JSON.stringify({ data: { items: [], total: 3 } })));
    app.cloud.on('record_type=customer', () => new Response(JSON.stringify({ data: { items: [], total: 0 } })));
    app.page.CompanyBusiness.invalidateRelations();
    await showTab(app, 'deliveryAnalysis');
    contains(app.text('#cw-delivery-feedback'), '数据未能完整读取', 'analysis');
    equal(app.$('#cw-delivery-kpis').childElementCount, 0, 'no numbers');
  }
};
