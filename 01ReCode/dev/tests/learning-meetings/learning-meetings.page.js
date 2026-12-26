import { openApp, until } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { day } from '../shared/data.js';

const KEY = 'planner:learning_meetings';
const ROOT = '#learning-meetings-root';
const FORM = '.lm-form';
const stored = () => JSON.parse(localStorage.getItem(KEY) || '[]');

async function openMeetings(storage) {
  const app = await openApp({ storage });
  await app.click('#open-learning-meetings');
  return app;
}
async function openForm(app, values) {
  await app.click(ROOT + ' .lm-toolbar button.primary');
  Object.entries(values).forEach(([name, value]) => { app.$(FORM).elements[name].value = value; });
}
const lastPrimary = app => app.$$(ROOT + ' button.primary').at(-1);

export const tests = {
  async '检查失败时说明原因，输入的内容还在'() {
    const app = await openMeetings();
    await openForm(app, { startDate: day(1), location: 'PLACE' });
    await app.submit(FORM);
    contains(app.text(ROOT), '请填写名称', 'message');
    equal(app.$(FORM).elements.location.value, 'PLACE', 'input is kept');
  },
  async '同一天的结束时间不能早于开始时间，跨日可以'() {
    const app = await openMeetings();
    await openForm(app, { title: 'M', startDate: day(1), startTime: '15:00', endTime: '14:00' });
    await app.submit(FORM);
    contains(app.text(ROOT), '结束时间不能早于开始时间', 'message');
    app.$(FORM).elements.endDate.value = day(2);
    await app.submit(FORM);
    equal(stored().map(meeting => meeting.title), ['M'], 'saved over two days');
  },
  async '切换语言时保留表单和粘贴的内容'() {
    const app = await openMeetings();
    await openForm(app, { title: 'TYPED' });
    await app.language('en');
    equal(app.$(FORM).elements.title.value, 'TYPED', 'form');
    await app.click('#workspace-plan');
    await app.click('#open-learning-meetings');
    await app.click(app.$$(ROOT + ' .lm-toolbar button')[1]);
    await app.type('.lm-paste', '[{"title":"P"}]');
    await app.language('ja');
    equal(app.$('.lm-paste').value, '[{"title":"P"}]', 'pasted text');
    noErrors(app);
  },
  async '数据损坏时不覆盖；恢复前先下载原文'() {
    const app = await openMeetings({ [KEY]: '{broken' });
    equal(localStorage.getItem(KEY), '{broken', 'the original is kept');
    const downloads = app.catchDownloads();
    const createElement = app.doc.createElement.bind(app.doc);
    app.doc.createElement = tag => {
      const element = createElement(tag);
      if (tag === 'input') element.click = () => app.chooseFile(element, 'backup.json', JSON.stringify([{ title: 'RESTORED', startDate: day(1) }]));
      return element;
    };
    await app.click(ROOT + ' button');
    await until(() => app.$('.lm-preview'), 'the import preview');
    await app.click(lastPrimary(app));
    check(downloads.some(name => name.includes('before-recovery')), 'original text is downloaded', downloads);
    equal(stored().map(meeting => meeting.title), ['RESTORED'], 'restored data');
  }
};
