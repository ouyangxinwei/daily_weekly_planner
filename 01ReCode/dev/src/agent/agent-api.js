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

const ERROR_MESSAGES = {
  AUTHENTICATION_FAILED: '账号或密码错误。',
  RATE_LIMITED: '请求过于频繁。',
  RUN_ALREADY_OPEN: '该任务已有未结束的 Run。',
  STEP_IN_PROGRESS: '上一个步骤仍在执行，或者中断后没有结束。请等待约 1 分钟后重试；如果仍然如此，请先点“暂停”，再点“恢复”，然后重新执行。',
  SOURCE_REVISION_UNAVAILABLE: '无法读取仓库的当前版本。请确认仓库名称正确并且公开；如果没有问题，可能超过了 GitHub 的访问次数限制，请约 1 小时后重试。',
  VALIDATION_ERROR: '输入内容不符合要求。仓库请写成 owner/repository。'
};

// The server may have finished a write request whose answer never arrived, so it is not repeated.
function networkMessage(method) {
  return method === 'GET'
    ? '网络请求失败，请检查网络后重试。'
    : '网络请求失败。操作可能已经完成，请点“刷新”或任务的“详情”确认后再重试。';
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
  return {
    code: code || null,
    message: ERROR_MESSAGES[code] || ('Agent API 错误：' + (code || status))
  };
}

export async function request(path, method = 'GET', body) {
  if (!auth) throw new Error('请先连接 Agent。');

  const account = auth;
  const token = basicToken(auth.username, auth.password);
  let response;
  try {
    response = await fetch(API + path, {
      method,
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
    throw new Error(networkMessage(method));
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
    // A wrong password is the user's state, not a program error.
    if (failure.code !== 'AUTHENTICATION_FAILED') {
      reportRequestFailure('Agent API returned an unsuccessful response', {
        httpStatus: response.status,
        errorCode: failure.code
      });
    }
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
