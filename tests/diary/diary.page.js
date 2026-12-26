// Page tests of the Diary, in the order in which they run.
import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { tests as editTests } from './diary-edit.page.js';
import { tests as errorTests } from './diary-errors.page.js';
import { tests as twoPagesTests } from './diary-two-pages.page.js';
import { tests as viewTests } from './diary-views.page.js';

const DIALOG = '#diary-dialog', FORM = '#diary-form';

async function openDiary(options) {
  const app = await openApp(options);
  await app.click('#module-diary');
  return app;
}
async function fillEntry(app, { title = 'NEW', tags = '' }) {
  await app.click('#diary-new-entry');
  const fields = app.$(FORM).elements;
  fields.title.value = title;
  fields.tags.value = tags;
}
const save = app => app.click(FORM + ' [type="submit"]');

const basicTests = {
  async '每次进入都重新读取'() {
    const app = await openDiary();
    const count = () => app.cloud.find('planner_diary_list').length;
    equal(count(), 1, 'first visit');
    contains(app.text('#development-diary'), 'DIARY-ONE', 'the entry is shown');
    await app.click('#module-plan');
    await app.click('#module-diary');
    equal(count(), 2, 'second visit');
    noErrors(app);
  },
  async '标签超过 5 个时提示，不会丢弃'() {
    const app = await openDiary();
    await fillEntry(app, { tags: 'a b c d e f' });
    await save(app);
    check(app.$(DIALOG).open, 'the form stays open');
    equal(app.cloud.find('planner_diary_create').length, 0, 'nothing is saved');
  },
  async '保存 5 个标签，重复的只算一次'() {
    const app = await openDiary();
    await fillEntry(app, { tags: 'a b b，c d e' });
    await save(app);
    equal(app.cloud.find('planner_diary_create')[0]?.body.p_tags, ['a', 'b', 'c', 'd', 'e'], 'saved tags');
    check(!app.$(DIALOG).open, 'the form is closed');
  },
  async '连点保存只新增一条'() {
    const app = await openDiary();
    const held = app.cloud.hold('planner_diary_create');
    await fillEntry(app, {});
    await save(app);
    await held.reached;
    await save(app);
    app.$(FORM).requestSubmit();
    held.release();
    await app.click('#module-diary');
    equal(app.cloud.find('planner_diary_create').length, 1, 'one entry');
  }
};

export const tests = { ...basicTests, ...viewTests, ...editTests, ...errorTests, ...twoPagesTests };
