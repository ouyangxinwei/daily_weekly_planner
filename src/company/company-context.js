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
