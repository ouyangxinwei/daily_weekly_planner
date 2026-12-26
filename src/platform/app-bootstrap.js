// Starts the app: loads the modules one after the other, then registers the offline cache.
import { runSteps } from './startup-steps.js';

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

// In this order. Steps without a label are needed to sign in and to use the planner.
const STEPS = [
  { name: 'platform.i18n', load: () => import('./i18n.js') },
  { name: 'platform.logger', label: '运行日志', load: () => import('./logger.js') },
  { name: 'platform.runtime-logs', label: '运行日志', load: () => import('./runtime-logs.js') },
  { name: 'platform.health-check', label: '健康检查', load: () => import('./health-check.js') },
  { name: 'platform.module-registry', load: () => import('./module-registry.js') },
  { name: 'platform.workspace-shell', load: () => import('./workspace-shell.js') },
  { name: 'platform.theme', label: '主题切换', load: async () => (await import('./theme.js')).startTheme() },
  { name: 'platform.release-info', label: '版本信息', load: async () => (await import('./release-info.js')).startReleaseInfo() },
  { name: 'platform.automation-status', label: '自动化测试', load: async () => (await import('./automation-status.js')).startAutomationStatus() },
  { name: 'platform.auth-context', load: () => import('./auth-context.js') },
  { name: 'weather', label: '天气', load: () => import('../weather/weather-dashboard.js') },
  { name: 'stock', label: '美股行情', load: () => import('../stock/stock-dashboard.js') },
  { name: 'platform.credential-fields', load: () => import('./credential-fields.js') },
  { name: 'planner.domain', load: async () => { window.PlannerDomain = (await import('../planner/planner-domain.js')).default; } },
  { name: 'planner.core', load: () => import('../planner/planner-core.js') },
  { name: 'diary', label: '开发日记', load: () => import('../diary/diary.js') },
  { name: 'repository-management', label: '仓库管理', load: () => import('../repository-management/repository-management.js') },
  { name: 'platform.role-control', load: () => import('./role-control.js') },
  { name: 'platform.entry-flow', load: () => import('./entry-flow.js') },
  { name: 'learning-meetings', label: '学习会议', load: () => import('../learning-meetings/learning-meetings.js') },
  { name: 'agent', label: 'Agent 管理', load: () => import('../agent/agent-workspace.js') },
  { name: 'ai-management', label: 'AI 工作管理', load: () => import('../ai-management/ai-management-workspace.js') },
  { name: 'language-learning', label: '外语学习工作区', load: () => import('../language-learning/language-workspace.js') },
  { name: 'company', label: '个人公司网站', load: () => import('../company/company-module.js') }
];

async function startRecodeApp() {
  await waitForDocument();
  updateBootstrapState({ status: 'loading', startedAt: Date.now(), finishedAt: null, current: null, error: null });
  return runSteps(STEPS, loadStep);
}

// English and Japanese of the notice; the other feature names are translated already.
const NOTICE_TEXTS = {
  '部分功能没有加载成功，请刷新页面重试：': ['Some features did not load. Reload the page to try again:', '読み込めなかった機能があります。ページを再読み込みしてください：'],
  '应用启动失败，请刷新页面重试。': ['The app did not start. Reload the page to try again.', 'アプリを起動できませんでした。ページを再読み込みしてください。'],
  '健康检查': ['Health check', 'ヘルスチェック'],
  '主题切换': ['Theme switch', 'テーマ切り替え'],
  '版本信息': ['Version', 'バージョン情報'],
  '天气': ['Weather', '天気'],
  '美股行情': ['US stocks', '米国株'],
  '仓库管理': ['Repositories', 'リポジトリ管理'],
  'Agent 管理': ['Agent management', 'Agent 管理'],
  '慢慢计划': ['Planner', '計画']
};

// Names what did not start: files that failed to load, and modules whose start failed.
function reportFailures(failed) {
  const labels = failed.map(step => step.label);
  for (const module of window.PlannerModules.list()) {
    if (module.status !== 'registered' && module.status !== 'started') labels.push(module.name);
  }
  for (const { name, error } of failed) {
    console.error('[Bootstrap] ' + name + ' failed to load.', error);
    window.AppLogger?.error('System', 'bootstrap', 'A feature failed to load', { step: name, error });
  }
  if (labels.length) showNotice('部分功能没有加载成功，请刷新页面重试：', [...new Set(labels)]);
}

// Each text is its own element, so that each is translated.
function showNotice(message, labels = []) {
  window.PlannerI18n?.addTexts(NOTICE_TEXTS);
  const notice = document.createElement('p');
  notice.setAttribute('role', 'alert');
  notice.id = 'startup-notice';
  for (const text of [message, ...labels]) {
    const part = document.createElement('span');
    part.textContent = text;
    part.style.marginRight = '8px';
    notice.append(part);
  }
  document.body.prepend(notice);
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
  const failed = await startRecodeApp();
  reportFailures(failed);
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
  showNotice('应用启动失败，请刷新页面重试。');
  throw error;
}
