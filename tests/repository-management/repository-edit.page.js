// Adding, editing, deleting, searching and languages. Run as a part of repository-management.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { offline } from '../shared/fake-cloud.js';
import {
  add, answerWith, card, deleteButton, DIALOG, edit, editButton, EDITOR, failure, file, fillIn, filter, importFile, isShown, LIST, many, message, names,
  notJson, openRepositories, optionTexts, PREVIEW, remove, repo, requests, ROUTE, save, saved, savedNames, savedRepo, search, statistics, typed
} from './repository-helpers.js';

const URL_NEW = 'https://github.com/test/new';
const FULL = repo('FULL', {
  defaultBranch: 'dev', category: 'MINE', techStack: ['JS', 'Go'], status: '已暂停', priority: '低', tags: ['T1', 'T2'], notes: 'L1\nL2 <b>"q"</b>'
});
const FAILURES = [
  [offline, '云端连接失败'], [() => failure('AUTHENTICATION_FAILED', 401), '账号验证失败'], [() => failure('RATE_LIMITED', 429), '请求过于频繁'],
  [() => failure('VALIDATION_ERROR', 400), '云端拒绝了无效的仓库数据'], [() => failure('REQUEST_TOO_LARGE', 413), '1 MB'], [notJson, '无法识别']
];
const recent = time => Date.now() - Date.parse(time) < 10000;
const HAN = /[\u4e00-\u9fff]/;

// Every text of the window that a user can see or hear, also inside closed parts.
function texts(app) {
  const root = app.$(DIALOG), found = [];
  const walker = app.doc.createTreeWalker(root, 4); // 4: text
  while (walker.nextNode()) found.push(walker.currentNode.nodeValue.trim());
  for (const element of root.querySelectorAll('*')) {
    for (const name of ['placeholder', 'aria-label', 'title']) found.push(element.getAttribute(name) || '');
    if (element.matches('datalist option')) found.push(element.value);
  }
  return [...new Set(found.filter(Boolean))];
}

export const tests = {
  // ---------- Adding and editing ----------
  async '新增：填写的各项都保存到云端，并显示在清单中'() {
    const app = await openRepositories([repo('A')]);
    await add(app, {
      name: ' NEW ', url: 'https://github.com/Me/New.git?tab=readme', branch: 'dev', category: 'MINE', tech: 'JS, Go，Rust', status: '进行中', priority: '高',
      tags: 'T1；T2, T1', notes: 'L1\nL2'
    });
    const { id, createdAt, updatedAt, ...rest } = savedRepo(app, 'NEW');
    equal(rest, {
      name: 'NEW', url: 'https://github.com/Me/New', defaultBranch: 'dev', category: 'MINE', techStack: ['JS', 'Go', 'Rust'], status: '进行中', priority: '高',
      tags: ['T1', 'T2'], notes: 'L1\nL2'
    }, 'saved');
    check(id && recent(createdAt) && updatedAt === createdAt, 'id and times', { id, createdAt, updatedAt });
    equal([saved(app)[0], names(app), message(app), isShown(app, EDITOR)], [repo('A'), ['NEW', 'A'], '已保存。', false], 'page');
    for (const text of ['https://github.com/Me/New', 'MINE', 'dev', 'JS · Go · Rust', 'T1', 'T2', 'L1']) contains(card(app, 'NEW').textContent, text, 'card');
    noErrors(app);
  },
  async '新增：只填名称和网址时，其余使用默认值'() {
    const app = await openRepositories([]);
    await add(app, { name: 'NEW', url: URL_NEW });
    const { id, createdAt, updatedAt, ...rest } = savedRepo(app, 'NEW');
    const { id: a, createdAt: b, updatedAt: c, ...expected } = repo('NEW', { url: URL_NEW });
    equal(rest, expected, 'saved');
  },
  async '编辑：表单显示原来的内容；保存后编号和创建时间不变，其他仓库不变'() {
    const app = await openRepositories([repo('A'), FULL, repo('B')]);
    await app.click(editButton(app, 'FULL'));
    equal(['name', 'url', 'branch', 'category', 'tech', 'status', 'priority', 'tags', 'notes'].map(name => typed(app, name)),
      ['FULL', FULL.url, 'dev', 'MINE', 'JS, Go', '已暂停', '低', 'T1, T2', FULL.notes], 'form');
    await fillIn(app, { name: 'RENAMED', notes: '' });
    await save(app);
    const { updatedAt, ...changed } = savedRepo(app, 'RENAMED');
    const { updatedAt: before, ...expected } = { ...FULL, name: 'RENAMED', notes: '' };
    equal(changed, expected, 'saved');
    check(recent(updatedAt), 'new time', updatedAt);
    equal([saved(app)[0], saved(app)[2]], [repo('A'), repo('B')], 'the others');
    noErrors(app);
  },
  async '编辑：没有改动的标签保持原样，即使其中有逗号'() {
    const app = await openRepositories([repo('A', { tags: ['one, two'], techStack: ['x;y'] })]);
    await edit(app, 'A', { notes: 'N' });
    equal([savedRepo(app, 'A').tags, savedRepo(app, 'A').techStack, savedRepo(app, 'A').notes], [['one, two'], ['x;y'], 'N'], 'saved');
  },
  async '名称为空、网址不正确或内容过长时拒绝保存，说明原因，输入保留'() {
    const app = await openRepositories([repo('A')]);
    await app.click('#repository-add');
    const cases = [
      [{ name: ' ', url: URL_NEW }, '请填写仓库名称'], ...['', 'github.com/a/b', 'http://github.com/a/b', 'https://gitlab.com/a/b', 'https://github.com/a', 'https://github.com/a/.git', 'x']
        .map(url => [{ name: 'NEW', url }, '请输入有效的 GitHub 仓库地址']),
      [{ name: 'NEW', url: URL_NEW, tags: Array.from({ length: 31 }, (_, index) => 'T' + index).join() }, '30'],
      [{ name: 'NEW', url: URL_NEW, tags: '', tech: 'x'.repeat(81) }, '80'], [{ name: 'NEW', url: URL_NEW, tech: '', category: 'x'.repeat(81) }, '80']
    ];
    for (const [values, reason] of cases) {
      await fillIn(app, values);
      await save(app);
      contains(message(app), reason, 'reason for ' + JSON.stringify(values).slice(0, 80));
      equal([isShown(app, EDITOR), typed(app, 'url')], [true, values.url], 'input');
    }
    equal([requests(app, 'PUT').length, names(app)], [0, ['A']], 'nothing is written');
  },
  async '清单很长时，提示也显示在表单和导入预览旁边'() {
    const app = await openRepositories(many(60));
    const distance = selector => Math.round(app.$('#repository-status-message').getBoundingClientRect().top - app.$(selector).getBoundingClientRect().bottom);
    await app.click('#repository-add');
    await save(app);
    contains(message(app), '请填写仓库名称', 'message');
    check(distance(EDITOR) >= 0 && distance(EDITOR) < 60, 'next to the form', distance(EDITOR));
    await importFile(app, file([repo('NEW')]));
    check(distance(PREVIEW) >= 0 && distance(PREVIEW) < 60, 'next to the preview', distance(PREVIEW));
  },
  async '网址重复时拒绝保存，不分大小写；编辑时保留自己的网址可以保存'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    await add(app, { name: 'NEW', url: 'https://GitHub.com/TEST/a.git' });
    contains(message(app), 'A', 'names the existing one');
    equal([isShown(app, EDITOR), typed(app, 'name'), requests(app, 'PUT').length], [true, 'NEW', 0], 'refused when adding');
    await edit(app, 'B', { url: 'https://github.com/Test/A' });
    equal([isShown(app, EDITOR), requests(app, 'PUT').length], [true, 0], 'refused when editing');
    await fillIn(app, { url: 'https://github.com/TEST/b' });
    await save(app);
    equal(savedRepo(app, 'B').url, 'https://github.com/TEST/b', 'its own address');
  },
  async '已有 1000 条时不能再新增，说明原因'() {
    const app = await openRepositories(many(1000));
    await add(app, { name: 'NEW', url: URL_NEW });
    contains(message(app), '1000', 'reason');
    equal([saved(app).length, isShown(app, EDITOR), requests(app, 'PUT').length], [1000, true, 0], 'refused');
  },

  // ---------- Deleting ----------
  async '删除：先确认；取消时不变，确认后只删除这一条'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    app.answer = false;
    await remove(app, 'A');
    equal([app.questions.length, savedNames(app), requests(app, 'PUT').length], [1, ['A', 'B'], 0], 'cancelled');
    app.answer = true;
    await remove(app, 'A');
    equal([savedNames(app), names(app), message(app)], [['B'], ['B'], '已删除管理记录。'], 'deleted');
    noErrors(app);
  },
  async '删除正在编辑的仓库：表单同时关闭，不会因为再点保存而重新出现'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    await app.click(editButton(app, 'A'));
    await remove(app, 'A');
    check(!isShown(app, EDITOR), 'the form is closed');
    await app.click(editButton(app, 'B'));
    await app.click('#repository-clear');
    check(!isShown(app, EDITOR), 'also after clearing');
  },
  async '清空：确认时显示条数；取消时不变，确认后清空，按钮不可用'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    app.answer = false;
    await app.click('#repository-clear');
    contains(app.questions[0], '2 条', 'question');
    equal(savedNames(app), ['A', 'B'], 'cancelled');
    app.answer = true;
    await app.click('#repository-clear');
    equal([saved(app), names(app), app.$('#repository-clear').disabled], [[], [], true], 'cleared');
    contains(message(app), '已清空 2 条', 'message');
  },

  // ---------- Failures and double clicks ----------
  async '保存失败时说明原因，清单和输入不变；之后可以重试，不会重复'() {
    const list = [repo('A'), repo('B')];
    for (const [answer, reason] of FAILURES) {
      const app = await openRepositories(list);
      const stop = answerWith(app.cloud, 'PUT', answer);
      await remove(app, 'A');
      contains(message(app), reason, 'deleting');
      await app.click('#repository-clear');
      contains(message(app), reason, 'clearing');
      await edit(app, 'B', { notes: 'TYPED' });
      contains(message(app), reason, 'editing');
      equal([isShown(app, EDITOR), typed(app, 'notes')], [true, 'TYPED'], 'input');
      await add(app, { name: 'NEW', url: URL_NEW });
      equal([names(app), saved(app), typed(app, 'name')], [['A', 'B'], list, 'NEW'], 'list, cloud and input');
      stop();
      await save(app);
      equal([names(app), savedNames(app), message(app)], [['A', 'B', 'NEW'], ['A', 'B', 'NEW'], '已保存。'], 'retried');
      noErrors(app);
    }
  },
  async '已经保存但没有收到回应：再点保存不会报重复，也不会出现两条'() {
    const app = await openRepositories([]);
    let lost = true;
    app.cloud.on(ROUTE, ({ method, body }) => {
      if (method !== 'PUT' || !lost) return undefined;
      lost = false;
      app.cloud.lists['test-user'] = body.repositories;
      return offline();
    });
    await add(app, { name: 'NEW', url: URL_NEW });
    contains(message(app), '云端连接失败', 'reason');
    await save(app);
    equal([savedNames(app), names(app), message(app)], [['NEW'], ['NEW'], '已保存。'], 'saved once');
  },
  async '连续点两次保存：只新增一条'() {
    const app = await openRepositories([]);
    await app.click('#repository-add');
    await fillIn(app, { name: 'NEW', url: URL_NEW });
    app.$(EDITOR).requestSubmit();
    app.$(EDITOR).requestSubmit();
    await wait(200);
    equal([savedNames(app), names(app), requests(app, 'PUT').length], [['NEW'], ['NEW'], 1], 'saved once');
    noErrors(app);
  },
  async '保存还没完成时，其他修改都不可用；完成后云端与画面一致'() {
    const app = await openRepositories([repo('A'), repo('B'), repo('C')]);
    const saving = app.cloud.hold(ROUTE, 'PUT');
    await remove(app, 'A');
    await saving.reached;
    contains(message(app), '正在保存', 'the page says that it is saving');
    const second = deleteButton(app, 'B');
    check(second.disabled && editButton(app, 'B').disabled && app.$('#repository-add').disabled && app.$('#repository-import').disabled && app.$('#repository-clear').disabled, 'buttons are disabled');
    await app.click(second);
    saving.release();
    await wait(150);
    equal([savedNames(app), names(app)], [['B', 'C'], ['B', 'C']], 'only the first');
    await remove(app, 'B');
    equal([savedNames(app), names(app)], [['C'], ['C']], 'usable again');
    noErrors(app);
  },

  // ---------- List ----------
  async '搜索、三种筛选可以同时使用；没有结果时说明；选中的分类消失后显示全部'() {
    const app = await openRepositories([
      repo('A', { category: 'C1', status: '进行中', tags: ['T1'], techStack: ['Rust'] }), repo('B', { category: 'C1', notes: 'Rust later', tags: ['T1', 'T2'] }),
      repo('C', { category: 'all', url: 'https://github.com/other/zzz' })
    ]);
    const shown = async (text, expected) => { await search(app, text); equal(names(app), expected, 'search: ' + text); };
    await shown(' rUST ', ['A', 'B']);
    await shown('other/ZZZ', ['C']);
    await shown('t2', ['B']);
    await shown('nothing', []);
    contains(app.text(LIST), '没有符合条件的仓库', 'explained');
    await search(app, '');
    await filter(app, 'category', 'C1');
    equal(names(app), ['A', 'B'], 'category');
    await filter(app, 'tag', 'T1');
    await filter(app, 'status', '待整理');
    equal(names(app), ['B'], 'three filters');
    await filter(app, 'tag', '');
    await filter(app, 'status', '');
    await filter(app, 'category', app.$$('#repository-category-filter option').find(option => option.textContent === 'all').value);
    equal(names(app), ['C'], 'a category called "all"');
    await remove(app, 'C');
    equal(names(app), ['A', 'B'], 'everything is shown again');
  },
  async '按优先级排序，相同时按名称；统计不受筛选影响'() {
    const app = await openRepositories([
      repo('low', { priority: '低', status: '已完成' }), repo('b', { status: '进行中' }), repo('a', { status: '已暂停', tags: ['未完成'] }), repo('high', { priority: '高', status: '未完成' })
    ]);
    equal([names(app), statistics(app)], [['high', 'a', 'b', 'low'], [4, 1, 1, 1, 2]], 'order and statistics');
    await search(app, 'high');
    equal([names(app), statistics(app)], [['high'], [4, 1, 1, 1, 2]], 'filtered');
  },
  async '“GitHub 提取提示词”可以打开'() {
    const app = await openRepositories([]);
    equal((await app.page.fetch(app.$('#repository-github-prompt').href)).status, 200, 'answer');
  },

  // ---------- Languages ----------
  async '用户填写的内容在三种语言中都原样显示，不会被翻译'() {
    const words = { category: '工作', tags: ['学习', '刷新'], techStack: ['保存'], notes: '取消', defaultBranch: '删除' };
    const app = await openRepositories([repo('工作', words)]);
    for (const code of ['en', 'ja', 'zh']) {
      await app.language(code);
      await wait(50);
      const text = card(app, '工作').textContent; // fails when the name was changed
      for (const word of Object.values(words).flat()) contains(text, word, code + ': card');
      check(optionTexts(app, '#repository-category-filter').includes('工作') && optionTexts(app, '#repository-tag-filter').includes('学习'), code + ': filters');
      await importFile(app, file([repo('刷新'), repo('工作', words)]));
      await wait(50);
      contains(app.text('#repository-import-details'), '刷新', code + ': preview');
      await app.click('#repository-import-cancel');
      await app.click(editButton(app, '工作'));
      equal([typed(app, 'name'), typed(app, 'category')], ['工作', '工作'], code + ': form');
      await app.click('#repository-cancel-edit');
    }
    noErrors(app);
  },
  async '英文和日文界面没有残留中文，切回中文后恢复'() {
    const app = await openRepositories([repo('A', { status: '进行中', priority: '高', tags: ['未完成'], category: '游戏' }), repo('B')]);
    await app.click(editButton(app, 'A'));
    const chinese = texts(app);
    await app.language('en');
    await wait(50);
    equal(texts(app).filter(text => HAN.test(text)), [], 'Chinese in English');
    await app.language('ja');
    await wait(50);
    const same = ['高', '中', '低', '保存']; // the same word in both languages
    equal(texts(app).filter(text => HAN.test(text) && chinese.includes(text) && !same.includes(text)), [], 'Chinese in Japanese');
    await app.language('zh');
    await wait(50);
    equal(texts(app), chinese, 'Chinese again');
  },
  async '各种提示也有英文和日文；切换语言后，已显示的提示跟着改变，填写的内容还在'() {
    const app = await openRepositories([repo('A')]);
    for (const [answer] of FAILURES) {
      await app.language('en');
      const stop = answerWith(app.cloud, 'PUT', answer);
      await edit(app, 'A', { notes: 'TYPED' });
      check(message(app) && !HAN.test(message(app)), 'English', message(app));
      const english = message(app);
      await app.language('ja');
      check(message(app) !== english && /[\u3040-\u30ff]/.test(message(app)), 'Japanese', message(app));
      equal([typed(app, 'notes'), isShown(app, EDITOR)], ['TYPED', true], 'input');
      stop();
    }
    await app.language('en');
    await fillIn(app, { url: 'x' });
    await save(app);
    contains(message(app), 'valid GitHub', 'address');
    await importFile(app, '{broken');
    contains(message(app), 'Invalid JSON', 'file');
    app.answer = false;
    await remove(app, 'A');
    await app.click('#repository-clear');
    equal(app.questions.filter(question => HAN.test(question)), [], 'questions');
  },
  async '自带的分类和“未完成”标记按界面语言显示和填写，保存的仍是中文'() {
    const app = await openRepositories([repo('A', { category: '游戏', tags: ['未完成', 'T'] })]);
    await app.language('en');
    contains(card(app, 'A').textContent, 'Game', 'card');
    await app.click(editButton(app, 'A'));
    equal([typed(app, 'category'), typed(app, 'tags')], ['Games', 'Unfinished, T'], 'form');
    await fillIn(app, { notes: 'N' });
    await save(app);
    equal([savedRepo(app, 'A').category, savedRepo(app, 'A').tags], ['游戏', ['未完成', 'T']], 'unchanged');
    await add(app, { name: 'NEW', url: URL_NEW, category: 'Knowledge', tags: 'Unfinished' });
    equal([savedRepo(app, 'NEW').category, savedRepo(app, 'NEW').tags, statistics(app)[4]], ['知识管理', ['未完成'], 2], 'new');
    await search(app, 'games');
    equal(names(app), ['A'], 'found by the shown name');
  }
};
