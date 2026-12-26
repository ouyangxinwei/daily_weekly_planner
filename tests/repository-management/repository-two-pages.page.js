// The same account in two pages (A10). Run as a part of repository-management.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { offline } from '../shared/fake-cloud.js';
import {
  add, answerWith, confirmImport, edit, editButton, EDITOR, file, fillIn, importFile, isShown, message, names, openRepositories, PREVIEW, previewNumbers,
  remove, repo, requests, save, saved, savedNames, savedRepo, twoPages, USER
} from './repository-helpers.js';

// Another device changes the cloud list while the page shows the old one.
const elsewhere = (app, change) => { app.cloud.lists[USER] = change(saved(app)); };

export const tests = {
  async '两个页面轮流新增、编辑、删除和导入：各自的修改都保留'() {
    await twoPages([repo('A'), repo('B'), repo('C')], async (app, other) => {
      await add(app, { name: 'FROM-1', url: 'https://github.com/test/one' });
      await add(other, { name: 'FROM-2', url: 'https://github.com/test/two' });
      await remove(app, 'A');
      await edit(other, 'B', { notes: 'EDITED' });
      await importFile(app, file([repo('FILE')]));
      await confirmImport(app);
      await remove(other, 'C');
      equal(savedNames(app), ['B', 'FROM-1', 'FROM-2', 'FILE'], 'cloud');
      equal([savedRepo(app, 'B').notes, names(other).length], ['EDITED', 4], 'edited, and the page shows the merged list');
    });
  },
  async '两边编辑同一个仓库的不同内容：都保留；同一项内容以后保存的为准'() {
    await twoPages([repo('A', { notes: 'N' })], async (app, other) => {
      await app.click(editButton(app, 'A'));
      await fillIn(app, { notes: 'LATER' });
      await edit(other, 'A', { status: '已完成', tags: 'T', notes: 'EARLIER' });
      await save(app);
      const { status, tags, notes } = savedRepo(app, 'A');
      equal([status, tags, notes], ['已完成', ['T'], 'LATER'], 'saved');
    });
  },
  async '正在编辑的仓库在另一处被删除：保存为一条，填写的内容不丢失'() {
    const app = await openRepositories([repo('A', { tags: ['T'] }), repo('B')]);
    await app.click(editButton(app, 'A'));
    await fillIn(app, { notes: 'TYPED' });
    elsewhere(app, list => list.filter(item => item.name !== 'A'));
    await save(app);
    equal([savedNames(app), savedRepo(app, 'A').notes, savedRepo(app, 'A').tags], [['B', 'A'], 'TYPED', ['T']], 'saved');
  },
  async '要删除的仓库已在另一处删除：清单更新，其他仓库不受影响，不出错'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    elsewhere(app, () => [repo('B'), repo('NEW')]);
    await remove(app, 'A');
    equal([savedNames(app), names(app)], [['B', 'NEW'], ['B', 'NEW']], 'cloud and page');
    noErrors(app);
  },
  async '新增的网址刚在另一处加入：拒绝保存，清单更新，输入保留'() {
    const app = await openRepositories([]);
    elsewhere(app, () => [repo('THERE')]);
    await add(app, { name: 'NEW', url: 'https://github.com/test/there' });
    contains(message(app), 'THERE', 'reason');
    equal([savedNames(app), names(app), isShown(app, EDITOR)], [['THERE'], ['THERE'], true], 'cloud, page and form');
  },
  async '清空时云端清单已有变化：显示新清单，用新的条数再问一次'() {
    const app = await openRepositories([repo('A')]);
    elsewhere(app, list => [...list, repo('B')]);
    app.page.confirm = question => { app.questions.push(question); return app.questions.length < 2; };
    await app.click('#repository-clear');
    equal(app.questions.length, 2, 'questions');
    contains(app.questions[1] || '', '2 条', 'new number');
    equal([savedNames(app), names(app)], [['A', 'B'], ['A', 'B']], 'the second question was refused');
    app.page.confirm = () => true;
    await app.click('#repository-clear');
    equal(saved(app), [], 'cleared');
  },
  async '确认导入时云端清单已有变化：结果不同就先更新预览，再次确认后才保存'() {
    const app = await openRepositories([repo('A')]);
    await importFile(app, file([repo('NEW')]));
    elsewhere(app, () => [repo('A'), repo('NEW', { notes: 'THERE' })]);
    await confirmImport(app);
    equal([previewNumbers(app), isShown(app, PREVIEW), savedRepo(app, 'NEW').notes], [[0, 1, 0], true, 'THERE'], 'new preview, nothing saved');
    contains(message(app), '再次确认', 'explained');
    await confirmImport(app);
    equal([savedRepo(app, 'NEW').notes, isShown(app, PREVIEW)], ['', false], 'imported');
    await importFile(app, file([repo('LAST')]));
    elsewhere(app, list => [...list, repo('OTHER')]);
    await confirmImport(app);
    equal(savedNames(app), ['A', 'NEW', 'OTHER', 'LAST'], 'the same result: saved at once');
  },
  async '保存前读取失败时不写入云端；每次保存只多用一次请求'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    const before = requests(app).length;
    await remove(app, 'A');
    equal(requests(app).slice(before).map(request => request.method), ['GET', 'PUT'], 'requests of one change');
    const stop = answerWith(app.cloud, 'GET', offline);
    await remove(app, 'B');
    contains(message(app), '云端连接失败', 'reason');
    equal([requests(app, 'PUT').length, names(app)], [1, ['B']], 'nothing is written');
    stop();
    await wait(20);
    await remove(app, 'B');
    check(!saved(app).length, 'usable again');
  }
};
