// Offline cache of the app, registered by src/platform/app-bootstrap.js.
// Online: always the newest files. Offline: the files saved earlier. Cloud requests are not touched.

// Other pages can share the origin, so only caches of this app are ever deleted.
const CACHE_PREFIX = 'slowly-planner-recode-';
// The caches of the app before the rebuild.
const FORMER_PREFIX = 'daily-weekly-planner-';
const CACHE_NAME = CACHE_PREFIX + 'v1'; // change the number when a listed file is removed or renamed
// Released: 11.2.0

// Everything the pages need to start. sw.test.mjs fails when a file of src/ is missing here.
const APP_FILES = [
  './',
  './index.html',
  './project-hub.html',
  './VERSION',
  './releases.json',
  './entry-flow.css',
  './icon.svg',
  './manifest.webmanifest',
  './test-navigation.js',
  './test-screens.html',
  './workspace-header.css',
  './src/agent/agent-api.js',
  './src/agent/agent-view.js',
  './src/agent/agent-workspace.css',
  './src/agent/agent-workspace.js',
  './src/ai-management/ai-data.js',
  './src/ai-management/ai-management-workspace.css',
  './src/ai-management/ai-management-workspace.js',
  './src/ai-management/ai-text.js',
  './src/ai-management/ai-view.js',
  './src/company/business/analysis/analysis-page.js',
  './src/company/business/analysis/contribution.js',
  './src/company/business/analysis/customer-health.js',
  './src/company/business/analysis/decision.js',
  './src/company/business/analysis/delivery.js',
  './src/company/business/analysis/overview.js',
  './src/company/business/analysis/project-customer.js',
  './src/company/business/analysis/todos.js',
  './src/company/business/analysis/trends.js',
  './src/company/business/business-data.js',
  './src/company/business/business-dialogs.js',
  './src/company/business/business-editor.js',
  './src/company/business/business-lists.js',
  './src/company/business/business-nav.js',
  './src/company/business/business-state.js',
  './src/company/business/business-text.js',
  './src/company/business/business.js',
  './src/company/company-business.css',
  './src/company/company-module.js',
  './src/company/company-website.css',
  './src/company/customers/customers-text.js',
  './src/company/customers/customers-view.js',
  './src/company/customers/customers.js',
  './src/company/records/records-api.js',
  './src/company/records/records-cashflow.js',
  './src/company/records/records-editor.js',
  './src/company/records/records-files.js',
  './src/company/records/records-state.js',
  './src/company/records/records-text.js',
  './src/company/records/records-view.js',
  './src/company/records/records.js',
  './src/company/rules/company-business-trends.js',
  './src/company/rules/company-contribution-analysis.js',
  './src/company/rules/company-customer-health.js',
  './src/company/rules/company-decision-center.js',
  './src/company/rules/company-overview-metrics.js',
  './src/company/rules/company-project-customer-overview.js',
  './src/company/rules/company-project-delivery-analysis.js',
  './src/company/rules/company-records-rules.js',
  './src/company/rules/company-task-date-filter.js',
  './src/company/rules/company-todo-center.js',
  './src/company/shared/company-api.js',
  './src/company/shared/company-context.js',
  './src/company/shared/company-date.js',
  './src/company/shared/company-dom.js',
  './src/company/shared/company-parts.js',
  './src/company/shared/company-record-loader.js',
  './src/diary/diary-api.js',
  './src/diary/diary-date.js',
  './src/diary/diary-rules.js',
  './src/diary/diary-texts.js',
  './src/diary/diary-view.js',
  './src/diary/diary.css',
  './src/diary/diary.js',
  './src/language-learning/language-dom.js',
  './src/language-learning/language-model.js',
  './src/language-learning/language-state.js',
  './src/language-learning/language-store.js',
  './src/language-learning/language-toeic.js',
  './src/language-learning/language-view.js',
  './src/language-learning/language-workspace.css',
  './src/language-learning/language-workspace.js',
  './src/learning-meetings/learning-meetings.css',
  './src/learning-meetings/learning-meetings.js',
  './src/learning-meetings/meetings-ics.js',
  './src/learning-meetings/meetings-model.js',
  './src/learning-meetings/meetings-state.js',
  './src/learning-meetings/meetings-text.js',
  './src/learning-meetings/meetings-view.js',
  './src/planner/planner-backup.js',
  './src/planner/planner-categories.js',
  './src/planner/planner-core.js',
  './src/planner/planner-domain-lifecycle.js',
  './src/planner/planner-domain-normalize.js',
  './src/planner/planner-domain-periods.js',
  './src/planner/planner-domain-query.js',
  './src/planner/planner-domain-reminders.js',
  './src/planner/planner-domain.js',
  './src/planner/planner-editor.js',
  './src/planner/planner-formatters.js',
  './src/planner/planner-list.js',
  './src/planner/planner-module-view.js',
  './src/planner/planner-texts.js',
  './src/planner/planner-trace.js',
  './src/planner/planner-trash.js',
  './src/platform/app-bootstrap.js',
  './src/platform/auth-context.js',
  './src/platform/automation-status.js',
  './src/platform/credential-fields.js',
  './src/platform/entry-flow.js',
  './src/platform/github.js',
  './src/platform/health-check.js',
  './src/platform/i18n.js',
  './src/platform/logger.js',
  './src/platform/module-registry.js',
  './src/platform/release-info.js',
  './src/platform/role-control.js',
  './src/platform/runtime-logs.js',
  './src/platform/shared/basic-auth.js',
  './src/platform/startup-steps.js',
  './src/platform/shared/dom.js',
  './src/platform/shared/html.js',
  './src/platform/shared/project.js',
  './src/platform/shared/workspaces.js',
  './src/platform/theme.js',
  './src/platform/workspace-shell.js',
  './src/project-hub/project-hub-ai-prompt.js',
  './src/project-hub/project-hub-editor.js',
  './src/project-hub/project-hub-errors.js',
  './src/project-hub/project-hub-files.js',
  './src/project-hub/project-hub-list.js',
  './src/project-hub/project-hub-page.js',
  './src/project-hub/project-hub-service.js',
  './src/project-hub/project-hub-storage.js',
  './src/project-hub/project-hub-text.js',
  './src/project-hub/project-hub-validation.js',
  './src/project-hub/project-hub.css',
  './src/repository-management/repository-api.js',
  './src/repository-management/repository-management.css',
  './src/repository-management/repository-management.js',
  './src/repository-management/repository-model.js',
  './src/repository-management/repository-text.js',
  './src/repository-management/repository-view.js',
  './src/stock/stock-dashboard.css',
  './src/stock/stock-dashboard.js',
  './src/stock/stock-data.js',
  './src/stock/stock-text.js',
  './src/stock/stock-view.js',
  './src/weather/weather-dashboard.css',
  './src/weather/weather-dashboard.js',
];

async function saveAppFiles() {
  const cache = await caches.open(CACHE_NAME);
  // 'reload' skips the browser cache, which may still hold an older file.
  await cache.addAll(APP_FILES.map(file => new Request(new URL(file, self.location.href), { cache: 'reload' })));
}

async function deleteOldCaches() {
  const names = await caches.keys();
  const old = names.filter(name => name !== CACHE_NAME
    && (name.startsWith(CACHE_PREFIX) || name.startsWith(FORMER_PREFIX)));
  await Promise.all(old.map(name => caches.delete(name)));
}

async function savedAnswer(request) {
  const cache = await caches.open(CACHE_NAME);
  if (request.mode !== 'navigate') return (await cache.match(request)) || Response.error();
  // A page opened with ?entry=admin is the same file; an unknown page shows the app.
  return (await cache.match(request, { ignoreSearch: true }))
    || (await cache.match(new URL('./index.html', self.location.href).href))
    || Response.error();
}

async function networkFirst(event) {
  const { request } = event;
  try {
    const response = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)));
    }
    return response;
  } catch {
    return savedAnswer(request);
  }
}

self.addEventListener('install', event => {
  event.waitUntil(saveAppFiles());
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(deleteOldCaches());
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(event));
});
