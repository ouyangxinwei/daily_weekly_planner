// The eight analysis pages with one fixed set of records. Run as a part of company.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { day } from '../shared/data.js';
import { offline } from '../shared/fake-cloud.js';
import { customer, followup, numbers, openCompany, press, project, showTab, task, titles, transaction } from './company-helpers.js';

const now = new Date().toISOString();
// A: active project with work to do. B: finished project. C: no project and no contact for a long time.
const RECORDS = () => [
  customer('A'), customer('B'), customer('C', { created_at: '2026-01-05T03:00:00Z', updated_at: '2026-01-05T03:00:00Z' }),
  project('P', 'A', { created_at: now, record_date: day(-10), due_date: day(10), data: { progress_percent: 20 } }),
  project('LATE', 'A', { created_at: now, status: 'on_hold', record_date: day(-20), due_date: day(-1), data: { progress_percent: 60 } }),
  project('DONE', 'B', { created_at: now, status: 'completed', data: { progress_percent: 100 } }),
  task('T late', 'P', { created_at: now, due_date: day(-1) }), task('T today', 'P', { created_at: now, due_date: day(), status: 'blocked' }),
  task('T soon', 'P', { created_at: now, due_date: day(6) }), task('T none', 'P', { created_at: now }), task('T done', 'P', { created_at: now, status: 'completed' }),
  followup('F late', 'A', { record_date: now, data: { customer_id: 'id-A', next_follow_up_date: day(-2) } }),
  followup('F none', 'B', { record_date: now, data: { customer_id: 'id-B' } }),
  transaction('IN', '300', { record_date: day(), data: { customer_id: 'id-A', project_id: 'id-P' } }),
  transaction('IN2', '100', { record_date: day(), data: { customer_id: 'id-B' } }),
  transaction('OUT', '50', { direction: 'expense', record_date: day() })
];
const LIST = '#cw-business-list';
const TABS = {
  overview: 'cw-overview', todos: 'cw-todo', projectCustomerOverview: 'cw-pc', businessTrends: 'cw-trends',
  decisionCenter: 'cw-decision', contributionAnalysis: 'cw-contribution', customerHealth: 'cw-customer-health', deliveryAnalysis: 'cw-delivery'
};

export const tests = {
  async '业务总览：数字正确，点击后打开对应的列表'() {
    const app = await openCompany(RECORDS(), 'overview');
    equal(numbers(app, '#cw-overview-kpis'), { 客户总数: '3', 进行中项目: '1', 未完成任务: '4', 待处理跟进: '2' }, 'totals');
    equal(numbers(app, '#cw-overview-attention'), { 逾期任务: '1', 今日到期: '1', '未来 7 天到期': '2', 逾期待跟进: '1' }, 'attention');
    await press(app, '#cw-overview-attention', '未来 7 天到期');
    equal(titles(app, LIST).sort(), ['T soon', 'T today'], 'the list has the same tasks');
    await showTab(app, 'overview');
    await press(app, '#cw-overview-kpis', '进行中项目');
    equal(titles(app, LIST), ['P'], 'active projects');
    noErrors(app);
  },
  async '待办中心：按日期分组，点击后打开编辑'() {
    const app = await openCompany(RECORDS(), 'todos');
    const groups = app.$$('.cw-todo-group').map(node => [node.querySelector('h4').textContent, ...[...node.querySelectorAll('.cw-todo-item-main strong')].map(item => item.textContent)]);
    equal(groups, [['逾期任务', 'T late'], ['今日任务', 'T today'], ['未来 7 天任务', 'T soon'], ['未设置截止日期的任务', 'T none'], ['待处理跟进', 'F late', 'F none']], 'groups');
    contains(app.text('#cw-todo-sections'), '所属项目: P', 'project name');
    await press(app, '#cw-todo-sections', 'T soon');
    equal([app.$('#cw-business-editor').open, app.$('#cw-biz-title').value], [true, 'T soon'], 'editor');
    noErrors(app);
  },
  async '项目与客户：状态分布、平均进度和客户的项目数'() {
    const app = await openCompany(RECORDS(), 'projectCustomerOverview');
    const totals = numbers(app, '#cw-pc-kpis');
    equal([totals.平均项目进度, totals.已完成项目, totals.逾期项目, totals.已有项目的客户, totals.任务完成情况], ['60%', '1', '1', '2/3', '1/5'], 'totals');
    equal(numbers(app, '#cw-pc-status'), { 计划中: '0', 进行中: '1', 暂缓: '1', 已完成: '1', 已取消: '0' }, 'status');
    const first = app.$('#cw-pc-customers > *').textContent;
    contains(first, 'A项目: 2 · 进行中项目: 1 · 关联跟进: 1', 'the customer row counts projects');
    await press(app, '#cw-pc-kpis', '逾期项目');
    equal(titles(app, LIST), ['LATE'], 'overdue projects');
    noErrors(app);
  },
  async '趋势：按月和按周统计新增、完成和跟进'() {
    const app = await openCompany(RECORDS());
    app.server.statusHistory.push(
      { record_type: 'project', old_status: 'active', new_status: 'completed', changed_at: now },
      { record_type: 'task', old_status: 'todo', new_status: 'completed', changed_at: now },
      { record_type: 'task', old_status: 'todo', new_status: 'blocked', changed_at: now }
    );
    await showTab(app, 'businessTrends');
    const expected = { '项目趋势 · 新增': '3', '项目趋势 · 完成': '1', '任务趋势 · 新增': '5', '任务趋势 · 完成': '1', 跟进记录: '2' };
    equal(numbers(app, '#cw-trends-kpis'), expected, 'this month');
    equal(app.$('#cw-trends-projects').childElementCount, 6, '6 months');
    await app.click('#cw-trends-week');
    equal(numbers(app, '#cw-trends-kpis'), expected, 'this week');
    equal([app.$('#cw-trends-projects').childElementCount, app.$('#cw-trends-week').getAttribute('aria-pressed')], [8, 'true'], '8 weeks');
    noErrors(app);
  },
  async '决策台：指标、收支、行动建议和近期活动'() {
    const app = await openCompany(RECORDS());
    app.server.activity.push({ record_id: 'id-F none', record_type: 'follow_up', title: 'F none', event_type: 'updated', changed_fields: ['due_date'], occurred_at: now });
    await showTab(app, 'decisionCenter');
    equal(numbers(app, '#cw-decision-kpis'), { 客户: '3', 进行中项目: '1', 未完成任务: '4', 待处理跟进: '2', 交易记录: '3' }, 'totals');
    contains(app.text('#cw-decision-finance'), 'JPY已完成收入400已完成支出50收支净额350', 'amounts');
    const actions = Object.fromEntries(app.$$('.cw-decision-action').map(node => [node.querySelector('strong').textContent, node.querySelector('.cw-decision-action-count').textContent]));
    equal(actions, { 逾期任务: '1', 逾期项目: '1', 逾期待跟进: '1', 受阻任务: '1', 今日到期任务: '1', '未来 7 天到期任务': '1', 尚未安排下次日期的待跟进: '1' }, 'actions');
    contains(app.text('#cw-decision-activity'), 'F none · 跟进记录修改了记录 · 截止日期', 'activity');
    await press(app, '#cw-decision-actions', 'LATE');
    equal(app.text('#cw-project-details-title'), 'LATE', 'opens the project');
    noErrors(app);
  },
  async '收支贡献：按客户和项目分别统计，未关联的单独列出'() {
    const app = await openCompany(RECORDS(), 'contributionAnalysis');
    equal(numbers(app, '#cw-contribution-summary'), { 已完成收入: '400', 已完成支出: '50', 收支净额: '350', '预计收入 / 支出': '0 / 0' }, 'totals');
    const shares = id => app.$$(id + ' article').map(node => [node.querySelector('button').textContent, node.querySelector('small').textContent]);
    equal(shares('#cw-contribution-customers'), [['A', '收入占比: 75.00% · 交易笔数: 1'], ['B', '收入占比: 25.00% · 交易笔数: 1']], 'customers');
    equal(shares('#cw-contribution-projects'), [['P', '收入占比: 75.00% · 交易笔数: 1']], 'projects');
    contains(app.text('#cw-contribution-unassigned'), '1 · 交易笔数', 'unassigned');
    await app.type('#cw-contribution-currency', 'USD', 'change');
    contains(app.text('#cw-contribution-customers'), '没有已关联交易', 'USD');
    noErrors(app);
  },
  async '客户健康度：按紧急程度排列，并说明原因'() {
    const app = await openCompany(RECORDS(), 'customerHealth');
    const rows = app.$$('.cw-customer-health-card').map(node => [node.querySelector('button').textContent, node.querySelector('.cw-customer-health-priority').textContent, node.querySelector('li').textContent]);
    equal(rows, [['A', '紧急', '存在逾期待跟进 · 1'], ['B', '需要关注', '待跟进记录未设置下次日期 · 1'], ['C', '机会提示', '暂无跟进历史']], 'customers');
    await press(app, '#cw-customer-health-list', 'C');
    equal(titles(app, '#cw-customer-list'), ['C'], 'opens the customer');
    noErrors(app);
  },
  async '交付分析：超期和高风险在前，说明缺少的日期'() {
    const app = await openCompany([...RECORDS(), project('NO DATES', 'A')], 'deliveryAnalysis');
    equal(numbers(app, '#cw-delivery-kpis'), { 项目总数: '4', 符合计划: '0', 进度落后: '2', 已超期: '1', 日期待补充: '1' }, 'totals');
    const rows = app.$$('.cw-delivery-card').map(node => [node.querySelector('button').textContent, node.querySelector('.cw-delivery-badge').textContent]);
    equal(rows, [['LATE', '已超出预计完成日期'], ['P', '高风险'], ['NO DATES', '计划日期不完整'], ['DONE', '已完成']], 'projects');
    contains(app.text('#cw-delivery-list'), '进度偏差: -30 pp', 'difference');
    noErrors(app);
  },
  async '每个分析页面：读取失败时提示并清空，刷新后恢复'() {
    const app = await openCompany(RECORDS());
    let broken = false;
    app.cloud.on('record_type=project', () => broken && offline());
    for (const [tab, prefix] of Object.entries(TABS)) {
      broken = true;
      app.page.CompanyBusiness.invalidateRelations();
      await showTab(app, tab);
      check(app.$('#' + prefix + '-feedback').classList.contains('error') && app.text('#' + prefix + '-feedback'), tab + ' shows the failure');
      broken = false;
      await app.click('#' + prefix + '-refresh');
      await wait(200);
      equal([app.text('#' + prefix + '-feedback'), app.$('#' + prefix + '-refresh').disabled], ['', false], tab + ' again');
    }
  }
};
