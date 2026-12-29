import { openPage, until, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';

const KEY = 'planner:project-hub:registry:v1';
const THEME_KEY = 'personal-planner:theme:v1';
const LIST = '#ph-project-list', FORM = '#ph-form', FORM_ERROR = '#ph-form-error';
const NOW = '2026-12-20T00:00:00.000Z';
const REPOSITORY = {
  provider: 'github', mode: 'monorepo', owner: 'octocat', name: 'workspace', url: 'https://github.com/octocat/workspace',
  defaultBranch: 'main', visibility: 'public', projectPath: 'apps/one'
};

const project = (id, fields = {}) => ({
  id, type: id.includes('App') ? 'app' : 'game', name: id, description: '', status: 'planned', repository: null,
  techStack: [], tags: [], priority: 'normal', createdAt: NOW, updatedAt: NOW, notes: '', ...fields
});
const registry = (projects, nextApp = 9, nextGame = 9) => JSON.stringify({
  schemaVersion: '1.0.0', registryId: 'personal-project-hub', revision: 1, updatedAt: NOW, numbering: { nextApp, nextGame }, projects
});
const stored = () => JSON.parse(localStorage.getItem(KEY));
const cardNames = app => app.$$('.ph-project-card h3').map(node => node.textContent);
const value = (app, selector) => app.$(selector).value;

async function openHub(projects, options = {}) {
  const storage = projects ? { [KEY]: registry(projects) } : {};
  const app = await openPage('project-hub.html', { storage: { ...storage, ...options.storage }, width: options.width });
  await until(() => app.text('#ph-new'), 'the page to start');
  return app;
}
const importText = (app, text) => app.chooseFile(app.$('#ph-import-file'), 'backup.json', text);
// Written by this page, so the frame is told about it like by another tab.
async function saveInOtherTab(text) {
  localStorage.setItem(KEY, text);
  await wait(150);
}

export const tests = {
  async '列表：只显示编号、名称、简介，点开看其余内容；记住所选方式'() {
    const app = await openHub([project('ooooApp01', { name: 'ONE', description: 'ABOUT', repository: REPOSITORY })]);
    await app.click(app.button('.ph-view-switch', '列表'));
    equal([app.$$('.ph-project-card').length, app.$$('.ph-project-row').length], [0, 1], 'rows instead of cards');
    contains(app.text('.ph-project-row summary'), 'ooooApp01', 'number');
    contains(app.text('.ph-project-row summary'), 'ABOUT', 'description');
    check(!app.$('.ph-project-row').open, 'the rest is closed');
    await app.click('.ph-project-row summary');
    check(app.$('.ph-project-row').open && app.button(LIST, '编辑'), 'the rest and the actions open');
    equal(localStorage.getItem('planner:project-hub:view:v1'), 'rows', 'remembered');
    await app.click(app.button('.ph-view-switch', '卡片'));
    equal([app.$$('.ph-project-card').length, app.$$('.ph-project-row').length], [1, 0], 'cards again');
    noErrors(app);
  },
  async '新建：两类编号分别递增，名称未改时跟随编号'() {
    const app = await openHub();
    contains(app.text(LIST), '还没有项目', 'empty list');
    await app.click('#ph-new');
    equal([value(app, '#ph-id'), value(app, '#ph-name')], ['ooooApp01', 'ooooApp01'], 'first number');
    await app.type('#ph-type', 'game', 'change');
    equal([value(app, '#ph-id'), value(app, '#ph-name')], ['ooooGame01', 'ooooGame01'], 'the name follows');
    await app.type('#ph-name', 'MY GAME');
    await app.type('#ph-type', 'app', 'change');
    equal([value(app, '#ph-id'), value(app, '#ph-name')], ['ooooApp01', 'MY GAME'], 'a typed name stays');
    await app.submit(FORM);
    equal(cardNames(app), ['MY GAME'], 'card');
    contains(app.text('#ph-message'), '项目已保存', 'message');
    equal(stored().numbering, { nextApp: 2, nextGame: 1 }, 'counters');
    noErrors(app);
  },
  async '编辑：编号和类型不能改；归档后可以恢复'() {
    const app = await openHub([project('ooooApp01', { tags: ['a'], repository: REPOSITORY })]);
    await app.click(app.button(LIST, '编辑'));
    check(app.$('#ph-type').disabled && app.$('#ph-id').readOnly, 'number and type are locked');
    equal([value(app, '#ph-path'), value(app, '#ph-tags')], ['apps/one', 'a'], 'fields are filled');
    await app.type('#ph-name', 'RENAMED');
    await app.submit(FORM);
    equal(cardNames(app), ['RENAMED'], 'new name');
    equal(stored().projects[0].repository, REPOSITORY, 'the repository is unchanged');
    await app.click(app.button(LIST, '归档'));
    equal([stored().projects[0].status, app.text('#ph-archived')], ['archived', '1'], 'archived');
    check(!app.button(LIST, '编辑'), 'archived projects cannot be edited');
    await app.click(app.button(LIST, '恢复'));
    equal(stored().projects[0].status, 'planned', 'restored');
    equal(app.questions.length, 2, 'both ask first');
  },
  async '仓库：地址错误、缺少目录、目录重复时说明原因，不保存'() {
    const app = await openHub([project('ooooApp01', { repository: REPOSITORY })]);
    await app.click('#ph-new');
    check(!app.visible('#ph-repo-fields'), 'no repository fields at first');
    await app.type('#ph-repo-mode', 'monorepo', 'change');
    check(app.visible('#ph-path'), 'directory is asked');
    await app.type('#ph-repo-url', 'https://github.com/octocat');
    await app.submit(FORM);
    contains(app.text(FORM_ERROR), '必须填写项目目录', 'missing directory');
    await app.type('#ph-path', 'apps/one');
    await app.submit(FORM);
    contains(app.text(FORM_ERROR), 'https://github.com/owner/repository', 'wrong address');
    await app.type('#ph-repo-url', REPOSITORY.url);
    await app.submit(FORM);
    contains(app.text(FORM_ERROR), '已被其他项目使用', 'directory in use');
    equal(stored().projects.length, 1, 'nothing is saved');
    await app.type('#ph-path', 'apps/two');
    await app.submit(FORM);
    equal(stored().projects.length, 2, 'saved after the correction');
  },
  async '筛选和搜索；最近更新的排在前面'() {
    const app = await openHub([
      project('ooooApp01', { name: 'OLD', techStack: ['React'] }),
      project('ooooGame01', { name: 'NEW', status: 'active', updatedAt: '2026-12-25T00:00:00.000Z' }),
      project('ooooApp02', { name: 'REPO', repository: REPOSITORY, updatedAt: '2026-12-22T00:00:00.000Z' })
    ]);
    equal(cardNames(app), ['NEW', 'REPO', 'OLD'], 'order');
    const cases = [['#ph-search', 'react', '', ['OLD']], ['#ph-filter-type', 'game', 'all', ['NEW']],
      ['#ph-filter-status', 'planned', 'all', ['REPO', 'OLD']], ['#ph-filter-repo', 'none', 'all', ['NEW', 'OLD']]];
    for (const [selector, wanted, all, names] of cases) {
      await app.type(selector, wanted);
      equal(cardNames(app), names, selector);
      await app.type(selector, all);
    }
    await app.type('#ph-search', 'nothing like this');
    contains(app.text(LIST), '没有符合条件的项目', 'no match');
  },
  async '导入：先下载当前数据，再整份替换；取消或文件无效时不变'() {
    const app = await openHub([project('ooooApp01')]);
    const downloads = app.catchDownloads();
    const before = localStorage.getItem(KEY);
    await importText(app, '{broken');
    contains(app.text('#ph-message'), '无法读取 JSON 文件', 'not JSON');
    await importText(app, registry([project('ooooApp01', { name: '' })]));
    contains(app.text('#ph-message'), 'projects[0].name: 项目名称不能为空', 'wrong content');
    app.answer = false;
    await importText(app, registry([]));
    equal([localStorage.getItem(KEY), downloads], [before, []], 'nothing has changed');
    app.answer = true;
    await importText(app, registry([project('ooooApp02', { name: 'IMPORTED' })], 3, 1));
    equal([cardNames(app), downloads], [['IMPORTED'], ['project-hub-before-import.json']], 'replaced after a copy');
    equal(stored().numbering, { nextApp: 9, nextGame: 9 }, 'numbers do not move back');
    await app.click('#ph-export');
    equal(downloads.at(-1), 'project-hub-registry.json', 'export');
    noErrors(app);
  },
  async '数据损坏：保持原文，只能导入；恢复前先下载原文'() {
    const app = await openHub(null, { storage: { [KEY]: '{broken' } });
    check(app.$('#ph-new').disabled && app.$('#ph-export').disabled, 'new and export are blocked');
    contains(app.text('#ph-recovery'), '本地项目数据不可用', 'explanation');
    await app.language('en');
    contains(app.text('#ph-recovery'), 'Project data is unavailable', 'explanation in English');
    equal(localStorage.getItem(KEY), '{broken', 'the original is kept');
    const downloads = app.catchDownloads();
    await importText(app, registry([project('ooooApp01')]));
    equal(downloads, ['project-hub-before-recovery.txt'], 'the original is downloaded');
    check(!app.$('#ph-new').disabled && !app.visible('#ph-recovery'), 'usable again');
  },
  async '其他页面保存时，正在填写的内容不丢失'() {
    const app = await openHub([project('ooooApp01')]);
    await app.click('#ph-new');
    await app.type('#ph-description', 'TYPED');
    await saveInOtherTab(registry([project('ooooApp01'), project('ooooApp09')], 10));
    equal([value(app, '#ph-id'), value(app, '#ph-name'), value(app, '#ph-description')], ['ooooApp10', 'ooooApp10', 'TYPED'], 'next number');
    await app.submit(FORM);
    equal(stored().projects.length, 3, 'nothing of the other tab is lost');

    await app.click(app.button(LIST, '编辑'));
    const changed = stored().projects.map(item => ({ ...item, updatedAt: new Date().toISOString() }));
    await saveInOtherTab(registry(changed, 11));
    contains(app.text(FORM_ERROR), '已在其他页面中修改', 'warning');
    await saveInOtherTab('{broken');
    await app.submit(FORM);
    contains(app.text(FORM_ERROR), '暂时无法保存', 'saving is blocked');
    equal(localStorage.getItem(KEY), '{broken', 'nothing is written');
  },
  async '没有打开窗口时，其他页面保存后自动更新'() {
    const app = await openHub([project('ooooApp01')]);
    await saveInOtherTab(registry([project('ooooApp02', { name: 'OTHER TAB' })]));
    await until(() => cardNames(app).includes('OTHER TAB'), 'the new list');
  },
  async '三种语言；用户填写的内容不会被翻译'() {
    const app = await openHub([project('ooooApp01', { name: '天气', description: '刷新', notes: '取消' })]);
    await app.type('#ph-language', 'en', 'change');
    equal(app.text('#ph-new'), '+ New project', 'English');
    equal([app.text('.ph-project-card h3'), app.text('.ph-project-description')], ['天气', '刷新'], 'user text');
    const copy = app.$('body').cloneNode(true);
    copy.querySelectorAll('.ph-project-card h3, .ph-project-description, .ph-project-details, #ph-language').forEach(node => node.remove());
    check(!/[\u4e00-\u9fff]/.test(copy.textContent), 'no Chinese is left', copy.textContent);
    equal(app.$('.ph-back').getAttribute('aria-label'), 'Back to Planner', 'label for screen readers');
    await app.language('ja');
    equal([app.text('#ph-new'), app.doc.documentElement.lang], ['＋ 新規プロジェクト', 'ja-JP'], 'Japanese');
    noErrors(app);
  },
  async '主题与主应用共用；手机宽度不溢出'() {
    const app = await openHub([project('ooooApp01', { repository: REPOSITORY })], { storage: { [THEME_KEY]: 'light' }, width: 375 });
    const root = app.doc.documentElement;
    equal(root.dataset.theme, 'light', 'saved theme');
    check(root.scrollWidth <= 375, 'fits 375px', root.scrollWidth);
    await app.click('#ph-theme');
    equal([root.dataset.theme, localStorage.getItem(THEME_KEY)], ['dark', 'dark'], 'changed and saved');
  },
  async '返回：有主应用标签页时关闭本页，没有时打开主应用'() {
    const app = await openHub();
    const steps = [];
    app.page.close = () => steps.push('close');
    app.page.opener = { closed: false, focus: () => steps.push('focus') };
    await app.click('.ph-back');
    equal(steps, ['focus', 'close'], 'back to the planner tab');
    app.page.opener = null;
    let opened = false;
    app.doc.addEventListener('click', event => { opened = !event.defaultPrevented; event.preventDefault(); });
    await app.click('.ph-back');
    check(opened, 'the link works as usual');
  }
};
