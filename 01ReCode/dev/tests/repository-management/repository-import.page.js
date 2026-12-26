// Export and import. Run as a part of repository-management.page.js.
import { catchFiles, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { offline } from '../shared/fake-cloud.js';
import {
  answerWith, card, confirmImport, file, importFile, isShown, many, message, names, openRepositories, PREVIEW, previewNumbers, remove, repo, requests,
  saved, savedNames, savedRepo, search, STAMP
} from './repository-helpers.js';

const OLD = '2025-01-02T03:04:05.678Z';
const FULL = [
  repo('A', { defaultBranch: 'dev', category: '工作', techStack: ['JS', 'JS'], status: '未完成', priority: '高', tags: ['未完成', 'x, y'], notes: 'L1\nL2 "q" 🎉', createdAt: OLD, updatedAt: OLD }),
  repo('B', { status: '已完成', priority: '低' }), repo('C')
];
const details = app => app.$('#repository-import-details').textContent;

async function exported(app) {
  const files = catchFiles(app);
  await app.click('#repository-export');
  await wait(50);
  return files[0];
}

export const tests = {
  async '导出：包含全部仓库，也包含筛选掉的；导入到空清单后数据相同'() {
    const app = await openRepositories(FULL);
    await search(app, 'nothing');
    const { name, text } = await exported(app);
    check(/^oooo_repositories_\d{4}-\d\d-\d\d\.json$/.test(name), 'file name', name);
    const { exportedAt, ...content } = JSON.parse(text);
    check(Date.now() - Date.parse(exportedAt) < 10000, 'time of the export', exportedAt);
    equal(content, { type: 'oooo.repository-management', version: 1, repositories: FULL }, 'content');
    const other = await openRepositories([]);
    await importFile(other, text);
    equal(previewNumbers(other), [3, 0, 0], 'preview');
    await confirmImport(other);
    equal([saved(other), message(other), isShown(other, PREVIEW)], [FULL, '导入完成。', false], 'imported');
    noErrors(other);
  },
  async '导出后再导入同一份清单：全部跳过，数据不变，不写入云端'() {
    const app = await openRepositories(FULL);
    const { text } = await exported(app);
    await importFile(app, text);
    equal(previewNumbers(app), [0, 0, 3], 'preview');
    await confirmImport(app);
    equal([saved(app), requests(app, 'PUT').length, isShown(app, PREVIEW)], [FULL, 0, false], 'unchanged');
  },
  async '预览新增、更新、跳过的名称；确认前不保存；更新时保留原编号和创建时间；只在云端的保留'() {
    const mine = repo('MINE'), same = repo('SAME', { notes: 'x' });
    const app = await openRepositories([mine, repo('BY-ID', { createdAt: OLD }), repo('BY-URL', { createdAt: OLD }), same]);
    await importFile(app, file([
      repo('BY-ID-2', { id: 'id-BY-ID', notes: 'FILE' }), repo('BY-URL-2', { id: 'other', url: 'https://github.com/TEST/by-url', status: '已完成' }),
      { ...same, updatedAt: OLD }, repo('NEW', { createdAt: OLD, updatedAt: OLD })
    ]));
    equal([previewNumbers(app), savedNames(app), requests(app, 'PUT').length], [[1, 2, 1], ['MINE', 'BY-ID', 'BY-URL', 'SAME'], 0], 'preview');
    const [added, updated, skipped] = details(app).split('\n');
    contains(added, 'NEW', 'added');
    contains(updated, 'BY-ID-2、BY-URL-2', 'updated');
    contains(skipped, 'SAME', 'skipped');
    await confirmImport(app);
    equal(savedNames(app), ['MINE', 'BY-ID-2', 'BY-URL-2', 'SAME', 'NEW'], 'saved');
    const byId = savedRepo(app, 'BY-ID-2'), byUrl = savedRepo(app, 'BY-URL-2');
    equal([byId.id, byId.createdAt, byId.notes, byUrl.id, byUrl.createdAt, byUrl.status], ['id-BY-ID', OLD, 'FILE', 'id-BY-URL', OLD, '已完成'], 'updated');
    equal([savedRepo(app, 'MINE'), savedRepo(app, 'SAME'), savedRepo(app, 'NEW').createdAt], [mine, same, OLD], 'the others');
    check(names(app).includes('NEW'), 'list');
    noErrors(app);
  },
  async '取消导入：数据不变；之后可以再选择同一个文件'() {
    const app = await openRepositories([repo('A')]);
    await importFile(app, file([repo('B')]));
    await app.click('#repository-import-cancel');
    equal([isShown(app, PREVIEW), savedNames(app), app.$('#repository-import-file').value], [false, ['A'], ''], 'cancelled');
    await confirmImport(app);
    equal(savedNames(app), ['A'], 'the closed preview does nothing');
    await importFile(app, file([repo('B')]));
    await confirmImport(app);
    equal(savedNames(app), ['A', 'B'], 'imported');
  },
  async '无效的文件全部拒绝，数据不变，之前的预览也关闭'() {
    const app = await openRepositories([repo('A')]);
    const bad = fields => file([repo('GOOD'), repo('BAD', fields)]);
    const cases = {
      'empty': '', 'broken JSON': '{', 'a list': [repo('B')], 'null': 'null', 'other type': file([], { type: 'planner' }), 'other version': file([], { version: 2 }),
      'no list': file('x'), 'no object': file([null]), 'no name': bad({ name: ' ' }), 'no address': bad({ url: '' }), 'other website': bad({ url: 'https://example.com/a/b' }),
      'same id': bad({ id: 'id-GOOD' }), 'same address': bad({ url: 'https://github.com/TEST/good' }), 'more than 1000': file(many(1001)),
      'long name': bad({ name: 'x'.repeat(121) }), 'long note': bad({ notes: 'x'.repeat(5001) }), 'many tags': bad({ tags: many(31).map(item => item.name) }), 'time': bad({ createdAt: 'yesterday' })
    };
    for (const [what, content] of Object.entries(cases)) {
      await importFile(app, file([repo('B')]));
      check(isShown(app, PREVIEW), 'preview of a good file');
      await importFile(app, content);
      equal(isShown(app, PREVIEW), false, what + ': preview');
      check(/[\u4e00-\u9fff]/.test(message(app)), what + ': explained in Chinese', message(app));
    }
    await confirmImport(app);
    equal([savedNames(app), requests(app, 'PUT').length], [['A'], 0], 'unchanged');
    noErrors(app);
  },
  async '无效文件的提示指出是第几条'() {
    const app = await openRepositories([]);
    await importFile(app, file([repo('A'), repo('B', { url: 'x' })]));
    contains(message(app), '第 2 条', 'message');
  },
  async '合并后超过 1000 条时拒绝；正好 1000 条可以'() {
    const app = await openRepositories(many(999));
    await importFile(app, file([repo('X'), repo('Y')]));
    contains(message(app), '1000', 'reason');
    check(!isShown(app, PREVIEW), 'no preview');
    await importFile(app, file([repo('X'), repo('R1', { notes: 'N' })]));
    await confirmImport(app);
    equal([saved(app).length, savedRepo(app, 'R1').notes], [1000, 'N'], 'imported');
  },
  async '同一条记录的编号和网址分别对应两个仓库：拒绝，不会丢失或写出重复的网址'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    await importFile(app, file([repo('MIXED', { id: 'id-A', url: repo('B').url })]));
    contains(message(app), 'MIXED', 'names it');
    equal([isShown(app, PREVIEW), savedNames(app)], [false, ['A', 'B']], 'refused');
  },
  async '文件中的两条对应同一个仓库：两条都保留，不会互相覆盖'() {
    const app = await openRepositories([repo('A')]);
    await importFile(app, file([repo('OLD-ADDRESS', { url: repo('A').url }), repo('MOVED', { id: 'id-A' })]));
    await confirmImport(app);
    equal(saved(app).map(item => [item.id, item.name, item.url]),
      [['id-A', 'MOVED', repo('MOVED').url], ['id-OLD-ADDRESS', 'OLD-ADDRESS', repo('A').url]], 'saved');
  },
  async '预览后清单有变化再确认：保留后来的修改，预览的数字同时更新'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    await importFile(app, file([repo('B', { notes: 'FILE' }), repo('NEW')]));
    equal(previewNumbers(app), [1, 1, 0], 'first');
    await remove(app, 'A');
    equal([previewNumbers(app), isShown(app, PREVIEW)], [[1, 1, 0], true], 'after deleting another one');
    await remove(app, 'B');
    equal(previewNumbers(app), [2, 0, 0], 'after deleting one of the file');
    await confirmImport(app);
    equal(savedNames(app), ['B', 'NEW'], 'A stays deleted');
  },
  async '导入时保存失败：清单不变，预览还在，可以再确认一次'() {
    const app = await openRepositories([repo('A')]);
    await importFile(app, file([repo('B')]));
    const stop = answerWith(app.cloud, 'PUT', offline);
    await confirmImport(app);
    contains(message(app), '云端连接失败', 'reason');
    equal([names(app), savedNames(app), isShown(app, PREVIEW)], [['A'], ['A'], true], 'unchanged');
    stop();
    app.$('#repository-import-confirm').click();
    await confirmImport(app);
    equal([savedNames(app), message(app)], [['A', 'B'], '导入完成。'], 'imported once');
  },
  async '预览打开时切换语言：文字改变，仍可以确认'() {
    const app = await openRepositories([]);
    await importFile(app, file([repo('B')]));
    await app.language('en');
    contains(details(app), 'Added: B', 'details');
    await confirmImport(app);
    equal(savedNames(app), ['B'], 'imported');
    check(card(app, 'B'), 'list');
  },
  async '只有必填内容的文件：编号由网址生成，其余使用默认值'() {
    const app = await openRepositories([]);
    await importFile(app, file([{ name: 'MIN', url: 'https://github.com/me/min.git', default_branch: 'main', tech_stack: 'JS, Go', status: 'x', priority: 'y' }]));
    await confirmImport(app);
    const { createdAt, updatedAt, ...rest } = savedRepo(app, 'MIN');
    const { createdAt: a, updatedAt: b, ...expected } = repo('MIN', { id: 'github:me/min', url: 'https://github.com/me/min', defaultBranch: 'main', techStack: ['JS', 'Go'] });
    equal(rest, expected, 'saved');
    check(createdAt > STAMP && updatedAt > STAMP, 'times', [createdAt, updatedAt]);
  }
};
