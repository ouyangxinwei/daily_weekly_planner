// Diary RPC access. Function names and parameters are the existing database contract.
// Failures are reported once, here. "Not signed in" is a user state and is not reported.
export function createDiaryApi({ auth, t, reportError }) {
  function credentials() {
    const current = auth?.getAuth?.();
    if (!current?.username || !current?.password || !current?.url || !current?.key) throw Error(t('请先登录慢慢计划账号。'));
    return current;
  }

  async function rpc(name, params) {
    const current = credentials();
    let response;
    try {
      response = await fetch(current.url + '/rest/v1/rpc/' + name, {
        method: 'POST',
        headers: { apikey: current.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_username: current.username, p_password: current.password, ...params })
      });
    } catch (error) {
      reportError(error, name);
      throw error;
    }
    const body = await response.text();
    let data;
    try { data = body ? JSON.parse(body) : null; } catch (_) { /* handled by the status check */ }
    if (!response.ok) {
      const error = Error(data?.message || data?.details || t('日记服务暂时不可用，请稍后重试。'));
      reportError(error, name);
      throw error;
    }
    return data;
  }

  function checked(value, valid, message, step) {
    if (valid) return value;
    const error = Error(t(message));
    reportError(error, step);
    throw error;
  }

  async function list(name, params) {
    const rows = await rpc(name, params);
    return checked(rows, Array.isArray(rows), '日记数据格式不正确。', 'load');
  }

  return {
    search: (keyword, category) => list('planner_diary_search', { p_keyword: keyword, p_category: category }),
    listDay: date => list('planner_diary_list_day', { p_date: date }),
    listWeek: (start, end) => list('planner_diary_list_week', { p_week_start: start, p_week_end: end }),
    async save(entry, id) {
      const params = {
        p_date: entry.date, p_title: entry.title, p_content: entry.content,
        p_category: entry.category, p_tags: entry.tags, p_duration_min: entry.duration_min
      };
      const result = id ? await rpc('planner_diary_update', { ...params, p_id: id }) : await rpc('planner_diary_create', params);
      const row = Array.isArray(result) ? result[0] : result;
      return checked(row, Boolean(row), '保存日记失败。', 'save');
    },
    remove: id => rpc('planner_diary_delete', { p_id: id })
  };
}
