// company-api /repositories. Saving replaces the whole list of the account.
import { basicToken } from '../platform/shared/basic-auth.js';
import { functionUrl, PROJECT_URL } from '../platform/shared/project.js';
import { readCloudData } from './repository-model.js';
import { textError } from './repository-text.js';

const ADDRESS = functionUrl('company-api') + '/repositories';

// These describe the account or the data of the user, so they are not written to the log.
const USER_ERRORS = { AUTHENTICATION_FAILED: 'errAccount', VALIDATION_ERROR: 'errRejected', REQUEST_TOO_LARGE: 'errTooLarge' };

export function createRepositoryApi({ auth, reportError }) {
  function reported(error, step) {
    reportError(error, step);
    return error;
  }

  function account() {
    let found;
    try { found = auth?.getAuth(); } catch { throw textError('errProject'); } // the settings of the sign-in page are invalid
    if (!found) throw textError('errSignedOut');
    if (found.url?.replace(/\/+$/, '') !== PROJECT_URL) throw textError('errProject');
    return found;
  }

  function failure(payload, status, step) {
    const code = payload?.error;
    if (Object.hasOwn(USER_ERRORS, code || '')) return textError(USER_ERRORS[code]);
    if (code === 'RATE_LIMITED' || status === 429) return reported(textError('errRateLimited'), step);
    return reported(textError('errCloud', { code: code || status }), step);
  }

  async function request(method, body) {
    const { key, username, password } = account();
    const step = 'cloud-' + method.toLowerCase();
    const headers = { apikey: key, Authorization: 'Basic ' + basicToken(username, password) };
    if (body) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(ADDRESS, { method, headers, cache: 'no-store', body: body && JSON.stringify(body) });
    } catch (error) {
      reportError(error, step);
      throw textError('errOffline');
    }
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw failure(payload, response.status, step);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw reported(textError('errAnswer'), step);
    return payload.data;
  }

  return {
    async load() {
      const data = await request('GET');
      try { return readCloudData(data); } catch { throw reported(textError('errAnswer'), 'load'); }
    },
    save: repositories => request('PUT', { repositories })
  };
}
