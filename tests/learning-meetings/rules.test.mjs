// Reading records and writing calendar files, without a page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toIcs } from '../../src/learning-meetings/meetings-ics.js';
import { aiPrompt, isPast, monthRange, normalize, parseImport, readStored, todayJst } from '../../src/learning-meetings/meetings-model.js';
import { dictionaries } from '../../src/learning-meetings/meetings-text.js';

const DATE = '2026-12-01';
const read = fields => normalize({ title: 'T', startDate: DATE, ...fields });
const each = (field, cases, result = field) => Object.entries(cases).forEach(([value, expected]) =>
  assert.equal(read({ [field]: value })[result], expected, field + ' ' + value));

// The lines of the file, with folded lines joined again.
const lines = (fields, id) => toIcs([{ ...read(fields), ...(id ? { id } : {}) }]).replace(/\r\n /g, '').split('\r\n');
const line = (fields, name) => lines(fields).find(entry => entry.startsWith(name))?.slice(name.length);
const times = fields => [line(fields, 'DTSTART'), line(fields, 'DTEND')];

test('field names in snake_case and camelCase give the same meeting', () => {
  const values = { start_date: DATE, start_time: '10:00', end_date: '2026-12-03', end_time: '11:00', fee_type: 'paid', reminder_minutes: 5 };
  const camel = Object.fromEntries(Object.entries(values).map(([key, value]) => [key.replace(/_(.)/g, (_, letter) => letter.toUpperCase()), value]));
  const clean = fields => { const { id, createdAt, updatedAt, ...rest } = normalize({ title: 'T', ...fields }); return rest; };
  assert.deepEqual(clean(values), clean(camel));
  assert.deepEqual(clean(values), {
    title: 'T', startDate: DATE, startTime: '10:00', endDate: '2026-12-03', endTime: '11:00', location: '', cost: '', feeType: 'paid',
    description: '', url: '', region: 'other', format: 'offline', reminderMinutes: 5
  });
  assert.deepEqual([normalize({ name: 'N', date: DATE }).title, normalize({ title: '', summary: 'S', startDate: '', start_date: DATE }).title], ['N', 'S']);
});

test('region, format and fee: every name of the interface and common other names', () => {
  each('region', {
    tokyo: 'tokyo', Tokyo: 'tokyo', 东京: 'tokyo', 東京: 'tokyo', 東京都: 'tokyo', '线下-东京': 'tokyo', yokohama: 'yokohama', 横滨: 'yokohama', 横浜: 'yokohama', 横浜市: 'yokohama',
    Online: 'online', 线上: 'online', 線上: 'online', オンライン: 'online', 其他地区: 'other', 'Other area': 'other', その他の地域: 'other', 大阪: 'other', constructor: 'other'
  });
  each('format', {
    offline: 'offline', 线下: 'offline', 'In person': 'offline', 会場: 'offline', オフライン: 'offline', live: 'live', 线上直播: 'live', 'Live online': 'live', ライブ配信: 'live',
    RECORDED: 'recorded', 录播: 'recorded', 録画: 'recorded', 録画配信: 'recorded', hybrid: 'hybrid', 线上线下: 'hybrid', 混合: 'hybrid', ハイブリッド: 'hybrid', toString: 'offline'
  });
  each('fee_type', { free: 'free', PAID: 'paid', 无料: 'free', 免费: 'free', 無料: 'free', 有料: 'paid', 付费: 'paid', unknown: 'unknown', '': 'unknown' }, 'feeType');
  assert.deepEqual([read({ region: 'online' }).format, read({ region: 'online', format: '会場' }).format], ['live', 'offline']);
});

test('without a fee type, the cost decides', () => {
  each('cost', {
    無料: 'free', 免费: 'free', 'Free entry': 'free', '0円': 'free', '¥0': 'free', '0元': 'free', 0: 'free', '０円': 'free',
    '1,000円': 'paid', '¥1,000': 'paid', '10円': 'paid', '3000': 'paid', 有料: 'paid', '': 'unknown', 要確認: 'unknown'
  }, 'feeType');
  assert.equal(read({ cost: '無料', feeType: 'paid' }).feeType, 'paid');
});

test('dates and times in other notations', () => {
  const start = value => normalize({ title: 'T', start_date: value })?.startDate;
  for (const value of ['2026-12-01', '2026/12/1', '2026.12.01', '2026年12月1日', '2026-12-01T10:00:00+09:00', ' 2026-12-01 ']) assert.equal(start(value), DATE, value);
  for (const value of ['2026-02-29', '2026-13-01', '12/01', 'soon', '', null, 5]) assert.equal(start(value), undefined, String(value));
  each('startTime', {
    '9:05': '09:05', '09:05:30': '09:05', '14：30': '14:30', '14時30分': '14:30', '14点': '14:00', '14時半': '14:30', '2:30 PM': '14:30', '12:15 am': '00:15', '12:00 PM': '12:00', '9 AM': '09:00',
    '午後2時': '14:00', '下午2:30': '14:30', '午前9時30分': '09:30', '24:00': '', '10:60': '', 未定: '', '': ''
  });
});

test('an end that makes no sense is left out', () => {
  assert.equal(read({ endDate: '2026-11-30' }).endDate, '');
  assert.equal(read({ endDate: DATE }).endDate, '');
  assert.equal(read({ endTime: '10:00' }).endTime, '');
});

test('reminder: 0 to 10080 minutes, otherwise 15', () => {
  for (const [value, expected] of [[0, 0], [10080, 10080], ['30', 30], [undefined, 15], [null, 15], ['', 15], [10081, 15], [-1, 15], [1.5, 15], ['x', 15]]) {
    assert.equal(read({ reminderMinutes: value }).reminderMinutes, expected, String(value));
  }
});

test('only web addresses are kept; a missing https is added', () => {
  each('url', { 'https://a.jp/x': 'https://a.jp/x', 'http://a.jp': 'http://a.jp', 'a.jp/x?y=1': 'https://a.jp/x?y=1', 'javascript:alert(1)': '', 'data:text/html,x': '', 'no link': '', '': '' });
});

test('long texts are cut at the limits', () => {
  const long = 'x'.repeat(6000), entry = read({ title: long, location: long, cost: long, description: long });
  assert.deepEqual([entry.title, entry.location, entry.cost, entry.description].map(text => text.length), [300, 500, 200, 5000]);
});

test('ids of files: own ids stay, other and repeated ids are replaced', () => {
  const source = [['lm-1', 'A'], ['lm-1', 'B'], [7, 'C'], [7, 'D'], ['x', 'E'], [undefined, 'F'], ['lm-used', 'G']].map(([id, title]) => ({ id, title, startDate: DATE }));
  const { ok } = parseImport(JSON.stringify(source), null, [{ ...read({ title: 'USED' }), id: 'lm-used' }]);
  assert.equal(ok[0].id, 'lm-1');
  assert.equal(new Set([...ok.map(entry => entry.id), 'lm-used']).size, 8);
  assert.ok(ok.every(entry => entry.id.startsWith('lm-')));
});

test('times of creation and change stay, also when they are numbers', () => {
  const time = '2026-11-01T00:00:00.000Z';
  for (const value of [time, Date.parse(time)]) assert.deepEqual([read({ createdAt: value }).createdAt, read({ updatedAt: value }).updatedAt], [time, time]);
  assert.ok(Date.parse(read({ createdAt: 'x' }).createdAt) > Date.parse('2026-01-01'));
});

test('month filter: meetings that touch the month', () => {
  const names = (month, list) => parseImport(JSON.stringify(list.map(([start, end], index) => ({ title: String(index), start_date: start, end_date: end }))), month, []);
  const { ok, outside } = names('2026-12', [['2026-11-30'], ['2026-12-01'], ['2026-12-31'], ['2027-01-01'], ['2026-11-01', '2026-12-01'], ['2026-11-01', '2027-02-01'], ['2026-11-01', '2026-11-30']]);
  assert.deepEqual([ok.map(entry => entry.title), outside], [['1', '2', '4', '5'], 3]);
  assert.equal(monthRange('2028-02').end, '2028-02-29');
  assert.equal(monthRange('2026-1'), null);
});

test('prompt: month, year and text', () => {
  const prompt = aiPrompt('2026-02', ' TEXT ');
  for (const part of ['2026 年 2 月', '2026-02-01 ～ 2026-02-28', '年份按 2026 年', '"""\nTEXT\n"""']) assert.ok(prompt.includes(part), part);
});

test('past means that the last day is over in Japan', () => {
  const yesterday = new Date(Date.parse(todayJst()) - 86400000).toISOString().slice(0, 10);
  assert.deepEqual([{ startDate: todayJst() }, { startDate: yesterday }, { startDate: yesterday, endDate: todayJst() }].map(isPast), [false, true, false]);
});

test('calendar: Japan time becomes UTC, also over a change of day, month or year', () => {
  assert.deepEqual(times({ startTime: '10:00', endTime: '11:30' }), [':20261201T010000Z', ':20261201T023000Z']);
  assert.deepEqual(times({ startTime: '08:59', endTime: '09:00' }), [':20261130T235900Z', ':20261201T000000Z']);
  assert.deepEqual(times({ startDate: '2027-01-01', startTime: '00:00', endTime: '01:00' }), [':20261231T150000Z', ':20261231T160000Z']);
  assert.deepEqual(times({ startTime: '22:00', endDate: '2026-12-02', endTime: '01:00' }), [':20261201T130000Z', ':20261201T160000Z']);
});

test('calendar: without an end it takes 60 minutes', () => {
  assert.deepEqual(times({ startTime: '23:30' }), [':20261201T143000Z', ':20261201T153000Z']);
  assert.deepEqual(times({ startTime: '10:00', endDate: '2026-12-03' }), [':20261201T010000Z', ':20261201T020000Z']);
  assert.match(line({ startTime: '10:00', endDate: '2026-12-03' }, 'DESCRIPTION:'), /2026-12-03/);
});

test('calendar: the end is never before the start', () => {
  assert.deepEqual(times({ startTime: '22:00', endTime: '01:00' }), [':20261201T130000Z', ':20261201T160000Z'], 'imported: past midnight');
  assert.deepEqual(times({ startTime: '10:00', endTime: '10:00' }), [':20261201T010000Z', ':20261201T020000Z'], 'same time');
});

test('calendar: whole days end on the day after', () => {
  assert.deepEqual(times({}), [';VALUE=DATE:20261201', ';VALUE=DATE:20261202']);
  assert.deepEqual(times({ endDate: '2026-12-31' }), [';VALUE=DATE:20261201', ';VALUE=DATE:20270101']);
  assert.deepEqual(times({ startDate: '2028-02-28' }), [';VALUE=DATE:20280228', ';VALUE=DATE:20280229']);
});

test('calendar: reminder, address and place only when there are some', () => {
  const full = lines({ reminderMinutes: 30, url: 'https://a.jp', location: 'P', cost: '100円' });
  for (const entry of ['TRIGGER:-PT30M', 'URL:https://a.jp', 'LOCATION:P', 'BEGIN:VALARM', 'END:VALARM']) assert.ok(full.includes(entry), entry);
  assert.match(full.find(entry => entry.startsWith('DESCRIPTION:')), /100円\\nhttps:\/\/a\.jp$/);
  assert.equal(lines({ reminderMinutes: 0 }).some(entry => /VALARM|URL|LOCATION|DESCRIPTION/.test(entry)), false);
});

test('calendar: special characters are escaped and cannot add lines', () => {
  assert.equal(line({ title: 'a,b;c\\d' }, 'SUMMARY:'), 'a\\,b\\;c\\\\d');
  assert.equal(line({ description: '1\r\n2\n3\r4', reminderMinutes: 0 }, 'DESCRIPTION:'), '1\\n2\\n3\\n4');
  const evil = lines({ title: 'a\rEND:VEVENT', url: 'https://a.jp/\nEND:VEVENT', location: 'x\u0000\u0007y' }, 'lm-1\r\nEND:VEVENT');
  assert.equal(evil.filter(entry => entry === 'END:VEVENT').length, 1);
  assert.ok(evil.every(entry => !/[\u0000-\u0008\u000a-\u001f]/.test(entry)));
});

test('calendar: long lines are folded at 75 bytes without cutting a character', () => {
  const title = '学習会議🎉，'.repeat(40), file = toIcs([read({ title })]);
  assert.ok(file.split('\r\n').every(entry => new TextEncoder().encode(entry).length <= 75));
  assert.ok(!file.includes('\ufffd') && file.isWellFormed() && file.split('\r\n').every(entry => entry.isWellFormed()));
  assert.ok(file.replace(/\r\n /g, '').includes('SUMMARY:' + title));
});

test('calendar: one file for several meetings', () => {
  const file = toIcs([read({ title: 'A' }), read({ title: 'B' })]);
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 2);
  assert.equal(new Set(file.match(/^UID:.*$/gm)).size, 2);
  assert.ok(file.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && file.endsWith('END:VCALENDAR\r\n'));
});

test('stored records: repeated ids are separated, always in the same way', () => {
  const text = JSON.stringify(['a', 'a', 'b', 'a', 5].map(id => ({ id, title: 'T', startDate: DATE })));
  assert.deepEqual(readStored(text).map(entry => entry.id), ['a', 'a-2', 'b', 'a-3', '5']);
  assert.deepEqual(readStored(text).map(entry => entry.id), readStored(text).map(entry => entry.id));
  for (const wrong of ['{', '{}', 'null', '[null]', JSON.stringify([{ id: 'a', title: '', startDate: DATE }])]) assert.throws(() => readStored(wrong));
});

test('texts: every text exists in the three languages, with the same places to fill in', () => {
  const places = text => (text.match(/\{\w+\}/g) || []).sort();
  for (const [key, text] of Object.entries(dictionaries.zh)) {
    for (const language of ['en', 'ja']) assert.deepEqual(places(dictionaries[language][key] ?? 'missing {missing}'), places(text), language + ' ' + key);
  }
  for (const language of ['en', 'ja']) assert.equal(Object.keys(dictionaries[language]).length, Object.keys(dictionaries.zh).length);
});
