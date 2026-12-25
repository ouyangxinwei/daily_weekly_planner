// Learning meetings module — V10.71.
// Independent module, maintained manually: data is kept in this browser's localStorage
// and moved between devices with JSON export / import. The cloud backend
// (learning_meetings_data + company-api /learning-meetings) is kept in the repo but unused.
// Dates and times are Asia/Tokyo local values; .ics export converts timed events to UTC.
(function () {
  'use strict';
  const STORAGE_KEY = 'planner:learning_meetings';
  const REGIONS = ['tokyo', 'yokohama', 'online', 'other'];
  const FORMATS = ['offline', 'live', 'recorded', 'hybrid'];
  const $ = id => document.getElementById(id);
  let workspace = $('learning-meetings-workspace');
  if (!workspace) return;
  // Registry ctx (rollout R3): workspace becomes ctx.root and storage failures go to ctx.reportError;
  // without ctx a load failure keeps the old console.warn. Invalid import files are user errors and are not reported.
  let reportError = null;
  const report = (e, step, fallback) => { if (reportError) reportError(e, step); else if (fallback) console.warn(fallback); };
  const root = $('learning-meetings-root');

  const dictionaries = {
    zh: {
      title: '学习会议', subtitle: '记录想参加的学习会议、讲座和展会，可导出 .ics 加入 Google 日历等。时间均为日本时间。',
      add: '＋ 新增会议', exportAll: '导出全部 .ics', aiOpen: 'AI 解析助手', close: '关闭',
      upcoming: '即将举行', past: '已结束', empty: '还没有会议。可以手动新增，或用 AI 解析助手批量导入。',
      edit: '编辑', remove: '删除', exportOne: '导出 .ics', open: '打开网址',
      fTitle: '名称', fStartDate: '开始日期', fStartTime: '开始时间', fEndDate: '结束日期', fEndTime: '结束时间',
      fRegion: '地区', fFormat: '形式', fLocation: '地点', fCost: '费用', fUrl: '网址', fDescription: '简介', fReminder: '提前提醒（分钟）',
      timeHint: '不填开始时间即为全天活动；跨多天的展会填写结束日期。',
      save: '保存', cancel: '取消', newTitle: '新增会议', editTitle: '编辑会议',
      r_tokyo: '东京', r_yokohama: '横滨', r_online: '线上', r_other: '其他地区',
      f_offline: '线下', f_live: '线上直播', f_recorded: '录播', f_hybrid: '线上线下',
      allDay: '全天', untilPrefix: '至 ',
      aiTitle: 'AI 解析助手', aiStep1: '① 选择要整理的月份，把活动信息（网页文字、邮件等）粘贴到下面的输入框。时间均按日本时间（Asia/Tokyo）。',
      aiStep2: '② 点「复制提示词」（已包含月份和活动信息），发给 Claude 等 AI。',
      aiStep3: '③ 把 AI 返回的 JSON 粘贴到下面，点「预览」确认后导入。不在所选月份内的活动会被忽略。', copy: '复制提示词', copied: '已复制。',
      fMonth: '📅 筛选月份', sourceLabel: '📝 活动信息', sourcePlaceholder: '请在此处粘贴活动文本（网页文字、邮件等），然后点「复制提示词」', showPrompt: '查看完整提示词',
      errSource: '请先在「活动信息」里粘贴活动文本。', errMonth: '请先选择月份。',
      previewInfoMonth: '可导入 {ok} 条；{outside} 条不在所选月份已忽略；跳过 {skip} 条（缺少名称/开始日期，或已存在同名同日的会议）。',
      filterFormat: '形式', filterFee: '费用', filterRegion: '地域', fAll: '全部', fmtOnline: '线上', fmtOffline: '线下',
      fFee: '费用类型', fee_unknown: '未注明（按费用自动判断）', fee_free: '无料', fee_paid: '有料',
      filterCount: '显示 {n} / {total} 条', noMatch: '没有符合筛选条件的会议。',
      pastePlaceholder: '在这里粘贴 AI 返回的 JSON 数组', preview: '预览', importConfirm: '导入 {n} 条', back: '返回列表',
      previewInfo: '可导入 {ok} 条；跳过 {skip} 条（缺少名称/开始日期，或已存在同名同日的会议）。',
      imported: '已导入 {n} 条会议。', saved: '已保存。', deleted: '已删除。',
      confirmDelete: '确定删除「{t}」吗？',
      reminderNote: '提示：Google 日历导入 .ics 时会忽略提醒设置，请在 Google 日历中自行设置通知；Apple 日历等会保留提醒。',
      errTitle: '请填写名称。', errStart: '请填写开始日期。', errEnd: '结束日期不能早于开始日期。', errEndTime: '填写结束时间前请先填写开始时间。', errTimeOrder: '结束时间不能早于开始时间。',
      errJson: 'JSON 格式错误：{m}', errArray: 'JSON 必须是数组。', errNothing: '没有可导入的会议。', exportNone: '没有可导出的会议。',
      errLoad: '读取本地数据失败：{m}', errSave: '保存失败：{m}',
      jsonHint: '（请检查引号、逗号和括号是否完整匹配）',
      clearAll: '🗑️ 清空已导入', countInfo: '当前共 {n} 条会议记录', clearNone: '当前没有可清空的数据。',
      clearConfirm: '⚠️ 确定要清空全部 {n} 条会议记录吗？\n此操作不可撤销！需要保留的话请先「导出 JSON 备份」。', cleared: '✅ 已清空所有会议记录。',
      exportJson: '导出 JSON 备份', importJson: '导入 JSON 文件',
      localNote: '数据只保存在当前浏览器（不同步到云端）。换设备或清除浏览器数据前，请先「导出 JSON 备份」；在新设备用「导入 JSON 文件」恢复（同名同日的会议会跳过）。'
    },
    en: {
      title: 'Learning Meetings', subtitle: 'Track study sessions, talks and expos you want to attend, and export .ics files for Google Calendar and others. All times are Japan time.',
      add: '＋ Add meeting', exportAll: 'Export all .ics', aiOpen: 'AI parsing helper', close: 'Close',
      upcoming: 'Upcoming', past: 'Past', empty: 'No meetings yet. Add one manually or import several with the AI parsing helper.',
      edit: 'Edit', remove: 'Delete', exportOne: 'Export .ics', open: 'Open link',
      fTitle: 'Title', fStartDate: 'Start date', fStartTime: 'Start time', fEndDate: 'End date', fEndTime: 'End time',
      fRegion: 'Region', fFormat: 'Format', fLocation: 'Location', fCost: 'Cost', fUrl: 'URL', fDescription: 'Description', fReminder: 'Reminder (minutes before)',
      timeHint: 'Leave the start time empty for an all-day event; set an end date for multi-day expos.',
      save: 'Save', cancel: 'Cancel', newTitle: 'Add meeting', editTitle: 'Edit meeting',
      r_tokyo: 'Tokyo', r_yokohama: 'Yokohama', r_online: 'Online', r_other: 'Other area',
      f_offline: 'In person', f_live: 'Live online', f_recorded: 'Recorded', f_hybrid: 'Hybrid',
      allDay: 'All day', untilPrefix: 'until ',
      aiTitle: 'AI parsing helper', aiStep1: '1. Choose the month to process and paste the event information (web page text, e-mail, etc.) into the box below. All times are Japan time (Asia/Tokyo).',
      aiStep2: '2. Click "Copy prompt" (it already contains the month and the event text) and send it to Claude or another AI.',
      aiStep3: '3. Paste the JSON returned by the AI below, preview it, then import. Events outside the selected month are ignored.', copy: 'Copy prompt', copied: 'Copied.',
      fMonth: '📅 Month', sourceLabel: '📝 Event information', sourcePlaceholder: 'Paste the event text (web page, e-mail, etc.) here, then click "Copy prompt"', showPrompt: 'Show full prompt',
      errSource: 'Paste the event text into "Event information" first.', errMonth: 'Choose a month first.',
      previewInfoMonth: '{ok} can be imported; {outside} outside the selected month ignored; {skip} skipped (missing title / start date, or same title and date already exists).',
      filterFormat: 'Format', filterFee: 'Fee', filterRegion: 'Area', fAll: 'All', fmtOnline: 'Online', fmtOffline: 'In person',
      fFee: 'Fee type', fee_unknown: 'Not stated (auto from cost)', fee_free: 'Free', fee_paid: 'Paid',
      filterCount: 'Showing {n} / {total}', noMatch: 'No meetings match the filters.',
      pastePlaceholder: 'Paste the JSON array returned by the AI here', preview: 'Preview', importConfirm: 'Import {n}', back: 'Back to list',
      previewInfo: '{ok} can be imported; {skip} skipped (missing title/start date, or a meeting with the same title and date already exists).',
      imported: 'Imported {n} meetings.', saved: 'Saved.', deleted: 'Deleted.',
      confirmDelete: 'Delete "{t}"?',
      reminderNote: 'Note: Google Calendar ignores reminders when importing .ics files, so set notifications in Google Calendar; Apple Calendar and others keep them.',
      errTitle: 'Enter a title.', errStart: 'Enter a start date.', errEnd: 'The end date cannot be before the start date.', errEndTime: 'Enter a start time before the end time.', errTimeOrder: 'The end time cannot be before the start time.',
      errJson: 'Invalid JSON: {m}', errArray: 'The JSON must be an array.', errNothing: 'Nothing to import.', exportNone: 'No meetings to export.',
      errLoad: 'Could not read local data: {m}', errSave: 'Could not save: {m}',
      jsonHint: ' (check that quotes, commas and brackets are complete and matched)',
      clearAll: '🗑️ Clear all', countInfo: '{n} meetings in total', clearNone: 'There is nothing to clear.',
      clearConfirm: '⚠️ Clear all {n} meetings?\nThis cannot be undone. Export a JSON backup first if you want to keep them.', cleared: '✅ All meetings cleared.',
      exportJson: 'Export JSON backup', importJson: 'Import JSON file',
      localNote: 'Data is stored only in this browser (not synced to the cloud). Export a JSON backup before switching devices or clearing browser data, then use Import JSON file on the new device (meetings with the same title and date are skipped).'
    },
    ja: {
      title: '学習イベント', subtitle: '参加したい勉強会・講座・展示会を記録し、.ics で Google カレンダーなどに追加できます。時刻はすべて日本時間です。',
      add: '＋ イベント追加', exportAll: 'すべて .ics 出力', aiOpen: 'AI 解析アシスタント', close: '閉じる',
      upcoming: '開催予定', past: '終了', empty: 'まだイベントがありません。手動で追加するか、AI 解析アシスタントでまとめて取り込めます。',
      edit: '編集', remove: '削除', exportOne: '.ics 出力', open: 'リンクを開く',
      fTitle: '名称', fStartDate: '開始日', fStartTime: '開始時刻', fEndDate: '終了日', fEndTime: '終了時刻',
      fRegion: '地域', fFormat: '形式', fLocation: '場所', fCost: '費用', fUrl: 'URL', fDescription: '概要', fReminder: 'リマインダー（分前）',
      timeHint: '開始時刻が空なら終日イベントになります。複数日の展示会は終了日を入力してください。',
      save: '保存', cancel: 'キャンセル', newTitle: 'イベント追加', editTitle: 'イベント編集',
      r_tokyo: '東京', r_yokohama: '横浜', r_online: 'オンライン', r_other: 'その他の地域',
      f_offline: '会場', f_live: 'ライブ配信', f_recorded: '録画配信', f_hybrid: 'ハイブリッド',
      allDay: '終日', untilPrefix: '〜',
      aiTitle: 'AI 解析アシスタント', aiStep1: '① 対象の月を選び、イベント情報（Web ページの文章、メールなど）を下の入力欄に貼り付けます。時刻はすべて日本時間（Asia/Tokyo）です。',
      aiStep2: '② 「プロンプトをコピー」（月とイベント情報を含みます）を押し、Claude などの AI に送ります。',
      aiStep3: '③ AI が返した JSON を下に貼り付け、「プレビュー」で確認してから取り込みます。選択した月以外のイベントは無視されます。', copy: 'プロンプトをコピー', copied: 'コピーしました。',
      fMonth: '📅 対象月', sourceLabel: '📝 イベント情報', sourcePlaceholder: 'ここにイベントの文章（Web ページ、メールなど）を貼り付け、「プロンプトをコピー」を押してください', showPrompt: 'プロンプト全文を表示',
      errSource: '先に「イベント情報」に文章を貼り付けてください。', errMonth: '先に月を選んでください。',
      previewInfoMonth: '取り込み可能 {ok} 件；選択した月以外 {outside} 件は無視；スキップ {skip} 件（名称・開始日なし、または同名・同日が既に存在）。',
      filterFormat: '形式', filterFee: '費用', filterRegion: '地域', fAll: 'すべて', fmtOnline: 'オンライン', fmtOffline: '会場',
      fFee: '費用区分', fee_unknown: '未記載（費用から自動判定）', fee_free: '無料', fee_paid: '有料',
      filterCount: '{n} / {total} 件を表示', noMatch: '条件に合うイベントはありません。',
      pastePlaceholder: 'AI が返した JSON 配列をここに貼り付け', preview: 'プレビュー', importConfirm: '{n} 件取り込む', back: '一覧に戻る',
      previewInfo: '取り込み可能 {ok} 件、スキップ {skip} 件（名称・開始日がない、または同名・同日のイベントが既にある）。',
      imported: '{n} 件取り込みました。', saved: '保存しました。', deleted: '削除しました。',
      confirmDelete: '「{t}」を削除しますか？',
      reminderNote: '注意：Google カレンダーは .ics 取り込み時にリマインダーを無視するため、通知は Google カレンダー側で設定してください。Apple カレンダーなどでは保持されます。',
      errTitle: '名称を入力してください。', errStart: '開始日を入力してください。', errEnd: '終了日は開始日より前にできません。', errEndTime: '終了時刻の前に開始時刻を入力してください。', errTimeOrder: '終了時刻は開始時刻より前にできません。',
      errJson: 'JSON の形式が正しくありません：{m}', errArray: 'JSON は配列である必要があります。', errNothing: '取り込めるイベントがありません。', exportNone: '出力するイベントがありません。',
      errLoad: 'ローカルデータの読み込みに失敗しました：{m}', errSave: '保存に失敗しました：{m}',
      jsonHint: '（引用符・カンマ・括弧の対応を確認してください）',
      clearAll: '🗑️ すべて消去', countInfo: '全 {n} 件', clearNone: '消去するデータはありません。',
      clearConfirm: '⚠️ {n} 件のイベントをすべて消去しますか？\nこの操作は元に戻せません。残したい場合は先に「JSON バックアップを書き出す」を行ってください。', cleared: '✅ すべてのイベントを消去しました。',
      exportJson: 'JSON バックアップを書き出す', importJson: 'JSON ファイルを読み込む',
      localNote: 'データはこのブラウザだけに保存されます（クラウド同期なし）。端末を変える前やブラウザのデータを消す前に「JSON バックアップを書き出す」を行い、新しい端末で「JSON ファイルを読み込む」で復元してください（同名・同日のイベントはスキップ）。'
    }
  };
  // i18n comes from the module registry context (batch 6); the global stays as fallback.
  let i18n = null;
  function lang() { const api = i18n || window.PlannerI18n; const l = api && api.getLanguage ? api.getLanguage() : 'zh'; return dictionaries[l] ? l : 'zh'; }
  function T(k, vars) {
    let s = dictionaries[lang()][k] || dictionaries.zh[k] || k;
    if (vars) for (const [key, v] of Object.entries(vars)) s = s.split('{' + key + '}').join(String(v));
    return s;
  }

  // ---------- state ----------
  let meetings = [];
  let loaded = false;
  let view = 'list'; // list | form | ai
  let renderedView = 'list';
  let importError = ''; // JSON parse / import errors, shown only inside the AI import view
  let editingId = null;
  let pendingImport = null;
  let aiMonth = '';   // YYYY-MM selected in the AI helper
  let aiSource = '';  // raw event text pasted by the user
  let aiPaste = '';  // JSON text in the import box; kept when the page is rendered again
  const filters = { format: 'all', fee: 'all', region: 'all' };
  let message = '', messageDanger = false;

  // ---------- helpers ----------
  const nowIso = () => new Date().toISOString();
  const uid = () => 'lm-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  function todayJst() {
    const d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function h(tag, attrs, children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'text') el.textContent = v;
      else if (k === 'className') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of [].concat(children || [])) if (c) el.append(c);
    return el;
  }
  function normTime(v) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '').trim());
    if (!m) return '';
    const hh = Number(m[1]), mm = Number(m[2]);
    if (hh > 23 || mm > 59) return '';
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }
  function normDate(v) {
    const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(String(v || '').trim());
    if (!m) return '';
    const s = m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    const d = new Date(s + 'T00:00:00Z');
    return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? '' : s;
  }
  const REGION_ALIASES = { '线下-东京': 'tokyo', '东京': 'tokyo', '東京': 'tokyo', '线下-横滨': 'yokohama', '横滨': 'yokohama', '横浜': 'yokohama', '线上': 'online', 'オンライン': 'online' };
  const FORMAT_ALIASES = { '线下': 'offline', '線下': 'offline', '会場': 'offline', '线上直播': 'live', '直播': 'live', 'ライブ配信': 'live', '录播': 'recorded', '録画': 'recorded', '混合': 'hybrid', 'ハイブリッド': 'hybrid' };

  // Normalize one record (from the form, the cloud, or AI JSON in snake_case or camelCase).
  const FEE_TYPES = ['unknown', 'free', 'paid'];
  function feeFromCost(cost) {
    const c = String(cost || '');
    if (/無料|免费|免費|free|無償|(^|[^\d,])0\s*円/i.test(c)) return 'free';
    if (/有料|円|¥|￥|yen|元|\$|\d/i.test(c)) return 'paid';
    return 'unknown';
  }
  function normalize(input, existing) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    const pick = (...keys) => { for (const k of keys) if (input[k] !== undefined && input[k] !== null) return input[k]; return ''; };
    const title = String(pick('title', 'name', 'summary')).trim().slice(0, 300);
    const startDate = normDate(pick('startDate', 'start_date', 'date'));
    if (!title || !startDate) return null;
    const startTime = normTime(pick('startTime', 'start_time'));
    let endDate = normDate(pick('endDate', 'end_date'));
    if (endDate && endDate < startDate) endDate = '';
    if (endDate === startDate) endDate = '';
    const endTime = startTime ? normTime(pick('endTime', 'end_time')) : '';
    const regionRaw = String(pick('region', 'category')).trim();
    const formatRaw = String(pick('format', 'format_type')).trim();
    const region = REGIONS.includes(regionRaw.toLowerCase()) ? regionRaw.toLowerCase() : (REGION_ALIASES[regionRaw] || 'other');
    const format = FORMATS.includes(formatRaw.toLowerCase()) ? formatRaw.toLowerCase() : (FORMAT_ALIASES[formatRaw] || (region === 'online' ? 'live' : 'offline'));
    let url = String(pick('url')).trim().slice(0, 2000);
    try { if (url && !/^https?:$/.test(new URL(url).protocol)) url = ''; } catch (e) { url = ''; }
    const reminderRaw = Number(pick('reminderMinutes', 'reminder_minutes'));
    const reminderMinutes = Number.isInteger(reminderRaw) && reminderRaw >= 0 && reminderRaw <= 10080 ? reminderRaw : 15;
    const cost = String(pick('cost')).trim().slice(0, 200);
    const feeRaw = String(pick('feeType', 'fee_type')).trim().toLowerCase();
    const feeType = feeRaw === 'free' || feeRaw === 'paid' ? feeRaw : feeFromCost(cost);
    const stamp = nowIso();
    return {
      id: existing ? existing.id : (typeof input.id === 'string' && input.id.startsWith('lm-') ? input.id : uid()),
      title, startDate, startTime, endDate, endTime,
      location: String(pick('location')).trim().slice(0, 500),
      cost, feeType,
      description: String(pick('description')).trim().slice(0, 5000),
      url, region, format, reminderMinutes,
      createdAt: existing ? existing.createdAt : (typeof input.createdAt === 'string' && !Number.isNaN(Date.parse(input.createdAt)) ? input.createdAt : stamp),
      updatedAt: typeof input.updatedAt === 'string' && !existing && !Number.isNaN(Date.parse(input.updatedAt)) ? input.updatedAt : stamp
    };
  }
  const sortKey = m => m.startDate + 'T' + (m.startTime || '00:00');
  const isPast = m => (m.endDate || m.startDate) < todayJst();

  // ---------- local storage (manual maintenance) ----------
  function load() {
    if (loaded) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(list)) throw new TypeError('stored data must be a JSON array');
      const ids = new Set();
      meetings = list.map((m, index) => {
        const n = normalize(m, m && m.id ? m : null);
        if (!n) throw new TypeError('invalid meeting record at index ' + index);
        if (n && typeof m.updatedAt === 'string') n.updatedAt = m.updatedAt; // keep stored timestamp on load
        return withUniqueId(n, ids);
      });
      loaded = true;
      messageDanger = false;
    } catch (e) {
      // Fail closed: do not mark the store as loaded or allow an empty-list save.
      // Keeping the original localStorage value intact gives the user a chance to recover it.
      message = T('errLoad', { m: e.message });
      messageDanger = true;
      report(e, 'load', '[learning-meetings] ' + message);
    }
  }
  async function persist(next, okMessage, options = {}) {
    if (!loaded && options.recovery !== true) {
      setMessage(T('errLoad', { m: '请先通过有效 JSON 导入恢复原始数据' }), true);
      return false;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      meetings = next;
      loaded = true;
      messageDanger = false;
      setMessage(okMessage);
      return true;
    } catch (e) {
      report(e, 'save');
      setMessage(T('errSave', { m: e.message }), true);
      return false;
    }
  }
  function saveFile(text, name, type) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([text], { type }));
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportJson() {
    if (!meetings.length) { setMessage(T('exportNone'), true); return; }
    saveFile(JSON.stringify(meetings, null, 2), 'learning-meetings-' + todayJst() + '.json', 'application/json;charset=utf-8');
  }
  function importJsonFile() {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const text = await file.text();
      view = 'ai';
      try { aiPaste = text; pendingImport = Object.assign({ text }, parseImport(text)); message = ''; importError = ''; render(); }
      catch (e) { pendingImport = null; importError = e.message; message = ''; render(); }
    };
    input.click();
  }
  function setMessage(text, danger) {
    message = text || ''; messageDanger = Boolean(danger);
    if (!showFormMessage()) render();
  }
  // While the form is open only the message changes: a full render would discard what the user typed.
  function showFormMessage() {
    const form = view === 'form' ? root.querySelector('.lm-form') : null;
    if (!form) return false;
    root.querySelector('.lm-message')?.remove();
    if (message) form.before(messageNode());
    if (messageDanger) root.querySelector('.lm-message')?.scrollIntoView({ block: 'nearest' });
    return true;
  }
  const messageNode = () => h('p', { className: 'lm-message' + (messageDanger ? ' lm-danger-text' : ''), role: 'status', text: message });

  // ---------- ICS ----------
  const pad = n => String(n).padStart(2, '0');
  function icsDate(dateStr) { return dateStr.replace(/-/g, ''); }
  function addDays(dateStr, n) { const d = new Date(dateStr + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  // JST local date+time -> UTC "YYYYMMDDTHHMMSSZ"
  function jstToUtc(dateStr, timeStr, plusMinutes) {
    const [y, mo, d] = dateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    const t = new Date(Date.UTC(y, mo - 1, d, hh - 9, mm + (plusMinutes || 0)));
    return t.getUTCFullYear() + pad(t.getUTCMonth() + 1) + pad(t.getUTCDate()) + 'T' + pad(t.getUTCHours()) + pad(t.getUTCMinutes()) + '00Z';
  }
  function icsEscape(v) { return String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  // Fold lines at 75 octets without splitting multi-byte characters (RFC 5545 3.1).
  function fold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const out = []; let cur = ''; let bytes = 0; let limit = 75;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n ');
  }
  function toIcs(list) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//daily_weekly_planner//Learning Meetings//JA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    for (const m of list) {
      lines.push('BEGIN:VEVENT', 'UID:' + m.id + '@daily-weekly-planner', 'DTSTAMP:' + stamp);
      let description = m.description || '';
      if (m.startTime) {
        lines.push('DTSTART:' + jstToUtc(m.startDate, m.startTime));
        if (m.endTime) lines.push('DTEND:' + jstToUtc(m.endDate || m.startDate, m.endTime));
        else {
          lines.push('DTEND:' + jstToUtc(m.startDate, m.startTime, 60));
          if (m.endDate) description = (description ? description + '\n' : '') + '(' + T('untilPrefix') + m.endDate + ')';
        }
      } else {
        // All-day: DTEND is exclusive, so add one day after the last day.
        lines.push('DTSTART;VALUE=DATE:' + icsDate(m.startDate));
        lines.push('DTEND;VALUE=DATE:' + icsDate(addDays(m.endDate || m.startDate, 1)));
      }
      lines.push('SUMMARY:' + icsEscape(m.title));
      const extra = [m.cost ? T('fCost') + ': ' + m.cost : '', m.url].filter(Boolean).join('\n');
      if (description || extra) lines.push('DESCRIPTION:' + icsEscape([description, extra].filter(Boolean).join('\n')));
      if (m.location) lines.push('LOCATION:' + icsEscape(m.location));
      if (m.url) lines.push('URL:' + m.url);
      if (m.reminderMinutes > 0) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(m.title), 'TRIGGER:-PT' + m.reminderMinutes + 'M', 'END:VALARM');
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  function download(list, name) {
    if (!list.length) { setMessage(T('exportNone'), true); return; }
    const url = URL.createObjectURL(new Blob([toIcs(list)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const safeName = s => s.replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40);

  // ---------- AI prompt ----------
  function monthRange(month) {
    if (!/^\d{4}-\d{2}$/.test(month || '')) return null;
    const [y, mo] = month.split('-').map(Number);
    const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    return { year: y, month: mo, start: month + '-01', end: month + '-' + String(last).padStart(2, '0') };
  }
  function aiPrompt(month, source) {
    const r = monthRange(month) || monthRange(todayJst().slice(0, 7));
    return [
      '你是活动信息整理助手。请从我提供的文字（网页、邮件、活动列表等）中提取学习会议、讲座、研讨会和展会，只输出一个 JSON 数组，不要输出任何解释或 Markdown 代码块标记。',
      '只提取在 ' + r.year + ' 年 ' + r.month + ' 月（' + r.start + ' ～ ' + r.end + '）期间举行的活动；跨月的多日活动只要有日期落在该月也要输出。',
      '每个元素包含以下字段：',
      '- title：活动名称（必填）',
      '- start_date：开始日期 YYYY-MM-DD（必填；只写了月日时，年份按 ' + r.year + ' 年）',
      '- start_time：开始时间 HH:MM（24 小时制，日本时间）；全天活动或不确定时写 null',
      '- end_date：结束日期 YYYY-MM-DD；当天结束或不确定写 null',
      '- end_time：结束时间 HH:MM；不确定写 null',
      '- location：会场名称和地址（线上活动写平台名或 "オンライン"）；不确定写 ""',
      '- cost：费用金额（如 "無料"、"1,000円"）；不确定写 ""',
      '- fee_type：只能是 "free"（无料）、"paid"（有料）、"unknown"（未注明）之一',
      '- description：一两句话的内容简介',
      '- url：活动网址；没有写 ""',
      '- region：只能是 "tokyo"、"yokohama"、"online"、"other" 之一（按会场地址判断）',
      '- format：只能是 "offline"（线下）、"live"（线上直播）、"recorded"（录播/随时观看）、"hybrid"（线上线下同时）之一',
      '所有时间按日本时间（Asia/Tokyo）。',
      '',
      '以下是要整理的活动信息：',
      '"""',
      String(source || '').trim() || '（在这里粘贴活动信息）',
      '"""'
    ].join('\n');
  }
  // Every meeting needs its own id: editing and deleting work by id. A taken id is replaced.
  function withUniqueId(meeting, ids) {
    if (ids.has(meeting.id)) meeting.id = uid();
    ids.add(meeting.id);
    return meeting;
  }
  // month: 'YYYY-MM' to keep only events overlapping that month, or null for no month filter.
  function parseImport(text, month) {
    const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    let data;
    try { data = JSON.parse(cleaned); } catch (e) { throw new Error(T('errJson', { m: e.message }) + T('jsonHint')); }
    if (!Array.isArray(data)) throw new Error(T('errArray'));
    const range = month ? monthRange(month) : null;
    const existing = new Set(meetings.map(m => m.title + '|' + m.startDate));
    const ids = new Set(meetings.map(m => m.id));
    const ok = []; let skip = 0; let outside = 0;
    for (const raw of data) {
      const m = normalize(raw);
      if (!m) throw new TypeError('导入数据第 ' + (ok.length + skip + outside + 1) + ' 条记录格式无效；为避免静默丢失，未生成导入预览。');
      if (range && (m.startDate > range.end || (m.endDate || m.startDate) < range.start)) { outside++; continue; }
      const key = m.title + '|' + m.startDate;
      if (existing.has(key)) { skip++; continue; }
      existing.add(key); ok.push(withUniqueId(m, ids));
    }
    return { ok, skip, outside, month: range ? month : null };
  }

  // ---------- rendering ----------
  function badge(text, cls) { return h('span', { className: 'lm-badge ' + (cls || ''), text }); }
  function whenText(m) {
    const range = m.endDate ? m.startDate + ' – ' + m.endDate : m.startDate;
    if (!m.startTime) return range + ' · ' + T('allDay');
    return range + ' ' + m.startTime + (m.endTime ? '–' + m.endTime : '');
  }
  function itemView(m) {
    return h('article', { className: 'lm-item' + (isPast(m) ? ' is-past' : ''), 'data-meeting-id': m.id }, [
      h('div', { className: 'lm-item-head' }, [
        h('strong', { text: m.title }),
        h('span', { className: 'lm-badges' }, [badge(T('r_' + m.region)), badge(T('f_' + m.format), 'lm-format'), m.feeType !== 'unknown' ? badge(T('fee_' + m.feeType), 'lm-fee') : null])
      ]),
      h('div', { className: 'lm-when', text: whenText(m) }),
      m.location ? h('div', { className: 'lm-meta', text: '📍 ' + m.location }) : null,
      m.cost ? h('div', { className: 'lm-meta', text: '💴 ' + m.cost }) : null,
      m.description ? h('p', { className: 'lm-desc', text: m.description }) : null,
      h('div', { className: 'lm-actions' }, [
        m.url ? h('a', { className: 'lm-link', href: m.url, target: '_blank', rel: 'noopener noreferrer', text: T('open') }) : null,
        h('button', { type: 'button', className: 'secondary', text: T('exportOne'), onclick: () => download([m], 'meeting-' + safeName(m.title) + '-' + m.startDate + '.ics') }),
        h('button', { type: 'button', className: 'secondary', text: T('edit'), onclick: () => { editingId = m.id; view = 'form'; render(); } }),
        h('button', { type: 'button', className: 'secondary lm-danger', text: T('remove'), onclick: () => removeMeeting(m) })
      ])
    ]);
  }
  const ONLINE_FORMATS = ['live', 'recorded', 'hybrid'];
  const OFFLINE_FORMATS = ['offline', 'hybrid'];
  function matchesFilters(m) {
    if (filters.format === 'online' && !ONLINE_FORMATS.includes(m.format)) return false;
    if (filters.format === 'offline' && !OFFLINE_FORMATS.includes(m.format)) return false;
    if (filters.fee !== 'all' && m.feeType !== filters.fee) return false;
    if (filters.region !== 'all' && m.region !== filters.region) return false;
    return true;
  }
  function filterBar(shown, total) {
    const sel = (key, label, options) => {
      const s = h('select', { 'aria-label': label, onchange: e => { filters[key] = e.target.value; render(); } });
      options.forEach(([val, text]) => s.append(h('option', { value: val, text, selected: filters[key] === val })));
      return h('label', { className: 'lm-filter' }, [h('span', { text: label }), s]);
    };
    return h('div', { className: 'lm-filters' }, [
      sel('format', T('filterFormat'), [['all', T('fAll')], ['online', T('fmtOnline')], ['offline', T('fmtOffline')]]),
      sel('fee', T('filterFee'), [['all', T('fAll')], ['free', T('fee_free')], ['paid', T('fee_paid')]]),
      sel('region', T('filterRegion'), [['all', T('fAll')], ['tokyo', T('r_tokyo')], ['yokohama', T('r_yokohama')]]),
      h('span', { className: 'lm-filter-count', text: T('filterCount', { n: shown, total }) })
    ]);
  }
  function listView() {
    const sorted = meetings.filter(matchesFilters).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    const upcoming = sorted.filter(m => !isPast(m));
    const past = sorted.filter(isPast).reverse();
    const toolbar = h('div', { className: 'lm-toolbar' }, [
      h('button', { type: 'button', className: 'primary', text: T('add'), onclick: () => { editingId = null; view = 'form'; render(); } }),
      h('button', { type: 'button', className: 'secondary', text: T('aiOpen'), onclick: () => { pendingImport = null; aiPaste = ''; view = 'ai'; render(); } }),
      h('button', { type: 'button', className: 'secondary', text: T('exportAll'), onclick: () => download(upcoming.length ? upcoming : sorted, 'learning-meetings-' + todayJst() + '.ics') }),
      h('button', { type: 'button', className: 'secondary', text: T('exportJson'), onclick: exportJson }),
      h('button', { type: 'button', className: 'secondary', text: T('importJson'), onclick: importJsonFile }),
      h('button', { type: 'button', className: 'secondary lm-danger', id: 'btn-clear-meetings', text: T('clearAll'), onclick: clearAll }),
      h('span', { className: 'lm-count-info', id: 'meeting-count-info', text: T('countInfo', { n: meetings.length }) })
    ]);
    const localNote = h('p', { className: 'lm-note', text: T('localNote') });
    if (!meetings.length) return [toolbar, localNote, h('p', { className: 'lm-empty', text: T('empty') })];
    const bar = filterBar(sorted.length, meetings.length);
    if (!sorted.length) return [toolbar, localNote, bar, h('p', { className: 'lm-empty', text: T('noMatch') })];
    const section = (label, list) => list.length ? h('section', { className: 'lm-section' }, [h('h3', { text: label + '（' + list.length + '）' }), ...list.map(itemView)]) : null;
    return [toolbar, localNote, bar, h('p', { className: 'lm-note', text: T('reminderNote') }), section(T('upcoming'), upcoming), section(T('past'), past)];
  }
  function field(label, input) { return h('label', { className: 'lm-field' }, [h('span', { text: label }), input]); }
  function formView() {
    const m = editingId ? meetings.find(x => x.id === editingId) : null;
    const v = k => (m ? String(m[k] ?? '') : '');
    const input = (name, type, extra) => h('input', Object.assign({ name, type: type || 'text', value: name === 'reminderMinutes' ? (m ? m.reminderMinutes : 15) : v(name) }, extra || {}));
    const select = (name, values, prefix) => {
      const s = h('select', { name });
      values.forEach(val => s.append(h('option', { value: val, text: T(prefix + val), selected: (m ? m[name] : values[0]) === val })));
      return s;
    };
    const form = h('form', { className: 'lm-form', novalidate: true }, [
      h('h3', { text: m ? T('editTitle') : T('newTitle') }),
      field(T('fTitle') + ' *', input('title', 'text', { maxlength: 300, required: true })),
      h('div', { className: 'lm-grid' }, [
        field(T('fStartDate') + ' *', input('startDate', 'date', { required: true })),
        field(T('fStartTime'), input('startTime', 'time')),
        field(T('fEndDate'), input('endDate', 'date')),
        field(T('fEndTime'), input('endTime', 'time')),
        field(T('fRegion'), select('region', REGIONS, 'r_')),
        field(T('fFormat'), select('format', FORMATS, 'f_'))
      ]),
      h('small', { className: 'lm-hint', text: T('timeHint') }),
      field(T('fLocation'), input('location', 'text', { maxlength: 500 })),
      h('div', { className: 'lm-grid' }, [
        field(T('fCost'), input('cost', 'text', { maxlength: 200 })),
        field(T('fFee'), select('feeType', FEE_TYPES, 'fee_')),
        field(T('fReminder'), input('reminderMinutes', 'number', { min: 0, max: 10080, step: 1 }))
      ]),
      field(T('fUrl'), input('url', 'url', { maxlength: 2000 })),
      field(T('fDescription'), h('textarea', { name: 'description', rows: 3, maxlength: 5000, text: v('description') })),
      h('div', { className: 'dialog-actions' }, [
        h('button', { type: 'button', className: 'secondary', text: T('cancel'), onclick: () => { view = 'list'; render(); } }),
        h('button', { type: 'submit', className: 'primary', text: T('save') })
      ])
    ]);
    form.addEventListener('submit', event => { event.preventDefault(); submitForm(form, m); });
    return [form];
  }
  function aiView() {
    if (!aiMonth) aiMonth = todayJst().slice(0, 7);
    const monthInput = h('input', { type: 'month', id: 'meeting-filter-month', value: aiMonth, oninput: e => { aiMonth = e.target.value; } });
    const source = h('textarea', { className: 'lm-source', id: 'meeting-input-text', rows: 8, placeholder: T('sourcePlaceholder'), oninput: e => { aiSource = e.target.value; } });
    source.value = aiSource;
    const promptBox = h('textarea', { className: 'lm-prompt', rows: 8, readonly: true });
    const details = h('details', { className: 'lm-prompt-details', ontoggle: () => { promptBox.value = aiPrompt(aiMonth, aiSource); } }, [h('summary', { text: T('showPrompt') }), promptBox]);
    const paste = h('textarea', { className: 'lm-paste', rows: 8, placeholder: T('pastePlaceholder'), oninput: e => { aiPaste = e.target.value; } });
    paste.value = aiPaste;
    const children = [
      h('h3', { text: T('aiTitle') }),
      h('div', { className: 'lm-import-box' }, [
        h('p', { className: 'lm-note', text: T('aiStep1') }),
        field(T('fMonth'), monthInput),
        field(T('sourceLabel'), source)
      ]),
      h('div', { className: 'lm-import-box' }, [
        h('p', { className: 'lm-note', text: T('aiStep2') }),
        h('div', { className: 'lm-toolbar' }, [h('button', { type: 'button', className: 'secondary', text: T('copy'), onclick: async () => {
          if (!monthRange(aiMonth)) { setMessage(T('errMonth'), true); return; }
          if (!aiSource.trim()) { setMessage(T('errSource'), true); return; }
          const text = aiPrompt(aiMonth, aiSource);
          try { await navigator.clipboard.writeText(text); }
          catch (e) { details.open = true; promptBox.value = text; promptBox.select(); document.execCommand('copy'); }
          setMessage(T('copied'));
        } })]),
        details
      ]),
      h('div', { className: 'lm-import-box' }, [
        h('p', { className: 'lm-note', text: T('aiStep3') }),
        paste,
        importError ? h('p', { id: 'parse-error-area', className: 'lm-message lm-danger-text', role: 'alert', text: importError }) : null
      ])
    ];
    if (pendingImport) {
      const info = pendingImport.month
        ? T('previewInfoMonth', { ok: pendingImport.ok.length, outside: pendingImport.outside, skip: pendingImport.skip })
        : T('previewInfo', { ok: pendingImport.ok.length, skip: pendingImport.skip });
      children.push(h('p', { className: 'lm-note', text: info }));
      children.push(h('div', { className: 'lm-preview' }, pendingImport.ok.map(m => h('div', { text: whenText(m) + ' · ' + m.title }))));
    }
    children.push(h('div', { className: 'dialog-actions' }, [
      h('button', { type: 'button', className: 'secondary', text: T('back'), onclick: () => { pendingImport = null; view = 'list'; render(); } }),
      h('button', { type: 'button', className: 'secondary', text: T('preview'), onclick: () => {
        if (!monthRange(aiMonth)) { setMessage(T('errMonth'), true); return; }
        try { pendingImport = Object.assign({ text: paste.value }, parseImport(paste.value, aiMonth)); message = ''; importError = ''; render(); }
        catch (e) { pendingImport = null; importError = e.message; message = ''; render(); }
      } }),
      pendingImport && pendingImport.ok.length ? h('button', { type: 'button', className: 'primary', text: T('importConfirm', { n: pendingImport.ok.length }), onclick: importPending }) : null
    ]));
    return children;
  }
  function render() {
    if (!root) return;
    if (view !== renderedView) {
      if (renderedView === 'ai') importError = '';
      if (messageDanger) message = '';
      renderedView = view;
    }
    const t = $('learning-meetings-title'); if (t) t.textContent = T('title');
    const sub = $('learning-meetings-subtitle'); if (sub) sub.textContent = T('subtitle');
    const parts = [];
    if (message) parts.push(messageNode());
    if (loaded) {
      parts.push(...(view === 'form' ? formView() : view === 'ai' ? aiView() : listView()));
    } else if (messageDanger && view === 'ai') {
      // Recovery import is the only write path available while stored data is invalid.
      parts.push(...aiView());
    } else if (messageDanger) {
      parts.push(h('button', { type: 'button', className: 'secondary', text: T('importJson'), onclick: importJsonFile }));
    }
    root.replaceChildren(...parts.filter(Boolean));
  }

  // A language change rebuilds the page: put back what the user already typed in the form.
  function renderKeepingForm() {
    const form = view === 'form' ? root.querySelector('.lm-form') : null;
    const values = form ? [...form.elements].filter(e => e.name).map(e => [e.name, e.value]) : [];
    render();
    const next = root.querySelector('.lm-form');
    if (next) values.forEach(([name, value]) => { next.elements[name].value = value; });
  }

  // ---------- actions ----------
  async function submitForm(form, existing) {
    const data = Object.fromEntries(new FormData(form).entries());
    if (!String(data.title || '').trim()) { setMessage(T('errTitle'), true); return; }
    if (!data.startDate) { setMessage(T('errStart'), true); return; }
    if (data.endDate && data.endDate < data.startDate) { setMessage(T('errEnd'), true); return; }
    if (data.endTime && !data.startTime) { setMessage(T('errEndTime'), true); return; }
    if (data.endTime && (!data.endDate || data.endDate === data.startDate) && data.endTime < data.startTime) { setMessage(T('errTimeOrder'), true); return; }
    data.reminderMinutes = Number(data.reminderMinutes);
    const m = normalize(data, existing);
    if (!m) { setMessage(T('errStart'), true); return; }
    const next = existing ? meetings.map(x => (x.id === existing.id ? m : x)) : meetings.concat(m);
    if (await persist(next, T('saved'))) { view = 'list'; editingId = null; render(); }
  }
  async function removeMeeting(m) {
    if (!confirm(T('confirmDelete', { t: m.title }))) return;
    await persist(meetings.filter(x => x.id !== m.id), T('deleted'));
  }
  async function clearAll() {
    if (!meetings.length) { setMessage(T('clearNone')); return; }
    if (!confirm(T('clearConfirm', { n: meetings.length }))) return;
    if (await persist([], T('cleared'))) { pendingImport = null; render(); }
  }
  async function importPending() {
    if (!pendingImport || !pendingImport.ok.length) { setMessage(T('errNothing'), true); return; }
    const n = pendingImport.ok.length;
    if (!loaded && !saveUnreadableData()) return;
    if (await persist(meetings.concat(pendingImport.ok), T('imported', { n }), { recovery: !loaded })) { pendingImport = null; aiSource = ''; aiPaste = ''; view = 'list'; render(); }
  }
  // Recovery replaces the unreadable data, so the original text is downloaded first.
  function saveUnreadableData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) saveFile(raw, 'learning-meetings-before-recovery-' + todayJst() + '.txt', 'text/plain;charset=utf-8');
      return true;
    } catch (e) { setMessage(T('errLoad', { m: e.message }), true); return false; }
  }

  let previousModuleButtonId = null, previousDocumentTitle = '';
  function closeWorkspace() {
    if (workspace.hidden && !document.body.classList.contains('learning-meetings-mode')) return;
    workspace.hidden = true;
    document.body.classList.remove('learning-meetings-mode', 'diary-mode');
    $('module-diary')?.setAttribute('aria-pressed', 'false');
    document.querySelectorAll('.module-switch-row button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.id === previousModuleButtonId));
    });
    $('open-learning-meetings')?.setAttribute('aria-pressed', 'false');
    if (previousDocumentTitle) document.title = previousDocumentTitle;
    previousDocumentTitle = '';
    previousModuleButtonId = null;
  }

  function openWorkspace() {
    if (!workspace.hidden && document.body.classList.contains('learning-meetings-mode')) return;
    previousDocumentTitle = document.title;
    previousModuleButtonId = document.querySelector('.module-switch-row button[aria-pressed="true"]:not(#open-learning-meetings)')?.id || 'module-plan';
    document.body.classList.remove('diary-mode');
    $('module-diary')?.setAttribute('aria-pressed', 'false');
    document.querySelectorAll('.module-switch-row button').forEach(button => button.setAttribute('aria-pressed', 'false'));
    $('open-learning-meetings')?.setAttribute('aria-pressed', 'true');
    workspace.hidden = false;
    document.body.classList.add('learning-meetings-mode');
    document.title = T('title');
    view = 'list'; editingId = null; pendingImport = null; aiPaste = ''; importError = ''; message = ''; messageDanger = false;
    load();
    render();
  }

  function init(ctx) {
    if (ctx) {
      i18n = ctx.i18n || null;
      if (ctx.root) workspace = ctx.root;
      if (typeof ctx.reportError === 'function') reportError = ctx.reportError;
    }
    $('open-learning-meetings')?.addEventListener('click', openWorkspace);
    document.querySelectorAll('[id^="workspace-"]').forEach(button => button.addEventListener('click', closeWorkspace));
    window.addEventListener('planner-auth-change', () => { message = ''; closeWorkspace(); });
    window.addEventListener('planner-language-change', () => { if (!workspace.hidden) { document.title = T('title'); renderKeepingForm(); } });
  }

  // Public API stays defined at script load: planner-core calls closeWorkspace() when switching modules.
  window.PlannerLearningMeetings = Object.freeze({ toIcs, normalize, parseImport, aiPrompt, closeWorkspace });

  if (window.PlannerModules) window.PlannerModules.register({ id: 'learning-meetings', name: '学习会议', owner: '项目所有者', mount: '#learning-meetings-workspace', init });
  else init();
})();
