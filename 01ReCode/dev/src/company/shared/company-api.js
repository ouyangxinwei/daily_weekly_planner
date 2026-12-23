// The one place that talks to the company-api Edge Function.
import { auth, reportApiError, reportError } from './company-context.js';

export const PROJECT_URL = 'https://kopvznygsqsheibsjjvv.supabase.co';
const API_URL = PROJECT_URL + '/functions/v1/company-api';

function basicToken(username, password) {
  let binary = '';
  for (const byte of new TextEncoder().encode(username + ':' + password)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Creates request(path, method, body) for one part.
//   part      prefix of the reported action, e.g. 'website' -> 'website-get'
//   messages  functions returning the text for the current language:
//             loginRequired(), wrongProject(), network() (null keeps the browser's own error),
//             failure(code, status)
export function createRequest(part, messages) {
  return async function request(path, method = 'GET', body) {
    const account = auth();
    if (!account) throw new Error(messages.loginRequired());
    if (account.url.replace(/\/+$/, '') !== PROJECT_URL) throw new Error(messages.wrongProject());
    const action = part + '-' + method.toLowerCase();
    const headers = { apikey: account.key, Authorization: 'Basic ' + basicToken(account.username, account.password) };
    const options = { method, headers, cache: 'no-store' };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch(API_URL + path, options);
    } catch (error) {
      reportError(error, action);
      throw messages.network ? new Error(messages.network()) : error;
    }
    let payload = null;
    try { payload = await response.json(); } catch { /* handled below through the status */ }
    if (!response.ok) {
      const code = typeof payload?.error === 'string' ? payload.error : 'INTERNAL_ERROR';
      const error = new Error(messages.failure(code, response.status));
      error.status = response.status;
      error.code = code;
      reportApiError(error, action, code);
      throw error;
    }
    return payload?.data;
  };
}

// ---------- Private file storage ----------
// Signed URLs are short-lived credentials: use them once, never store or log them.
export const isStorageUrl = url => String(url || '').startsWith(PROJECT_URL + '/storage/v1/');

export function uploadToSignedUrl(url, file, mimeType, apiKey) {
  return fetch(url, {
    method: 'PUT',
    headers: { apikey: apiKey, 'Content-Type': mimeType, 'x-upsert': 'false' },
    body: file,
    cache: 'no-store'
  });
}
