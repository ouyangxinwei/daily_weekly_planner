import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { localMinute } from '../shared/data.js';
import { tests as dataTests } from './planner-data.page.js';
import {
  inTrash, KEYS, MODULES, notice, openPlanner, partition, plan, quickAdd, savePlan, stored, storedTitles, task, taskButton, titles, undo
} from './planner-helpers.js';

function catchNotifications(app) {
  const shown = [];
  app.page.Notification = class { constructor(title, { body }) { shown.push(body); } close() {} };
  app.page.Notification.permission = 'granted';
  return shown;
}
const oneMinuteLater = app => app.page.testing.minuteTimers.forEach(callback => callback());
const isDone = (app, title) => task(app, title).classList.contains('done');
const formTitle = app => app.$('#plan-title').value;

export const tests = {
  // ---------- Plans ----------
  async '七个分区：添加、完成、归档、删除都可以撤销或恢复，只改变本分区'() {
    const app = await openPlanner();
    for (const module of MODULES) {
      await app.click('#module-' + module);
      const others = () => MODULES.filter(name => name !== module).map(name => localStorage.getItem(KEYS[name]));
      const before = others();
      await quickAdd(app, 'ONE');
      equal([titles(app), storedTitles(module)], [['ONE'], ['ONE']], module + ': added');
      await app.click('#task-list .check');
      check(isDone(app, 'ONE'), module + ': completed');
      await undo(app);
      check(!isDone(app, 'ONE'), module + ': completion undone');
      await app.click(taskButton(app, 'ONE', '归档'));
      equal(titles(app), [], module + ': archived');
      await app.click('#open-archive');
      await app.click('#archive-list button');
      await app.click('#archive-done');
      equal(titles(app), ['ONE'], module + ': back from the archive');
      await app.click(taskButton(app, 'ONE', '删除'));
      equal([titles(app), app.text('#trash-count')], [[], '1'], module + ': in the trash');
      await app.click('#open-trash');
      await app.click('#trash-list button');
      await app.click('#trash-done');
      equal([titles(app), app.text('#trash-count')], [['ONE'], '0'], module + ': restored');
      equal(others(), before, module + ': the other partitions are unchanged');
    }
    noErrors(app);
  },
  async '新建和编辑：保存全部内容；名称为空时说明原因'() {
    const app = await openPlanner({ plan: partition([]) });
    await app.click('#new-plan');
    check(app.$('#plan-move-field').hidden, 'a new plan cannot be moved');
    await savePlan(app);
    contains(app.text('#title-error'), '请填写计划名称', 'empty name');
    await app.type('#plan-title', ' WEEK ');
    await app.type('#plan-note', 'NOTE');
    await app.type('#plan-period', 'weekly');
    await app.type('#plan-reference-url', 'example.com/a');
    await app.type('#plan-due-at', '2027-01-05T09:30');
    await app.click('.priority-choice[data-priority="4"]');
    await savePlan(app);
    const [saved] = stored('plan').plans;
    equal([saved.title, saved.note, saved.period, saved.referenceUrl, saved.dueAt, saved.priority], ['WEEK', 'NOTE', 'weekly', 'example.com/a', '2027-01-05T09:30', 4], 'saved');
    equal([titles(app), app.$('#tab-weekly').getAttribute('aria-selected')], [['WEEK'], 'true'], 'its tab is opened');
    equal(app.$('.task-reference a').href, 'https://example.com/a', 'link');

    await app.click(taskButton(app, 'WEEK', '编辑'));
    equal([formTitle(app), app.$('#plan-note').value, app.$('#plan-due-at').value], ['WEEK', 'NOTE', '2027-01-05T09:30'], 'form is filled');
    await app.type('#plan-title', 'DAY');
    await app.type('#plan-period', 'daily');
    await savePlan(app);
    equal([titles(app), stored('plan').plans.length, stored('plan').plans[0].id], [['DAY'], 1, saved.id], 'the same plan is changed');
    await undo(app);
    equal(storedTitles('plan'), ['WEEK'], 'undone');
    noErrors(app);
  },
  async '快速添加的名称在重新打开后仍然完整'() {
    const app = await openPlanner();
    const longest = 'x'.repeat(app.$('#quick-add-title').maxLength);
    await quickAdd(app, longest);
    const again = await openPlanner({ plan: stored('plan') });
    equal(titles(again)[0].length, longest.length, 'length');
  },
  async '工作：状态和完成勾选互相联动'() {
    const app = await openPlanner({ work: partition([plan('JOB')]) }, { module: 'work' });
    const status = () => app.$('.work-status').value;
    await app.click('#task-list .check');
    equal(status(), '已完成', 'checked');
    await app.click('#task-list .check');
    equal(status(), '进行中', 'unchecked');
    await app.type('.work-status', '已完成', 'change');
    check(isDone(app, 'JOB'), 'completed by the status');
    await app.click(taskButton(app, 'JOB', '编辑'));
    await app.type('#plan-status', '待处理');
    await savePlan(app);
    equal([status(), isDone(app, 'JOB')], ['待处理', false], 'changed in the form');
  },
  async '启动时清理：上个周期的随机计划，30 天前的回收站内容'() {
    const app = await openPlanner({ plan: partition([
      plan('OLD RANDOM', { period: 'daily_random', cycleId: '2026-01-01' }), plan('KEEP')
    ], { trash: [inTrash(plan('OLD TRASH'), 31), inTrash(plan('NEW TRASH'), 29)] }) });
    equal(storedTitles('plan'), ['KEEP'], 'plans');
    equal(stored('plan').trash.map(item => item.plan.title), ['NEW TRASH'], 'trash');
    equal(app.text('#trash-count'), '1', 'count');
  },

  // ---------- Trash and clearing ----------
  async '清空：针对整个标签，不受筛选影响；取消时不变'() {
    const app = await openPlanner({ plan: partition([plan('A'), plan('B', { category: '未分类' }), plan('W', { period: 'weekly' })]) });
    await app.click(task(app, 'A').querySelector('.check'));
    await app.type('#category-filter', '未分类', 'change');
    equal(titles(app), ['B'], 'filtered');
    app.answer = false;
    await app.click('#clear-period');
    equal(storedTitles('plan').length, 3, 'cancelled');
    app.answer = true;
    await app.click('#clear-completed');
    equal(storedTitles('plan'), ['B', 'W'], 'completed plans of the tab');
    await app.click('#clear-period');
    equal(storedTitles('plan'), ['W'], 'all plans of the tab');
    await undo(app);
    equal(storedTitles('plan'), ['B', 'W'], 'undone');
  },
  async '回收站：批量恢复、批量永久删除、清空；永久删除前先确认'() {
    const app = await openPlanner({ plan: partition([], { trash: ['A', 'B', 'C', 'D'].map(title => inTrash(plan(title))) }) });
    const left = () => stored('plan').trash.map(item => item.plan.title);
    const choose = index => app.click(app.$$('#trash-list input')[index]);
    await app.click('#open-trash');
    await app.click('#trash-restore-selected');
    contains(notice(app), '请先选择', 'nothing chosen');
    await choose(0);
    await choose(2);
    await app.click('#trash-restore-selected');
    equal([titles(app).sort(), left()], [['A', 'C'], ['B', 'D']], 'restored');
    await choose(0);
    app.answer = false;
    await app.click('#trash-delete-selected');
    equal(left(), ['B', 'D'], 'cancelled');
    app.answer = true;
    await app.click('#trash-delete-selected');
    equal(left(), ['D'], 'deleted');
    await app.click('#trash-empty');
    equal(left(), [], 'emptied');
  },
  async '确认删除时，用户填写的标题保持原样'() {
    const app = await openPlanner({ work: partition([plan('整理旅行计划')]) }, { module: 'work' });
    await app.click(taskButton(app, '整理旅行计划', '删除'));
    contains(app.questions.at(-1), '整理旅行计划', 'question');
  },

  // ---------- Categories ----------
  async '分类：新增、改名、删除；使用中的分类先转移计划'() {
    const app = await openPlanner({ plan: partition([plan('A')], { trash: [inTrash(plan('T'))] }) });
    const row = name => app.$$('.category-manage-row').find(node => node.querySelector('.category-manage-name').textContent === name);
    const press = (name, label) => app.click([...row(name).querySelectorAll('button')].find(button => button.textContent === label));
    const saveName = async name => { await app.type('#category-name', name); await app.submit('#category-form'); };
    await app.click('#manage-categories');
    await saveName('NEW');
    await saveName('new');
    contains(app.text('#category-error'), '分类名称已存在', 'duplicate');
    equal(stored('plan').categories, ['其他', '未分类', 'NEW'], 'added once');
    await press('其他', '编辑');
    await saveName('RENAMED');
    const uses = () => [stored('plan').plans[0].category, stored('plan').trash[0].plan.category];
    equal(uses(), ['RENAMED', 'RENAMED'], 'plans and trash follow the new name');
    check([...row('未分类').querySelectorAll('button')].every(button => button.disabled), 'the fixed category is locked');
    await press('NEW', '删除');
    equal(stored('plan').categories, ['RENAMED', '未分类'], 'an unused category is deleted');
    await press('RENAMED', '删除');
    equal(app.text('#category-delete-count'), '2', 'uses, with the trash');
    await app.type('#category-delete-target', '未分类');
    await app.click('#category-delete-confirm');
    equal([stored('plan').categories, uses()], [['未分类'], ['未分类', '未分类']], 'transferred');
    noErrors(app);
  },

  // ---------- List ----------
  async '列表：排序、分页、进度'() {
    const plans = [plan('B', { priority: 5 }), plan('A'), ...Array.from({ length: 10 }, (_, index) => plan('N' + index, { priority: 2 }))];
    const app = await openPlanner({ plan: partition(plans) });
    equal([titles(app).length, titles(app)[0], app.text('.pagination-info')], [10, 'B', '第 1–10 条，共 12 条'], 'first page, by priority');
    await app.click('.pagination-next');
    equal(titles(app), ['N9', 'A'], 'second page');
    await app.click(task(app, 'A').querySelector('.check'));
    equal([app.text('#progress-count'), app.$('#progress-fill').style.width], ['1 / 12 完成', '8%'], 'progress');
    await app.type('#sort-order', 'title', 'change');
    equal(titles(app)[0], 'A', 'by name, from the first page');
    await app.type('#sort-order', 'created-desc', 'change');
    equal(titles(app)[0], 'N9', 'newest');
    equal(localStorage.getItem('personal-planner:sort-mode:v1'), 'created-desc', 'the order is remembered');
  },
  async '全局搜索：跳到第一条结果，包括其他分区和备注；没有结果时说明'() {
    const app = await openPlanner({
      plan: partition([plan('YEAR', { period: 'yearly', note: 'needle' })]), future: partition([plan('LATER', { note: 'only here' })])
    });
    const search = async text => { await app.type('#search-input', text); await app.click('#global-search-button'); };
    await search('NEEDLE');
    equal([titles(app), app.$('#tab-yearly').getAttribute('aria-selected')], [['YEAR'], 'true'], 'another period');
    await search('only here');
    equal([titles(app), app.$('#module-future').getAttribute('aria-pressed')], [['LATER'], 'true'], 'another partition');
    await search('nowhere');
    contains(notice(app), '没有找到', 'no result');
    await search('');
    contains(notice(app), '请输入', 'empty search');
  },
  async '星级统计：显示未完成的数量，点击后跳到对应计划'() {
    const app = await openPlanner({ plan: partition([plan('LOW'), plan('HIGH', { priority: 5, period: 'monthly' })]) });
    const [five, four] = app.$$('.star-summary-item');
    contains(five.textContent, '15 星50%', 'five stars');
    check(four.disabled, 'no four-star plan');
    await app.click(five);
    equal([titles(app), app.$('#tab-monthly').getAttribute('aria-selected')], [['HIGH'], 'true'], 'jump');
  },
  async '空列表：区分“没有内容”和“没有符合条件的内容”'() {
    const app = await openPlanner({ plan: partition([plan('A')]) });
    await app.type('#category-filter', '未分类', 'change');
    contains(app.text('#empty-message'), '没有找到符合条件的计划', 'filtered');
    await app.click('#tab-yearly');
    contains(app.text('#empty-message'), '这个周期还没有计划', 'empty period');
  },

  // ---------- Partitions, language and other windows ----------
  async '切换分区：文字、标签和表单随分区改变；重新打开时回到上次的分区'() {
    const app = await openPlanner({ memo: partition([plan('FROM PLAN', { memoSourceModule: 'plan', memoSourcePeriod: 'weekly' })]) });
    equal([app.doc.title, app.visible('#period-tabs')], ['慢慢计划', true], 'plan');
    await app.click('#module-work');
    equal([app.doc.title, app.text('#new-plan'), app.visible('#period-tabs')], ['工作', '＋ 新建工作事项', false], 'work');
    await app.click('#new-plan');
    check(app.visible('#work-status-field') && !app.visible('#period-field'), 'fields of work');
    await app.click('#cancel-dialog');
    await app.click('#module-memo');
    contains(app.text('.task-main'), '来源：计划 · 每周', 'source of a memo');
    equal(localStorage.getItem('personal-planner:active-module:v1'), 'memo', 'remembered');
    const again = await openPlanner({}, { storage: { 'personal-planner:active-module:v1': 'results' } });
    equal(again.doc.title, '成绩', 'reopened');
  },
  async '英文和日文没有中文残留，用户填写的内容不变'() {
    const example = () => partition([
      plan('天气', { category: '其他', note: '刷新', dueAt: '2027-01-05T09:30', referenceUrl: 'example.com' }), plan('ARCHIVED', { archivedAt: '2026-12-01T00:00:00Z' })
    ], { trash: [inTrash(plan('DELETED'))] });
    const app = await openPlanner(Object.fromEntries(MODULES.map(module => [module, example()])));
    await app.language('en');
    equal([app.text('.task-title'), app.text('.task-note')], ['天气', '刷新'], 'user text');
    const AREAS = ['#star-summary', '.sync-panel', '#period-tabs', '.progress-row', '#quick-add-form', '.clear-tools', '.task-actions', '.due-at', '.task-reference-label',
      '#list-footer', '.storage-note', '#greeting', '#new-plan', '#trash-dialog', '#archive-dialog', '#plan-dialog label', '#category-dialog small'];
    const chinese = text => /[\u4e00-\u9fff]/.test(text || '');
    for (const module of MODULES) {
      await app.click('#module-' + module);
      const texts = AREAS.flatMap(area => app.$$(area)).flatMap(node => [node.textContent, ...[...node.querySelectorAll('[placeholder]')].map(field => field.placeholder)]);
      equal(texts.filter(chinese), [], module);
    }
    await app.click(taskButton(app, '天气', 'Delete'));
    equal(app.questions.at(-1), 'Move “天气” to Trash? It can be restored within 30 days.', 'question');
    equal(notice(app), 'Moved the memo to Trash', 'message');
    await app.click('#module-plan');
    await app.language('ja');
    equal(app.text('.task-actions button'), '編集', 'Japanese');
    await app.language('zh');
    equal([app.text('.task-actions button'), app.text('#new-plan')], ['编辑', '＋ 新建计划'], 'Chinese again');
    noErrors(app);
  },
  async '主题：切换并记住'() {
    const app = await openPlanner({}, { storage: { 'personal-planner:theme:v1': 'light' } });
    const theme = () => app.doc.documentElement.dataset.theme;
    equal([theme(), app.text('#theme-toggle')], ['light', '切换到黑色主题'], 'saved theme');
    await app.click('#theme-toggle');
    equal([theme(), localStorage.getItem('personal-planner:theme:v1')], ['dark', 'dark'], 'changed');
  },
  async '版本信息和自动测试：显示版本；断网时说明，可以重试'() {
    const app = await openPlanner();
    check(/^V\d+\.\d+/.test(app.text('#runtime-version')), 'version', app.text('#runtime-version'));
    await app.click('#open-release');
    contains(app.text('#release-deploy-text'), '检查失败', 'deployment');
    await app.click('#release-done');
    await app.click('#open-automation-tests');
    contains(app.text('#automation-last-text'), '检查失败', 'tests');
    noErrors(app);
  },

  // ---------- Every minute ----------
  async '到期提醒：检查全部分区，每个计划只提醒一次'() {
    const dueAt = localMinute(-1);
    const app = await openPlanner({
      plan: partition([plan('PLAN-A', { dueAt })]), work: partition([plan('WORK-B', { dueAt })]), memo: partition([plan('LATER', { dueAt: localMinute(60) })])
    });
    const shown = catchNotifications(app);
    oneMinuteLater(app);
    equal(shown.length, 2, 'two reminders');
    contains(shown.join(), 'PLAN-A', 'reminder of the open partition');
    contains(shown.join(), 'WORK-B', 'reminder of another partition');
    oneMinuteLater(app);
    equal(shown.length, 2, 'no reminder is repeated');
    for (const module of ['plan', 'work']) equal(stored(module).plans[0].notifiedFor, dueAt, module + ' is marked');
    noErrors(app);
  },
  async '每分钟的检查不打断正在操作的列表'() {
    const app = await openPlanner({ work: partition([plan('JOB')]) }, { module: 'work' });
    const status = app.$('.work-status');
    status.focus();
    oneMinuteLater(app);
    await wait(50);
    check(app.$('.work-status') === status, 'the list is not built again');
  },
  ...dataTests
};
