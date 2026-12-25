// Recode V2 development host bootstrap.
// Loads the same module sequence as the read-only formal index.html baseline.
// This entry is isolated under 01ReCode/dev and does not register a service worker.

async function waitForDocument() {
  if (document.readyState !== 'loading') return;
  await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
}

async function startRecodeApp() {
  await waitForDocument();
  await import('./i18n.js');
  await import('./logger.js');
  await import('./runtime-logs.js');
  await import('./health-check.js');
  await import('./module-registry.js');
  await import('./workspace-shell.js');
  await import('./auth-context.js');
  await import('../weather/weather-dashboard.js');
  await import('../stock/stock-dashboard.js');
  await import('./credential-fields.js');
  const { default: PlannerDomain } = await import('../planner/planner-domain.js');
  window.PlannerDomain = PlannerDomain;
  await import('../planner/planner-core.js');
  await import('../diary/diary.js');
  await import('../repository-management/repository-management.js');
  await import('./role-control.js');
  await import('./entry-flow.js');
  await import('../learning-meetings/learning-meetings.js');
  await import('../agent/agent-workspace.js');
  await import('../ai-management/ai-management-workspace.js');
  await import('../language-learning/language-workspace.js');
  await import('../company/company-module.js');
}

try {
  await startRecodeApp();
  document.documentElement.dataset.recodeBootstrap = 'ready';
} catch (error) {
  document.documentElement.dataset.recodeBootstrap = 'failed';
  console.error('[Recode bootstrap] Application initialization failed.', error);
  const status = document.createElement('p');
  status.setAttribute('role', 'alert');
  status.textContent = 'Recode 开发工作区初始化失败，请查看浏览器控制台。';
  document.body.prepend(status);
  throw error;
}
