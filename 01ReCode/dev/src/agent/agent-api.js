// Agent API access. Agent has its own sign-in; credentials stay in memory only.
import { basicToken } from '../platform/shared/basic-auth.js';
import { functionUrl } from '../platform/shared/project.js';

const API = functionUrl('agent-api');
let auth = null;

export function connect(username, password) {
  auth = { username, password };
}

export function disconnect() {
  auth = null;
}

export function isConnected() {
  return auth !== null;
}

function reportRequestFailure(message, details = {}) {
  try {
    const logger = typeof window !== 'undefined' ? window.AppLogger : null;
    if (typeof logger?.error === 'function') {
      logger.error('Module:Agent', 'request', message, details);
    }
  } catch {
    // Logging must never replace the original request failure.
  }
}

function responseError(payload, status) {
  const code = typeof payload?.error === 'string' ? payload.error : '';
  const known = {
    AUTHENTICATION_FAILED: '账号或密码错误。',
    RATE_LIMITED: '请求过于频繁。',
    RUN_ALREADY_OPEN: '该任务已有未结束的 Run。',
    STEP_IN_PROGRESS: '上一个步骤仍在执行，或者中断后没有结束。请等待约 1 分钟后重试；如果仍然如此，请先点“暂停”，再点“恢复”，然后重新执行。'
  };
  return {
    code: code || null,
    message: known[code] || ('Agent API 错误：' + (code || status))
  };
}

export async function request(path, method, body) {
  if (!auth) throw new Error('请先连接 Agent。');

  const account = auth;
  const token = basicToken(auth.username, auth.password);
  let response;
  try {
    response = await fetch(API + path, {
      method: method || 'GET',
      headers: {
        Authorization: 'Basic ' + token,
        'Content-Type': 'application/json'
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store'
    });
  } catch (error) {
    reportRequestFailure('Agent API network request failed', {
      errorName: String(error?.name || 'Error').slice(0, 80)
    });
    throw error;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON error responses still use the stable HTTP-status fallback below.
  }

  if (auth !== account) throw new Error('连接已断开。'); // signed out while waiting

  if (!response.ok) {
    const failure = responseError(payload, response.status);
    reportRequestFailure('Agent API returned an unsuccessful response', {
      httpStatus: response.status,
      errorCode: failure.code
    });
    throw new Error(failure.message);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    const error = new Error('Agent API 返回了无效 JSON 响应。');
    reportRequestFailure('Agent API returned an invalid success payload', {
      httpStatus: response.status
    });
    throw error;
  }

  return payload.data;
}
