// Host capabilities for the Company parts. company-module.js calls setContext(ctx) first.
let context = null;

export function setContext(ctx) { context = ctx; }

export const root = () => context.root;
export const auth = () => context.auth?.getAuth?.() ?? null;
export const isCompanyWorkspace = () => context.workspace?.current?.() === 'company';
export const reportError = (error, action) => context.reportError(error, action);

// Calls `handler` after every sign-in and sign-out. The two have separate events.
export function onAuthChange(handler) {
  window.addEventListener('planner-cloud-authenticated', handler);
  window.addEventListener('planner-auth-change', handler);
}

// Codes that describe the user's input or account state. They are shown but not reported.
const USER_STATE_CODES = new Set([
  'AUTHENTICATION_FAILED', 'VALIDATION_ERROR', 'INVALID_JSON', 'REQUEST_TOO_LARGE', 'RECORD_NOT_FOUND',
  'RECORD_IN_USE_OR_INVALID_RELATION', 'FILE_TOO_LARGE', 'FILE_TYPE_NOT_ALLOWED', 'INVALID_FILE_NAME',
  'FILE_CONTENT_MISMATCH', 'INVALID_TRANSACTION_AMOUNT'
]);

export function reportApiError(error, action, code) {
  if (!USER_STATE_CODES.has(code)) reportError(error, action);
}
