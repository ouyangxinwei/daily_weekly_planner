// The runtime log page: list, filters, detail, export, clearing and what must not be written.
import { catchFiles, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { messages, openLogs, rows } from './platform-helpers.js';

const SAMPLE = [
  ['INFO', 'Planner', 'INFO-ONE'],
  ['WARN', 'Weather', 'WARN-ONE'],
  ['ERROR', 'Diary', 'ERROR-ONE', { error: 'DETAIL-TEXT' }]
];
const text = async app => JSON.stringify(await app.page.AppLogger.list({}));

async function filter(app, selector, value) {
  await app.type(selector, value, 'change');
  await wait(100);
}

export const tests = {
  async '按时间倒序列出记录，并显示各类数量'() {
    const app = await openLogs({ records: SAMPLE });
    equal(messages(app), ['ERROR-ONE', 'WARN-ONE', 'INFO-ONE'], 'newest first');
    equal(['total', 'errors', 'warnings', 'count'].map(name => app.text('#runtime-log-' + name)), ['3', '1', '1', '3'], 'numbers');
    noErrors(app);
  },
  async '按等级、模块、日期和文字筛选'() {
    const app = await openLogs({ records: SAMPLE });
    await filter(app, '#runtime-log-level', 'WARN');
    equal(messages(app), ['WARN-ONE'], 'level');
    await filter(app, '#runtime-log-level', '');
    await filter(app, '#runtime-log-module', 'Diary');
    equal(messages(app), ['ERROR-ONE'], 'module');
    await filter(app, '#runtime-log-module', '');
    await filter(app, '#runtime-log-to', '2000-01-01');
    contains(app.text('#runtime-log-list'), '没有符合条件', 'date');
    await filter(app, '#runtime-log-to', '');
    await app.type('#runtime-log-search', 'detail-text');
    await wait(300);
    equal(messages(app), ['ERROR-ONE'], 'search looks in the details, without case');
    equal(app.text('#runtime-log-total'), '3', 'the total is not filtered');
  },
  async '点开记录显示详情和同一操作的记录；重新打开时详情关闭'() {
    const app = await openLogs();
    const logger = app.page.AppLogger;
    await logger.end(logger.start('Cloud', 'upload'), 'SUCCESS');
    await app.click('#runtime-log-refresh');
    await app.click(rows(app)[0]);
    check(app.visible('#runtime-log-detail'), 'detail is shown');
    contains(app.text('#runtime-log-chain'), '2 条', 'both records of the operation');
    await app.click('#runtime-log-close');
    await app.click('#open-runtime-logs');
    check(!app.visible('#runtime-log-detail'), 'detail is closed');
  },
  async '导出 JSON 和 CSV 只包含筛选结果'() {
    const app = await openLogs({ records: SAMPLE });
    const files = catchFiles(app);
    await filter(app, '#runtime-log-level', 'ERROR');
    await app.click('#runtime-log-export-json');
    await app.click('#runtime-log-export-csv');
    equal(files.map(file => file.name.split('.').pop()), ['json', 'csv'], 'two files');
    equal(JSON.parse(files[0].text).logs.map(item => item.message), ['ERROR-ONE'], 'JSON');
    check(files[1].text.includes('ERROR-ONE') && !files[1].text.includes('WARN-ONE'), 'CSV', files[1].text);
  },
  async '清空前先确认；取消时保留'() {
    const app = await openLogs({ records: SAMPLE });
    app.answer = false;
    await app.click('#runtime-log-clear');
    equal(rows(app).length, 3, 'kept');
    app.answer = true;
    await app.click('#runtime-log-clear');
    await wait(100);
    equal(app.text('#runtime-log-total'), '0', 'empty');
  },
  async 'DEBUG 默认不记录，打开后记录'() {
    const app = await openLogs();
    await app.page.AppLogger.debug('Test', 'test', 'HIDDEN');
    await app.click('#runtime-log-debug');
    await app.page.AppLogger.debug('Test', 'test', 'SHOWN');
    await app.click('#runtime-log-refresh');
    check(messages(app).includes('SHOWN') && !messages(app).includes('HIDDEN'), 'only after turning it on', messages(app));
  },
  async '日志中不保存密码和认证内容'() {
    const app = await openLogs();
    const basic = btoa('user:SECRET-4');
    const logger = app.page.AppLogger;
    await logger.error('Test', 'test', 'password=SECRET-1 Authorization: Basic ' + basic, {
      password: 'SECRET-2', p_password: 'SECRET-2', nested: { apiKey: 'SECRET-2' },
      error: new Error('request {"p_password":"SECRET-3"} with Basic ' + basic)
    });
    const saved = await text(app);
    check(!/SECRET-\d/.test(saved) && !saved.includes(basic), 'nothing secret is saved', saved);
    contains(saved, '[REDACTED]', 'the record is kept');
    await logger.info('Test', 'test', 'Basic settings were loaded');
    contains(await text(app), 'Basic settings were loaded', 'ordinary words stay');
  },
  async '记录的内容不被翻译，也不当作网页代码'() {
    const app = await openLogs({ records: [['ERROR', 'Test', '删除'], ['ERROR', 'Test', '<img src=x onerror=alert(1)>']] });
    await app.language('en');
    await app.click('#runtime-log-refresh');
    check(messages(app).includes('删除'), 'the message stays as written', messages(app));
    await app.click(rows(app)[1]);
    contains(app.text('#runtime-log-detail'), '删除', 'detail');
    equal(app.$$('#runtime-log-dialog img, #runtime-log-detail img').length, 0, 'no element is made');
  },
  async '浏览器数据库不可用时改用内存，清空仍然有效'() {
    const app = await openLogs({ blockDatabase: true, records: SAMPLE });
    contains(app.text('#runtime-log-storage'), '内存降级模式', 'mode');
    equal(rows(app).length, 3, 'records are shown');
    await app.click('#runtime-log-clear');
    await wait(100);
    equal(app.text('#runtime-log-total'), '0', 'cleared');
    check(!app.questions.some(question => question.includes('无法清空')), 'no error message', app.questions);
    noErrors(app);
  }
};
