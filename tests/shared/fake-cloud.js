// Stands in for every outside service. Each test gets a new one with these normal answers.
import { companyRecords, dayInJapan, stockAnswer, weatherCity } from './data.js';

export const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
export const offline = () => { throw new TypeError('offline'); };

function companyAnswer(url, method, records) {
  const list = items => json({ data: { items, total: items.length } });
  if (url.includes('/auth/verify')) return json({ data: { authenticated: true } });
  if (/repositor/.test(url)) return json({ data: { repositories: [] } });
  if (method !== 'GET') return json({ data: { id: 'new' } });
  if (/\/customers(\?|$)/.test(url)) return list(records.customer);
  const type = url.match(/record_type=([a-z_]+)/)?.[1];
  return list(records[type] || []);
}

const diaryRow = () => ({ id: '1', date: dayInJapan(), title: 'DIARY-ONE', category: 'other', tags: ['a'], content: 'x', duration_min: 5 });

function normalAnswer(url, method, records) {
  if (url.includes('open-meteo')) return json([weatherCity(18), weatherCity(17)]);
  if (url.includes('stock-market-api')) return json(stockAnswer());
  if (url.includes('planner_diary')) return json([diaryRow()]);
  if (url.includes('company-api')) return companyAnswer(url, method, records);
  if (url.includes('/rpc/')) return json(null);
  return offline();
}

export function createCloud() {
  const rules = [];
  const cloud = {
    requests: [], // { method, url, body, headers }; JSON bodies are parsed, files stay as they are
    records: companyRecords(),
    // Answers requests whose address contains `part`. `answer` may return nothing to get the normal answer.
    // The newest rule is asked first.
    on(part, answer) { rules.unshift({ part, answer }); },
    // Holds the next request to `part` until release() is called. `method`: only a request of this kind.
    hold(part, method) {
      let release, arrived;
      const gate = new Promise(resolve => { release = resolve; });
      const reached = new Promise(resolve => { arrived = resolve; });
      let used = false;
      cloud.on(part, async request => {
        if (used || (method && request.method !== method)) return undefined;
        used = true;
        arrived();
        await gate;
        return undefined;
      });
      return { reached, release };
    },
    find: (part, method) => cloud.requests.filter(request => request.url.includes(part) && (!method || request.method === method)),
    async fetch(url, options = {}) {
      const method = options.method || 'GET';
      const request = { method, url, body: typeof options.body === 'string' ? JSON.parse(options.body) : options.body ?? null, headers: options.headers || {} };
      cloud.requests.push(request);
      for (const rule of rules) {
        const answer = url.includes(rule.part) ? await rule.answer(request) : undefined;
        if (answer) return answer;
      }
      return normalAnswer(url, method, cloud.records);
    }
  };
  return cloud;
}
