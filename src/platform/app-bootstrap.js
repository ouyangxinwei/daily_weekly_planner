// Starts the app: loads the modules one after the other, then registers the offline cache.

const bootstrapState = {
  status: 'pending',
  startedAt: null,
  finishedAt: null,
  current: null,
  steps: [],
  error: null
};

function snapshot() {
  return Object.freeze({
    ...bootstrapState,
    steps: Object.freeze(bootstrapState.steps.map(step => Object.freeze({ ...step }))),
    error: bootstrapState.error ? Object.freeze({ ...bootstrapState.error }) : null
  });
}

function publishBootstrapState() {
  window.dispatchEvent(new CustomEvent('recode-bootstrap-state', {
    detail: snapshot()
  }));
}

function updateBootstrapState(patch) {
  Object.assign(bootstrapState, patch);
  publishBootstrapState();
}

async function waitForDocument() {
  if (document.readyState !== 'loading') return;
  await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
}

async function loadStep(name, loader) {
  const step = { name, status: 'loading', startedAt: Date.now(), finishedAt: null, durationMs: null, error: null };
  bootstrapState.steps.push(step);
  bootstrapState.current = name;
  publishBootstrapState();
  const started = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const result = await loader();
    step.status = 'loaded';
    return result;
  } catch (error) {
    step.status = 'failed';
    step.error = error?.message || String(error);
    throw error;
  } finally {
    step.finishedAt = Date.now();
    step.durationMs = Math.max(0, Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - started
    ));
    bootstrapState.current = null;
    publishBootstrapState();
  }
}

async function startRecodeApp() {
  await waitForDocument();
  updateBootstrapState({ status: 'loading', startedAt: Date.now(), finishedAt: null, current: null, error: null });

  await loadStep('platform.i18n', () => import('./i18n.js'));
  await loadStep('platform.logger', () => import('./logger.js'));
  await loadStep('platform.runtime-logs', () => import('./runtime-logs.js'));
  await loadStep('platform.health-check', () => import('./health-check.js'));
  await loadStep('platform.module-registry', () => import('./module-registry.js'));
  await loadStep('platform.workspace-shell', () => import('./workspace-shell.js'));
  await loadStep('platform.theme', async () => (await import('./theme.js')).startTheme());
  await loadStep('platform.release-info', async () => (await import('./release-info.js')).startReleaseInfo());
  await loadStep('platform.automation-status', async () => (await import('./automation-status.js')).startAutomationStatus());
  await loadStep('platform.auth-context', () => import('./auth-context.js'));
  await loadStep('weather', () => import('../weather/weather-dashboard.js'));
  await loadStep('stock', () => import('../stock/stock-dashboard.js'));
  await loadStep('platform.credential-fields', () => import('./credential-fields.js'));
  const { default: PlannerDomain } = await loadStep(
    'planner.domain',
    () => import('../planner/planner-domain.js')
  );
  window.PlannerDomain = PlannerDomain;
  await loadStep('planner.core', () => import('../planner/planner-core.js'));
  await loadStep('diary', () => import('../diary/diary.js'));
  await loadStep('repository-management', () => import('../repository-management/repository-management.js'));
  await loadStep('platform.role-control', () => import('./role-control.js'));
  await loadStep('platform.entry-flow', () => import('./entry-flow.js'));
  await loadStep('learning-meetings', () => import('../learning-meetings/learning-meetings.js'));
  await loadStep('agent', () => import('../agent/agent-workspace.js'));
  await loadStep('ai-management', () => import('../ai-management/ai-management-workspace.js'));
  await loadStep('language-learning', () => import('../language-learning/language-workspace.js'));
  await loadStep('company', () => import('../company/company-module.js'));
}

// The app works without the cache, so a browser that refuses it is not an error.
function registerOfflineCache() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

window.PlannerRecodeBootstrap = Object.freeze({
  getStatus: snapshot,
  getSteps: () => snapshot().steps
});

try {
  await startRecodeApp();
  document.documentElement.dataset.recodeBootstrap = 'ready';
  registerOfflineCache();
  updateBootstrapState({ status: 'ready', finishedAt: Date.now(), current: null });
} catch (error) {
  document.documentElement.dataset.recodeBootstrap = 'failed';
  updateBootstrapState({
    status: 'failed',
    finishedAt: Date.now(),
    current: null,
    error: {
      message: error?.message || String(error),
      name: error?.name || 'Error'
    }
  });
  console.error('[Recode bootstrap] Application initialization failed.', error);
  const status = document.createElement('p');
  status.setAttribute('role', 'alert');
  status.textContent = '应用启动失败，请刷新页面重试。';
  document.body.prepend(status);
  throw error;
}
