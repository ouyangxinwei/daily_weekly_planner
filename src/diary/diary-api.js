// Diary RPC access. Function names and parameters are the existing database contract.
// Every error thrown here carries a text the user can read; what the server said is only logged, once.
// "Not signed in" and a rejected password are user states and are not logged.
// error.lost: no usable answer arrived, so a write may or may not have happened.
import { isEntry } from './diary-rules.js';

const failure = (message, details) => Object.assign(Error(message), details);

export function createDiaryApi({ auth, reportError }) {
  function credentials() {
    const current = auth?.getAuth?.();
    if (!current?.username || !current?.password || !current?.url || !current?.key) throw failure('请先登录慢慢计划账号。');
    return current;
  }

  function report(step, message, said, lost = false) {
    reportError(Error(said || message), step);
    return failure(message, { lost });
  }

  function refused(step, status, said) {
    if (said === 'Invalid login credentials') return failure('账号验证失败，请重新登录。');
    if (status === 429) return report(step, '请求过于频繁，请稍后再试。', said);
    if ([400, 409, 422].includes(status)) return report(step, '云端拒绝了这些内容，请检查后再试。', said);
    return report(step, '日记服务暂时不可用，请稍后重试。', said, status >= 500);
  }

  const unreadable = (step, said) => report(step, '日记数据格式不正确。', said, true);

  async function rpc(name, params) {
    const current = credentials();
    let response, body;
    try {
      response = await fetch(current.url + '/rest/v1/rpc/' + name, {
        method: 'POST',
        headers: { apikey: current.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_username: current.username, p_password: current.password, ...params })
      });
      body = await response.text();
    } catch (error) {
      throw report(name, '云端连接失败，请检查网络后重试。', error.message, true);
    }
    let data;
    try { data = body ? JSON.parse(body) : null; } catch { /* data stays undefined */ }
    if (!response.ok) throw refused(name, response.status, data?.message || data?.details);
    if (data === undefined) throw unreadable(name, 'The answer is not JSON.');
    return data;
  }

  async function list(name, params) {
    const rows = await rpc(name, params);
    if (!Array.isArray(rows) || !rows.every(isEntry)) throw unreadable(name);
    return rows;
  }

  const parameters = entry => ({
    p_date: entry.date, p_title: entry.title, p_content: entry.content,
    p_category: entry.category, p_tags: entry.tags, p_duration_min: entry.duration_min
  });
  const savedRow = (name, result) => {
    const row = Array.isArray(result) ? result[0] : result;
    if (!isEntry(row)) throw unreadable(name);
    return row;
  };

  return {
    search: (keyword, category) => list('planner_diary_search', { p_keyword: keyword, p_category: category }),
    listDay: date => list('planner_diary_list_day', { p_date: date }),
    listWeek: (start, end) => list('planner_diary_list_week', { p_week_start: start, p_week_end: end }),
    create: async entry => savedRow('planner_diary_create', await rpc('planner_diary_create', parameters(entry))),
    // null: there is no entry with this id any more.
    async update(id, entry) {
      const result = await rpc('planner_diary_update', { ...parameters(entry), p_id: id });
      return Array.isArray(result) && !result.length ? null : savedRow('planner_diary_update', result);
    },
    // false: there is no entry with this id any more.
    async remove(id) {
      const deleted = await rpc('planner_diary_delete', { p_id: id });
      if (typeof deleted !== 'boolean') throw unreadable('planner_diary_delete');
      return deleted;
    }
  };
}
