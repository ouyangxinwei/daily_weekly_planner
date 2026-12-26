// Languages, what the user has written, signing out and in. Run as a part of company.page.js.
import { until, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { day } from '../shared/data.js';
import { offline } from '../shared/fake-cloud.js';
import { attachment, card, customer, documentOf, failure, followup, openCompany, press, project, showTab, task, titles, transaction } from './company-helpers.js';

const RECORDS = () => [
  customer('A', { data: { contact_name: 'n' } }), project('P', 'A', { record_date: day(-10), due_date: day(10), data: { description: 'd', progress_percent: 20 } }),
  task('T', 'P', { due_date: day() }), followup('F', 'A', { data: { customer_id: 'id-A', project_id: 'id-P', next_follow_up_date: day(1) } }),
  transaction('X', '5', { record_date: day(), data: { customer_id: 'id-A', project_id: 'id-P' } }), documentOf('D'), attachment('a.pdf', 'X')
];
const TABS = app => app.$$('#cw-business-nav button').map(node => node.dataset.tab);

// Every text a user can see or hear, hidden parts excluded.
function visibleTexts(app) {
  const texts = [];
  const walker = app.doc.createTreeWalker(app.$('#company-workspace-root'), 5); // elements and texts
  while (walker.nextNode()) {
    const node = walker.currentNode, element = node.nodeType === 3 ? node.parentElement : node;
    if (!(element.closest('select') || element).checkVisibility()) continue; // options are never visible themselves
    if (node.nodeType === 3) texts.push(node.nodeValue);
    else texts.push(...['placeholder', 'aria-label', 'title'].map(name => node.getAttribute(name) || ''));
  }
  return texts.map(text => text.trim()).filter(Boolean);
}
// Chinese texts have characters that Japanese does not use; English has none at all.
const CHINESE = { en: /[一-鿿ぁ-ヿ]/, ja: /[们这进关载获户务项页编辑删显总览阅读应请还没]|新增|搜索|客户|刷新/ };
const leftovers = (app, language) => visibleTexts(app).filter(text => CHINESE[language].test(text));

async function forEveryTab(app, action) {
  for (const tab of TABS(app)) { await showTab(app, tab); await action(tab); }
}
const DIALOGS = [
  ['customers', app => app.click('#cw-new'), '#cw-editor'],
  ['projects', app => app.click('#cw-business-new'), '#cw-business-editor'],
  ['tasks', app => app.click('#cw-business-new'), '#cw-business-editor'],
  ['followups', app => app.click('#cw-business-new'), '#cw-business-editor'],
  ['projects', app => app.click('#cw-business-list .cw-card-actions button'), '#cw-project-details'],
  ['projects', app => app.click('#cw-business-list .cw-card-actions button:nth-child(2)'), '#cw-status-history-dialog'],
  ['transactions', app => app.click('#cw-records-new'), '#cw-records-editor'],
  ['documents', app => app.click('#cw-records-new'), '#cw-records-editor'],
  ['transactions', app => app.click('#cw-records-list .cw-card-actions button'), '#cw-records-files']
];

export const tests = {
  async '英文和日文：全部标签和窗口中没有残留中文'() {
    const app = await openCompany(RECORDS());
    for (const language of ['en', 'ja']) {
      await app.language(language);
      const found = {};
      await forEveryTab(app, tab => { const texts = leftovers(app, language); if (texts.length) found[tab] = texts; });
      for (const [tab, open, dialog] of DIALOGS) {
        await showTab(app, tab);
        await open(app);
        await until(() => app.$(dialog).open, dialog);
        await wait(80);
        const texts = leftovers(app, language);
        if (texts.length) found[dialog] = texts;
        app.$(dialog).close();
      }
      equal(found, {}, language);
    }
    noErrors(app);
  },
  async '停留在页面时切换语言，文字和提示一起改变；切回中文后没有英文'() {
    const app = await openCompany(RECORDS());
    const chinese = {}, found = {};
    await forEveryTab(app, async tab => {
      chinese[tab] = visibleTexts(app);
      await app.language('en');
      await wait(200);
      const texts = leftovers(app, 'en');
      if (texts.length) found[tab] = texts;
      await app.language('zh');
      await wait(200);
      const again = visibleTexts(app);
      const different = again.filter((text, index) => text !== chinese[tab][index]);
      if (different.length) found[tab + ' zh'] = different;
    });
    equal(found, {}, 'texts');
  },
  async '客户的错误提示和操作结果使用当前语言，切换语言后一起改变'() {
    const app = await openCompany(RECORDS());
    await app.language('en');
    await app.click('#cw-new');
    app.$('#cw-editor-form').noValidate = true;
    await app.submit('#cw-editor-form');
    equal(app.text('#cw-form-error'), 'Enter a customer name.', 'editor');
    await app.click('#cw-cancel');
    await press(app, card(app, '#cw-customer-list', 'A'), 'Delete');
    contains(app.questions.at(-1), 'Delete this customer?', 'question');
    contains(app.text('#cw-feedback'), 'linked to other business records', 'reason');
    await app.language('ja');
    contains(app.text('#cw-feedback'), '関連付けられている', 'the reason in Japanese');
    await app.language('en');
    app.cloud.on('/company-api/', () => failure('AUTHENTICATION_FAILED', 401));
    for (const tab of ['customers', 'projects', 'overview', 'transactions']) {
      app.page.CompanyBusiness.invalidateRelations();
      await showTab(app, tab);
      equal(leftovers(app, 'en'), [], tab);
    }
  },
  async '用户填写的内容不会被自动翻译'() {
    // Each text is also a text of the app, in Chinese or in English.
    const app = await openCompany([
      customer('贸易', { data: { contact_name: '编辑', email: 'Trade', website: '删除' } }), project('计划', '贸易', { data: { description: '刷新', progress_percent: 0 } }),
      task('Refresh', '计划', { data: { description: '其他' } }), followup('Edit', '贸易', { data: { customer_id: 'id-贸易', outcome: '保存' } }),
      transaction('删除', '5', { data: { category: '工作', notes: 'Settings' } }), documentOf('备忘')
    ]);
    for (const language of ['zh', 'en', 'ja']) {
      await app.language(language);
      await showTab(app, 'customers');
      const customers = app.text('#cw-customer-list');
      for (const text of ['贸易', '编辑', 'Trade', '删除', '计划', 'Refresh', 'Edit']) contains(customers, text, language + ' customer');
      equal(titles(app, '#cw-customer-list'), ['贸易'], language + ' customer name');
      for (const [tab, list, title, ...others] of [
        ['projects', '#cw-business-list', '计划', '刷新'], ['tasks', '#cw-business-list', 'Refresh', '其他'], ['followups', '#cw-business-list', 'Edit', '保存'],
        ['transactions', '#cw-records-list', '删除', '工作', 'Settings'], ['documents', '#cw-records-list', '备忘']
      ]) {
        await showTab(app, tab);
        equal(titles(app, list), [title], language + ' ' + tab);
        others.forEach(text => contains(card(app, list, title).textContent, text, language + ' ' + tab));
      }
      await showTab(app, 'customerHealth');
      equal(app.text('.cw-customer-health-customer'), '贸易', language + ' analysis');
    }
  },
  async '退出登录后，所有标签都不再显示业务内容，切换语言后也不会重新出现'() {
    const app = await openCompany(RECORDS());
    await forEveryTab(app, () => {});
    await showTab(app, 'projects');
    await app.signOut();
    await wait(200);
    await app.language('en');
    await wait(200);
    const names = ['.cw-customer-title', '.cw-relation-link', '.cw-overview-record', '.cw-todo-item', '.cw-pc-project', '.cw-decision-record', '.cw-contribution-record-title', '.cw-customer-health-card', '.cw-delivery-card', '[data-related-record-id]'];
    equal(app.$$(names.map(name => '#company-workspace-root ' + name).join(',')).map(node => node.textContent), [], 'records on the page');
    equal(app.$('#cw-overview-kpis').childElementCount, 0, 'numbers');
    equal(app.text('#cw-total'), '—', 'number of customers');
    noErrors(app);
  },
  async '读取列表时退出，结果返回后不显示'() {
    const app = await openCompany(RECORDS(), 'projects');
    const held = app.cloud.hold('record_type=project');
    await app.click('#cw-business-refresh');
    await held.reached;
    await app.signOut();
    held.release();
    await wait(300);
    equal(titles(app, '#cw-business-list'), [], 'projects');
  },
  async '退出后重新登录，停留的标签重新显示数据'() {
    for (const [tab, content] of [['customers', '#cw-customer-list'], ['projects', '#cw-business-list'], ['overview', '#cw-overview-recent'], ['transactions', '#cw-records-list'], ['cashflowTrends', '#cw-cashflow-chart']]) {
      const app = await openCompany(RECORDS(), tab);
      await app.signOut();
      await wait(100);
      equal(app.$(content).childElementCount, 0, tab + ' signed out');
      equal(visibleTexts(app).filter(text => ['A', 'P', 'X'].includes(text)), [], tab + ' names in the filters');
      app.page.PlannerAuth.signIn({ username: 'other-user', password: 'test-password' });
      app.page.PlannerAuth.announceSignedIn();
      await wait(400);
      check(app.$(content).querySelector('article, button'), tab + ' shows records again', app.text(content));
    }
  },
  async '保存成功但重新读取失败时，不会只显示“成功”'() {
    const app = await openCompany(RECORDS());
    let broken = false;
    app.cloud.on('/company-api/', ({ method }) => broken && method === 'GET' && offline());
    await press(app, card(app, '#cw-customer-list', 'A'), '编辑');
    broken = true;
    await app.submit('#cw-editor-form');
    await wait(100);
    contains(app.text('#cw-feedback'), /客户资料已更新.*无法连接/, 'customers');
    broken = false;
    await showTab(app, 'transactions');
    await press(app, card(app, '#cw-records-list', 'X'), '编辑');
    broken = true;
    await app.submit('#cw-records-form');
    await wait(100);
    contains(app.text('#cw-records-feedback'), /已保存.*无法连接/, 'transactions');
  }
};
