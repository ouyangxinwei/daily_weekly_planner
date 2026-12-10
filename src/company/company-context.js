// Shared host context for the three Company parts (modular framework batch 10b).
// Design: docs/modular-framework-company-design-2026-12-10.md section 3.3.
// company-module.js calls setContext(ctx) before starting the parts. Every helper prefers the
// registry ctx and falls back to the old globals, so the parts still work without the registry.
let context = null;

export function setContext(ctx) {
  context = ctx || null;
}

// Planner sign-in ({ ...cloud config, username, password }) or null.
// ctx.auth.getAuth reads the PlannerCompanyContext alias at call time, so E2E stubs still apply.
export function auth() {
  const source = context?.auth || window.PlannerCompanyContext;
  return source?.getAuth?.() ?? null;
}

// Translation of a Chinese UI string, or undefined when i18n is unavailable (callers keep their fallback).
export function t(text) {
  return (context?.i18n || window.PlannerI18n)?.t?.(text);
}

export function isCompanyWorkspace() {
  const current = context?.workspace?.current?.() ?? document.documentElement.dataset.workspace;
  return current === 'company';
}

// Rollout R4: the Company mount (ctx.root, or the static element when the registry is absent).
export function root() {
  return context?.root || document.getElementById('company-workspace-root');
}

// Rollout R4: report a failure through ctx.reportError; a no-op without the registry.
export function reportError(error, action) {
  if (typeof context?.reportError === 'function') context.reportError(error, action);
}

// API error codes that describe the user's input or account state, not a failure of the service.
// They are shown to the user but not reported.
const USER_STATE_CODES = new Set([
  'AUTHENTICATION_FAILED', 'VALIDATION_ERROR', 'INVALID_JSON', 'REQUEST_TOO_LARGE', 'RECORD_NOT_FOUND',
  'RECORD_IN_USE_OR_INVALID_RELATION', 'FILE_TOO_LARGE', 'FILE_TYPE_NOT_ALLOWED', 'INVALID_FILE_NAME',
  'FILE_CONTENT_MISMATCH', 'INVALID_TRANSACTION_AMOUNT'
]);

// Report a failed Company API response unless its code is a user or account state.
export function reportApiError(error, action, code) {
  if (!USER_STATE_CODES.has(code)) reportError(error, action);
}
