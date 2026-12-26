// A fake company-api that keeps its records, and page actions shared by the Company tests.
import { openApp, until, wait } from '../shared/app.js';
import { createCloud, json } from '../shared/fake-cloud.js';

export const STORAGE = 'https://kopvznygsqsheibsjjvv.supabase.co/storage/v1/';
export const failure = (code, status = 400) => json({ error: code }, status);

let clock = Date.parse('2026-12-01T00:00:00.000Z');
// Each record is one minute newer than the record before.
export function record(type, title, fields = {}) {
  const time = new Date(clock += 60000).toISOString();
  return { id: 'id-' + title, record_type: type, title, created_at: time, updated_at: time, related_record_ids: [], data: {}, ...fields };
}
export const customer = (title, fields) => record('customer', title, { business_type: 'trade', status: 'active', ...fields });
export const project = (title, parent, fields) => record('project', title, { status: 'active', parent_record_id: 'id-' + parent, ...fields });
export const task = (title, parent, fields) => record('task', title, { status: 'todo', parent_record_id: 'id-' + parent, ...fields });
export const followup = (title, parent, fields) => record('follow_up', title, { status: 'pending', parent_record_id: 'id-' + parent, record_date: '2026-12-20T03:00:00.000Z', ...fields });
export const transaction = (title, amount, { direction = 'income', data, ...fields } = {}) =>
  record('transaction', title, { status: 'completed', amount, currency: 'JPY', record_date: '2026-12-20', data: { direction, ...data }, ...fields });
export const documentOf = (title, fields) => record('document', title, { status: 'draft', data: { document_type: 'quote' }, ...fields });
export const attachment = (name, parent) => record('file', name, { parent_record_id: 'id-' + parent, data: { file: { fileName: name, fileSize: 2048, uploadedAt: '2026-12-20T03:00:00Z' } } });
export const many = (count, create) => Array.from({ length: count }, (_, index) => create(String(index + 1).padStart(2, '0')));

// Answers like supabase/functions/company-api. server.records holds everything that is saved.
export function createCompanyCloud(records = []) {
  const cloud = createCloud();
  const server = { records: [...records], statusHistory: [], activity: [], uploads: [], nextId: 1 };
  const find = id => server.records.find(item => item.id === id);
  const inUse = id => server.records.some(item => item.parent_record_id === id || item.related_record_ids?.includes(id));

  function page(items, params) {
    const limit = Number(params.get('limit') ?? 50), offset = Number(params.get('offset') ?? 0);
    return json({ data: { items: items.slice(offset, offset + limit), total: items.length } });
  }
  function list(type, params) {
    const matches = (key, value) => !params.get(key) || value === params.get(key);
    return page(server.records.filter(item => item.record_type === type
      && matches('status', item.status) && matches('business_type', item.business_type)
      && item.title.toLowerCase().includes((params.get('q') || '').toLowerCase())), params);
  }
  function create(type, body) {
    const created = record(type, body.title, { ...body, record_type: type, id: 'new-' + server.nextId++ });
    server.records.unshift(created);
    return json({ data: created }, 201);
  }
  function one(id, method, body) {
    const found = find(id);
    if (!found) return failure('RECORD_NOT_FOUND', 404);
    if (method === 'GET') return json({ data: found });
    if (method === 'PATCH') return json({ data: Object.assign(found, body, { updated_at: new Date().toISOString() }) });
    if (inUse(id)) return failure('RECORD_IN_USE_OR_INVALID_RELATION', 409);
    server.records.splice(server.records.indexOf(found), 1);
    return json({ data: { deleted: true } });
  }
  function files(rest, method, body, params) {
    if (rest === 'upload-url') return json({ data: { path: body.parent_record_id + '/object', upload_url: STORAGE + 'upload' } });
    if (rest === 'abort') return json({ data: { removed: true } });
    if (rest.endsWith('/download-url')) return json({ data: { url: STORAGE + 'download/' + rest.split('/')[0] } });
    if (rest) return one(rest, method);
    if (method === 'GET') return page(server.records.filter(item => item.record_type === 'file' && item.parent_record_id === params.get('parent_record_id')), params);
    return create('file', { title: body.file_name, parent_record_id: body.parent_record_id, data: { file: { fileName: body.file_name, fileSize: body.file_size } } });
  }

  cloud.on('/functions/v1/company-api/', ({ url, method, body }) => {
    const { pathname, searchParams } = new URL(url);
    const [route, ...rest] = pathname.split('/company-api/')[1].split('/').map(decodeURIComponent);
    if (route === 'customers') return rest[0] ? one(rest[0], method, body) : method === 'POST' ? create('customer', body) : list('customer', searchParams);
    if (route === 'records') return rest[0] ? one(rest[0], method, body) : method === 'POST' ? create(body.record_type, body) : list(searchParams.get('record_type'), searchParams);
    if (route === 'files') return files(rest.join('/'), method, body, searchParams);
    if (route === 'status-history') return page(server.statusHistory.filter(event => event.record_type === searchParams.get('record_type')), searchParams);
    if (route === 'activity-history') return page(server.activity.filter(event => event.record_id === searchParams.get('record_id')), searchParams);
    return undefined; // the normal answer
  });
  cloud.on(STORAGE, request => { server.uploads.push(request); return json({}); });
  return Object.assign(cloud, { server });
}

// ---------- Page actions ----------
export async function showTab(app, tab) {
  await app.click('#cw-business-nav [data-tab="' + tab + '"]');
  await wait(200);
}
// Opens the Company workspace with the given records.
export async function openCompany(records, tab) {
  const app = await openApp({ cloud: createCompanyCloud(records) });
  app.server = app.cloud.server;
  await app.click('#workspace-company');
  await until(() => app.$('#cw-customer-list').childElementCount, 'the customer list');
  if (tab) await showTab(app, tab);
  return app;
}
export const saved = (app, title) => app.server.records.find(item => item.title === title);
export const writes = app => app.cloud.requests.filter(request => ['POST', 'PATCH', 'DELETE'].includes(request.method) && /\/(records|customers|files)/.test(request.url));
export const titles = (app, list) => app.$$(list + ' .cw-customer-title').map(node => node.textContent);
export const card = (app, list, title) => {
  const found = app.$$(list + ' article').find(node => node.querySelector('.cw-customer-title').textContent === title);
  if (!found) throw new Error('No card in ' + list + ': ' + title);
  return found;
};
export async function press(app, host, label) {
  const element = typeof host === 'string' ? app.$(host) : host;
  const target = [...element.querySelectorAll('button')].find(button => button.textContent.includes(label));
  if (!target) throw new Error('No button "' + label + '" in: ' + element.textContent.slice(0, 200));
  await app.click(target);
  await wait(150);
}
// values: { field id: value }
export async function fillIn(app, values) {
  for (const [id, value] of Object.entries(values)) await app.type('#' + id, value, app.$('#' + id).tagName === 'SELECT' ? 'change' : 'input');
}
export async function send(app, form) {
  await app.submit(form);
  await wait(150);
}
// Numbers of an analysis page: { label: value }
export const numbers = (app, host) => Object.fromEntries(app.$$(host + ' > *').map(node => [node.firstElementChild.textContent, node.querySelector('strong').textContent]));
