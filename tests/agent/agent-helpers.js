// A small Agent service and page actions shared by the tests of this module.
// The answers follow supabase/functions/agent-api/index.ts.
import { openApp } from '../shared/app.js';
import { createCloud, json } from '../shared/fake-cloud.js';

export const API = 'agent-api';

const STEP_KEYS = ['inspect_documentation', 'inspect_code', 'inspect_api', 'inspect_database', 'summarize'];
const error = (code, status) => json({ error: code }, status);
const data = value => json({ data: value });

// tasks: [{ id, title, target_repository, status, runs }], newest run first.
// failStep: this step fails. stuckAfter: the next step never finished after this many steps.
function agentService() {
  const service = {
    tasks: [{ id: 't1', title: 'TASK-ONE', target_repository: 'a/b', status: 'pending', runs: [] }],
    failStep: null,
    stuckAfter: Infinity
  };
  const task = id => service.tasks.find(item => item.id === id);
  const run = id => service.tasks.flatMap(item => item.runs).find(item => item.id === id);

  function createRun(of) {
    if (of.runs.some(item => item.status !== 'completed')) return error('RUN_ALREADY_OPEN', 409);
    const created = {
      id: of.id + '-run' + (of.runs.length + 1), run_number: of.runs.length + 1, status: 'queued',
      steps: STEP_KEYS.map(key => ({ title: 'TITLE-' + key, step_key: key, status: 'pending', result: {} }))
    };
    of.runs.unshift(created);
    return data(created);
  }

  function execute(of) {
    const done = of.steps.filter(step => step.status !== 'pending').length;
    if (done >= service.stuckAfter) return error('STEP_IN_PROGRESS', 409);
    const step = of.steps.find(item => item.status === 'pending');
    step.status = step.step_key === service.failStep ? 'failed' : 'completed';
    if (step.step_key === 'summarize') step.result = { report_markdown: 'REPORT-' + of.id };
    const more = of.steps.some(item => item.status === 'pending');
    of.status = more ? 'running' : 'completed';
    return data({ step_status: step.status, next_step_available: more });
  }

  service.answer = ({ method, url, body }) => {
    const [, kind, id, action] = new URL(url).pathname.match(/\/agent\/(tasks|runs)(?:\/([^/]+))?(?:\/([a-z]+))?$/);
    if (kind === 'runs') {
      if (action === 'execute') return execute(run(id));
      if (action === 'pause') run(id).status = 'paused';
      if (action === 'resume') run(id).status = 'queued';
      return data(run(id));
    }
    if (action === 'runs') return createRun(task(id));
    if (id) return data(task(id));
    if (method !== 'POST') return data({ items: service.tasks });
    const created = { ...body, id: 't' + (service.tasks.length + 1), status: 'pending', runs: [] };
    service.tasks.unshift(created);
    return data(created);
  };
  return service;
}

export async function connect(app, username = 'agent-user', password = 'agent-password') {
  await app.type('#agent-username', username);
  await app.type('#agent-password', password);
  await app.click('#agent-connect');
}

export async function openAgent({ connected = true, ...options } = {}) {
  const service = agentService();
  const cloud = createCloud();
  cloud.on(API, service.answer);
  const app = await openApp({ cloud, ...options });
  await app.click('#open-agent-workspace');
  if (connected) await connect(app);
  return { app, service };
}

export async function openRun(options) {
  const opened = await openAgent(options);
  await opened.app.click('[data-agent-run]');
  return opened;
}

export async function createTask(app, { title = 'NEW', repository = 'a/b', standard } = {}) {
  await app.type('#agent-task-title', title);
  await app.type('#agent-target-repository', repository);
  if (standard !== undefined) await app.type('#agent-standard-repository', standard);
  await app.submit('#agent-create-task');
}

export const status = app => app.text('#agent-status');
export const isError = app => app.$('#agent-status').dataset.error === 'true';
export const connectedView = app => !app.$('#agent-main-panel').hidden;
export const runShown = app => !app.$('#agent-run-panel').hidden;
export const requests = app => app.cloud.find(API);
export const posts = (app, part) => app.cloud.find(part, 'POST');

// Collects what the page writes to the runtime log: [{ message, details }].
export function catchLog(app) {
  const entries = [];
  app.page.AppLogger = { error: (source, action, message, details) => entries.push({ message, details }) };
  return entries;
}
