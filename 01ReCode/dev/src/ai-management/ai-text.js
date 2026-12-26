// UI text. Most texts come from the shared dictionary of the platform; the ones below are missing there.
// The page is marked data-no-translate, so every text has to go through tr().
import { BUILT_IN_CATEGORIES, DEFAULT_CATEGORY } from './ai-data.js';

// Chinese: [English, Japanese]
const OWN_TEXTS = {
  'AI 工具资料保存在当前设备，可通过 JSON 文件备份和恢复；暂不提供云端同步。': [
    'AI tool records are stored on this device. Use JSON files to back up and restore them; there is no cloud sync.',
    'AIツール情報はこの端末に保存されます。JSONファイルでバックアップと復元ができます。クラウド同期はありません。'
  ],
  '数据独立保存在当前浏览器，不进入计划 JSON 备份或其他模块同步；请勿在备注中填写密码、Token 或 API Key。': [
    'These records stay in this browser and are not part of the planner backup or of any sync. Do not write passwords, tokens or API keys in the notes.',
    'データはこのブラウザだけに保存され、計画のJSONバックアップや他モジュールの同期には含まれません。メモにパスワード、トークン、APIキーを書かないでください。'
  ],
  '此工具已不存在，可能已在其他页面删除。': [
    'This tool no longer exists. It may have been deleted in another page.', 'このツールはもうありません。別のページで削除された可能性があります。'
  ],
  '本地数据无法读取，更改没有保存。请先从 JSON 恢复。': [
    'Local data cannot be read, so the change was not saved. Restore it from a JSON file first.',
    'ローカルデータを読み込めないため、変更は保存されていません。先にJSONから復元してください。'
  ],
  '关闭': ['Close', '閉じる'],
  '{n} 星': ['{n} stars', '星 {n}'],
  '{label}：{value}': ['{label}: {value}', '{label}：{value}'],
  '新增工具：{added}，更新工具：{updated}': ['New tools: {added}, updated tools: {updated}', '新規ツール：{added}、更新ツール：{updated}'],
  '通用助手': ['General assistants', '汎用アシスタント'],
  '搜索与研究': ['Search and research', '検索・リサーチ'],
  '代码开发': ['Software development', 'コード開発'],
  '办公与效率': ['Office and productivity', 'オフィス・効率化'],
  '内容创作': ['Content creation', 'コンテンツ制作']
};

let i18n = null;
export function setI18n(api) { i18n = api; }

// text: the Chinese text. vars: values for its {places}.
export function tr(text, vars = {}) {
  const own = OWN_TEXTS[text]?.[['en', 'ja'].indexOf(i18n?.getLanguage())];
  const translated = own || i18n?.t(text) || text;
  return translated.replace(/\{(\w+)\}/g, (place, name) => vars[name] ?? place);
}
export const labelled = (label, value) => tr('{label}：{value}', { label: tr(label), value });

export function localTime(value) {
  return value ? new Date(value).toLocaleString(i18n?.locale()) : tr('没有记录');
}

// Only the built-in categories have a translation; those of the user are shown as they are.
export const categoryName = category => (BUILT_IN_CATEGORIES.includes(category) ? tr(category) : category);

// The category to save for a name typed in the form, for example '其他' for 'Other'.
export function categoryFromName(name, knownCategories) {
  if (!name) return DEFAULT_CATEGORY;
  if (knownCategories.includes(name)) return name;
  return BUILT_IN_CATEGORIES.find(category => tr(category) === name) || name;
}
