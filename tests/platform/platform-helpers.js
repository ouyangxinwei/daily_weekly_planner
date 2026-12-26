// Sign-in actions and log records shared by the tests of the platform layer.
import { openApp, until, wait } from '../shared/app.js';
import { createCloud, json } from '../shared/fake-cloud.js';

export const LOGIN = 'planner_login';
export const PASSWORD = 'secret-password';

// A cloud that accepts one password.
export function loginCloud() {
  const cloud = createCloud();
  cloud.on(LOGIN, ({ body }) => json(body.p_password === PASSWORD));
  return cloud;
}

export const openEntry = (options = {}) => openApp({ signedIn: false, cloud: loginCloud(), ...options });

export async function fillLogin(app, { username = 'oooo', password = PASSWORD, key = 'test-key' } = {}) {
  await app.type('#gate-key', key);
  await app.type('#gate-username', username);
  await app.type('#gate-password', password);
}

export async function logIn(app, { role = 'personal', ...fields } = {}) {
  await app.click('#choose-' + role);
  await fillLogin(app, fields);
  await app.submit('#access-form');
}

export const inWorkspace = app => !app.$('#app-shell').hidden;
export const signedIn = app => app.page.PlannerAuth.isSignedIn();
export const logins = app => app.cloud.find(LOGIN);
export const loginError = app => app.text('#access-error');

// Opens the app with an empty log and the log page open.
export async function openLogs({ records = [], ...options } = {}) {
  const app = await openApp(options);
  const logger = app.page.AppLogger;
  if (!options.blockDatabase) await until(() => logger.getStatus().initialized, 'the log database');
  // The start of the app writes its own records; wait for the last one before clearing.
  const end = Date.now() + 5000;
  while (!(await logger.list({ query: 'Execution completed' })).length && Date.now() < end) await wait(20);
  await logger.clear();
  for (const [level, module, message, details] of records) {
    await logger.write(level, module, 'test', 'EVENT', message, details);
    await wait(5); // each record gets its own time
  }
  await app.click('#open-runtime-logs');
  return app;
}

export const rows = app => app.$$('.runtime-log-row');
export const messages = app => app.$$('.runtime-log-row-message').map(node => node.textContent);
