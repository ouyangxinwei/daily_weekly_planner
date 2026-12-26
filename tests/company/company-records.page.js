// Transactions, documents, attachments and cashflow. Run as a part of company.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { day } from '../shared/data.js';
import { offline } from '../shared/fake-cloud.js';
import {
  attachment, card, customer, documentOf, failure, fillIn, many, numbers, openCompany, press, project, saved, send, showTab, STORAGE, titles, transaction, writes
} from './company-helpers.js';

const LIST = '#cw-records-list';
const message = app => app.text('#cw-records-feedback');
const filter = async (app, name, value) => { await app.type('#cw-records-filter-' + name, value, 'change'); return titles(app, LIST).sort(); };
const search = async (app, text) => { await app.type('#cw-records-query', text); await send(app, '#cw-records-search'); return titles(app, LIST).sort(); };

async function openFiles(records) {
  const app = await openCompany(records, 'transactions');
  await press(app, card(app, LIST, 'X'), '附件');
  return app;
}
async function upload(app, name, content = '%PDF-1.4') {
  await app.chooseFile(app.$('#cw-files-input'), name, content);
  await app.click('#cw-files-upload');
  await wait(200);
  return app.text('#cw-files-feedback');
}

export const tests = {
  async '交易：新增、修改、删除；选择项目时自动记录客户'() {
    const app = await openCompany([customer('A'), project('P', 'A')], 'transactions');
    await app.click('#cw-records-new');
    await fillIn(app, { 'cw-rec-title': 'X', 'cw-rec-direction': 'expense', 'cw-rec-amount': '1,234.50', 'cw-rec-currency': 'USD', 'cw-rec-date': '2026-12-20', 'cw-rec-category': 'CAT', 'cw-rec-project': 'id-P' });
    await send(app, '#cw-records-form');
    const found = saved(app, 'X');
    equal([found?.amount, found?.currency, found?.status, found?.record_date, found?.data.direction], ['1234.5', 'USD', 'completed', '2026-12-20T00:00:00.000Z', 'expense'], 'saved');
    equal([found.parent_record_id, found.related_record_ids, found.data.customer_id, found.business_type], ['id-P', ['id-A'], 'id-A', 'trade'], 'relations');
    contains(card(app, LIST, 'X').textContent, '− USD 1,234.50', 'shown');
    equal(message(app), '已保存。', 'message');
    await press(app, card(app, LIST, 'X'), '编辑');
    equal([app.$('#cw-rec-amount').value, app.$('#cw-rec-date').value], ['1234.5', '2026-12-20'], 'the editor shows the record');
    await fillIn(app, { 'cw-rec-status': 'planned' });
    await send(app, '#cw-records-form');
    equal(saved(app, 'X').status, 'planned', 'changed');
    await press(app, card(app, LIST, 'X'), '删除');
    contains(app.questions.at(-1), 'X', 'the question names the record');
    equal([saved(app, 'X'), titles(app, LIST), message(app)], [undefined, [], '已删除。'], 'deleted');
    noErrors(app);
  },
  async '交易：金额不正确时不保存；保存失败时保留输入'() {
    const app = await openCompany([], 'transactions');
    await app.click('#cw-records-new');
    await fillIn(app, { 'cw-rec-title': 'X' });
    for (const amount of ['0', '-5', 'abc', '1.1234567']) {
      await fillIn(app, { 'cw-rec-amount': amount });
      await send(app, '#cw-records-form');
      contains(app.text('#cw-records-error'), '金额必须大于 0', amount);
    }
    equal(writes(app), [], 'nothing is sent');
    await fillIn(app, { 'cw-rec-amount': '5' });
    app.cloud.on('/records', ({ method }) => method === 'POST' && offline());
    await send(app, '#cw-records-form');
    contains(app.text('#cw-records-error'), '操作失败', 'reason');
    equal([app.$('#cw-records-editor').open, app.$('#cw-rec-amount').value, app.$('#cw-records-save').disabled], [true, '5', false], 'can be sent again');
  },
  async '交易：搜索、筛选和分页；合计按币种分开，包含全部筛选结果'() {
    const app = await openCompany([
      customer('A'), ...many(21, number => transaction('N' + number, '100')),
      transaction('OUT', '30', { direction: 'expense', data: { customer_id: 'id-A', category: 'RENT' } }), transaction('PLAN', '7', { status: 'planned' }),
      transaction('VOID', '999', { status: 'cancelled' }), transaction('USD', '0.1', { currency: 'USD' }), transaction('USD2', '0.2', { currency: 'USD' })
    ], 'transactions');
    equal([titles(app, LIST).length, app.text('#cw-records-pagination span')], [20, '1 / 2'], 'first page');
    const summary = app.$$('.cw-records-summary-card').map(node => [node.firstElementChild.textContent, ...[...node.querySelectorAll('strong')].map(item => item.textContent)]);
    equal(summary, [['JPY', '2,100', '30', '2,070', '7 / 0'], ['USD', '0.30', '0.00', '0.30', '0.00 / 0.00']], 'totals');
    await press(app, '#cw-records-pagination', '下一页');
    equal([titles(app, LIST).length, app.button('#cw-records-pagination', '下一页').disabled], [6, true], 'last page');
    equal(await filter(app, 'a', 'expense'), ['OUT'], 'direction');
    equal(await filter(app, 'a', '').then(list => list.length), 20, 'the first page again');
    equal(await filter(app, 'b', 'planned'), ['PLAN'], 'status');
    await filter(app, 'b', '');
    equal(await filter(app, 'c', 'USD'), ['USD', 'USD2'], 'currency');
    await filter(app, 'c', '');
    equal(await filter(app, 'customer', 'id-A'), ['OUT'], 'customer');
    await filter(app, 'customer', '');
    equal(await search(app, 'rent'), ['OUT'], 'search in the category');
    equal(await search(app, 'missing'), [], 'nothing found');
    contains(app.text(LIST), '没有符合当前筛选条件', 'reason');
  },
  async '文档：新增、修改、删除、搜索和筛选'() {
    const app = await openCompany([customer('A'), documentOf('OLD', { status: 'issued', data: { document_type: 'invoice', document_number: 'INV-7' } })], 'documents');
    await app.click('#cw-records-new');
    await fillIn(app, { 'cw-rec-title': 'D', 'cw-rec-doctype': 'contract', 'cw-rec-number': 'C-1', 'cw-rec-due': '2027-01-31', 'cw-rec-customer': 'id-A' });
    await send(app, '#cw-records-form');
    const found = saved(app, 'D');
    equal([found?.record_type, found?.status, found?.due_date, found?.record_date, found?.data.document_type, found?.parent_record_id], ['document', 'draft', '2027-01-31T00:00:00.000Z', null, 'contract', 'id-A'], 'saved');
    equal(await filter(app, 'a', 'invoice'), ['OLD'], 'type');
    await filter(app, 'a', '');
    equal(await search(app, 'c-1'), ['D'], 'search by number');
    await search(app, '');
    await press(app, card(app, LIST, 'D'), '编辑');
    await fillIn(app, { 'cw-rec-status': 'completed' });
    await send(app, '#cw-records-form');
    equal(saved(app, 'D').status, 'completed', 'changed');
    await press(app, card(app, LIST, 'D'), '删除');
    equal(titles(app, LIST), ['OLD'], 'deleted');
    noErrors(app);
  },
  async '有附件的记录不能删除，并说明原因'() {
    const app = await openCompany([transaction('X', '5'), attachment('a.pdf', 'X')], 'transactions');
    await press(app, card(app, LIST, 'X'), '删除');
    equal([message(app), app.questions, writes(app)], ['该记录仍有附件，请先删除附件再删除记录。', [], []], 'refused');
  },
  async '附件：上传、下载、删除'() {
    const app = await openFiles([transaction('X', '5')]);
    contains(app.text('#cw-files-list'), '还没有附件', 'empty');
    equal(await upload(app, 'a.pdf'), '附件已上传。', 'uploaded');
    equal([app.server.uploads.map(item => item.method), saved(app, 'a.pdf')?.parent_record_id], [['PUT'], 'id-X'], 'stored');
    contains(app.text('#cw-files-list'), 'a.pdf8 B', 'listed');
    contains(card(app, LIST, 'X').textContent, '附件 (1)', 'counted on the card');
    const opened = [];
    app.page.HTMLAnchorElement.prototype.click = function () { opened.push(this.href); };
    await press(app, '#cw-files-list', '下载');
    equal(opened, [STORAGE + 'download/' + saved(app, 'a.pdf').id], 'download address');
    await press(app, '#cw-files-list', '删除');
    contains(app.questions.at(-1), 'a.pdf', 'the question names the file');
    equal([saved(app, 'a.pdf'), app.text('#cw-files-feedback')], [undefined, '已删除。'], 'deleted');
    contains(card(app, LIST, 'X').textContent, '附件 (0)', 'counted again');
    noErrors(app);
  },
  async '附件：没有选择、过大、类型不符时不上传'() {
    const app = await openFiles([transaction('X', '5')]);
    await app.click('#cw-files-upload');
    contains(app.text('#cw-files-feedback'), '请先选择文件', 'nothing chosen');
    contains(await upload(app, 'a.exe'), '不支持该文件类型', 'type');
    contains(await upload(app, 'a.pdf', ''), '文件为空', 'empty');
    contains(await upload(app, 'a.pdf', new Uint8Array(10 * 1024 * 1024 + 1)), '超过 10 MB', 'size');
    equal(writes(app), [], 'nothing is sent');
    app.cloud.on('/company-api/files', ({ url, method }) => url.endsWith('/files') && method === 'POST' && failure('FILE_CONTENT_MISMATCH'));
    contains(await upload(app, 'b.pdf', 'MZ'), '文件内容与文件类型不符', 'refused by the server');
    equal(writes(app).at(-1).url.split('/').at(-1), 'abort', 'the sent file is removed again');
  },
  async '附件：上传中断时提示，可以重试；只连接固定的存储地址'() {
    const app = await openFiles([transaction('X', '5')]);
    let broken = true;
    app.cloud.on(STORAGE, () => broken && offline());
    contains(await upload(app, 'a.pdf'), '上传失败，请检查网络', 'reason');
    equal([saved(app, 'a.pdf'), app.$('#cw-files-upload').disabled], [undefined, false], 'not saved');
    broken = false;
    await app.click('#cw-files-upload');
    await wait(200);
    check(saved(app, 'a.pdf'), 'the chosen file is still there and can be sent again');
    app.cloud.on('upload-url', () => new Response(JSON.stringify({ data: { path: 'x', upload_url: 'https://example.com/upload' } })));
    contains(await upload(app, 'b.pdf'), '上传失败', 'other address');
    equal(app.cloud.find('example.com').length, 0, 'nothing is sent there');
  },
  async '月度收支：最近 12 个月，按币种，已完成和预计分开'() {
    const thisMonth = day().slice(0, 8) + '01';
    const app = await openCompany([
      transaction('IN', '1000', { record_date: thisMonth }), transaction('OUT', '400.5', { direction: 'expense', record_date: thisMonth }),
      transaction('PLAN', '50', { status: 'planned', record_date: thisMonth }), transaction('CANCELLED', '9', { status: 'cancelled', record_date: thisMonth }),
      transaction('OLD', '7', { record_date: day(-400) }), transaction('USD', '3', { currency: 'USD', record_date: thisMonth })
    ], 'cashflowTrends');
    equal(numbers(app, '#cw-cashflow-summary'), { 已完成收入: '1,000', 已完成支出: '400.5', 收支净额: '599.5', '预计收入 / 支出': '50 / 0' }, 'JPY');
    equal(app.$$('.cw-cashflow-month').length, 12, 'months');
    contains(app.$$('.cw-cashflow-month').at(-1).textContent, '2 笔', 'only completed ones are counted');
    await app.type('#cw-cashflow-currency', 'CNY', 'change');
    contains(app.text('#cw-cashflow-chart'), '没有该币种的已完成交易', 'no CNY');
    await app.type('#cw-cashflow-currency', 'USD', 'change');
    equal(numbers(app, '#cw-cashflow-summary').已完成收入, '3.00', 'USD');
    noErrors(app);
  },
  async '读取失败时提示，刷新后恢复'() {
    const app = await openCompany([transaction('X', '5')]);
    let broken = true;
    app.cloud.on('record_type=transaction', () => broken && offline());
    for (const [tab, id] of [['transactions', 'records'], ['cashflowTrends', 'cashflow']]) {
      broken = true;
      await showTab(app, tab);
      contains(app.text('#cw-' + id + '-feedback'), '操作失败', tab);
      broken = false;
      await app.click('#cw-' + id + '-refresh');
      await wait(150);
      equal(app.text('#cw-' + id + '-feedback'), '已加载 · 1', tab + ' again');
    }
  }
};
