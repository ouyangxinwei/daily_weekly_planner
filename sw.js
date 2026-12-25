const CACHE_NAME = 'daily-weekly-planner-v10-73-35-project-hub-preview';
const APP_FILES = ['./', './index.html', './src/planner/planner-domain.js', './src/planner/planner-core.js', './test-screens.html', './test-navigation.js', './workspace-header.css', './i18n.js', './logger.js', './runtime-logs.js', './health-check.js', './src/language-learning/language-workspace.js', './src/language-learning/language-workspace.css', './src/company/company-module.js', './src/company/company-context.js', './src/company/company-website.js', './src/company/company-website.css', './src/company/company-business.js', './src/company/company-record-loader.js', './src/company/company-task-date-filter.js', './src/company/company-overview-metrics.js', './src/company/company-todo-center.js', './src/company/company-project-customer-overview.js', './src/company/company-business-trends.js', './src/company/company-decision-center.js', './src/company/company-contribution-analysis.js', './src/company/company-customer-health.js', './src/company/company-project-delivery-analysis.js', './src/company/company-records-rules.js', './src/company/company-records-workspace.js', './src/company/company-business.css', './module-registry.js', './workspace-shell.js', './auth-context.js', './src/weather/weather-dashboard.js', './src/weather/weather-dashboard.css', './src/stock/stock-dashboard.js', './src/stock/stock-dashboard.css', './src/diary/diary.js', './src/diary/diary.css', './src/agent/agent-workspace.js', './src/agent/agent-workspace.css', './src/repository-management/repository-management.js', './src/repository-management/repository-management.css', './role-control.js', './credential-fields.js', './entry-flow.js', './entry-flow.css', './src/ai-management/ai-management-workspace.js', './src/ai-management/ai-management-workspace.css', './project-hub.html', './src/project-hub/project-hub-page.js', './src/project-hub/project-hub-service.js', './src/project-hub/project-hub-storage.js', './src/project-hub/project-hub-validation.js', './src/project-hub/project-hub.css', './src/learning-meetings/learning-meetings.js', './src/learning-meetings/learning-meetings.css', './CHANGELOG.md', './CHANGELOG.en.md', './CHANGELOG.ja.md', './docs/github-repository-export-prompt.md', './manifest.webmanifest', './icon.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
// Network first: fetch current assets online and use the cache only when offline.
// Cross-origin requests (including Supabase) are not intercepted by this service worker.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(new Request(request.url, { cache: 'no-cache', credentials: 'same-origin' })).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)));
    }
    return response;
  }).catch(() => caches.match(request).then(cached => cached || (request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
