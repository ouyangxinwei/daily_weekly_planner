// UI texts. The window is marked data-no-translate, so every text shown in it has to come from here.
const LANGUAGES = ['zh', 'en', 'ja'];
const TEXTS = {
  title: ['仓库管理', 'Repository Management', 'リポジトリ管理'],
  subtitle: [
    '独立维护 GitHub 仓库信息；登录后保存到个人云端资料库。',
    'Manage GitHub repositories in your private cloud library after signing in.',
    'ログイン後、個人用クラウドライブラリで GitHub リポジトリを管理します。'
  ],
  close: ['关闭', 'Close', '閉じる'],
  add: ['＋ 新增仓库', '＋ Add repository', '＋ リポジトリ追加'],
  export: ['导出 JSON', 'Export JSON', 'JSON エクスポート'],
  import: ['导入 JSON', 'Import JSON', 'JSON インポート'],
  githubPrompt: ['GitHub 提取提示词', 'GitHub export prompt', 'GitHub 全件抽出プロンプト'],
  clearAll: ['清空清单', 'Clear list', '一覧を全消去'],

  // Statistics, search and filters
  total: ['仓库总数', 'Repositories', 'リポジトリ数'],
  active: ['进行中', 'Active', '進行中'],
  paused: ['已暂停', 'Paused', '一時停止'],
  done: ['已完成', 'Completed', '完了'],
  unfinished: ['未完成标记', 'Unfinished tags', '未完了タグ'],
  search: ['搜索仓库名称、地址、技术栈、标签或备注', 'Search name, URL, stack, tags or notes', '名前、URL、技術スタック、タグ、メモを検索'],
  categoryFilter: ['分类筛选', 'Filter by category', '分類で絞り込み'],
  statusFilter: ['状态筛选', 'Filter by status', '状態で絞り込み'],
  tagFilter: ['标记筛选', 'Filter by tag', 'タグで絞り込み'],
  allCategories: ['全部分类', 'All categories', 'すべての分類'],
  allStatuses: ['全部状态', 'All statuses', 'すべての状態'],
  allTags: ['全部标记', 'All tags', 'すべてのタグ'],

  // List
  noData: ['暂无仓库数据。', 'No repository data yet.', 'リポジトリデータはありません。'],
  noMatch: ['没有符合条件的仓库。', 'No repositories match the filters.', '条件に一致するリポジトリはありません。'],
  edit: ['编辑', 'Edit', '編集'],
  delete: ['删除', 'Delete', '削除'],
  branch: ['默认分支', 'Default branch', 'デフォルトブランチ'],
  tech: ['技术栈', 'Tech stack', '技術スタック'],
  notes: ['备注', 'Notes', 'メモ'],
  priority: ['优先级', 'Priority', '優先度'],

  // Form
  newTitle: ['新增仓库', 'Add repository', 'リポジトリ追加'],
  editTitle: ['编辑仓库', 'Edit repository', 'リポジトリ編集'],
  name: ['仓库名称', 'Repository name', 'リポジトリ名'],
  url: ['GitHub 地址', 'GitHub URL', 'GitHub URL'],
  category: ['分类', 'Category', '分類'],
  status: ['状态', 'Status', '状態'],
  techList: ['技术栈（逗号分隔）', 'Tech stack (comma separated)', '技術スタック（カンマ区切り）'],
  tagList: ['特殊标记（逗号分隔）', 'Special tags (comma separated)', '特別タグ（カンマ区切り）'],
  tagExample: ['待部署, 待测试, 未完成', 'To deploy, To test, Unfinished', 'デプロイ待ち, テスト待ち, 未完了'],
  notesHint: [
    '卡住或尚未解决的问题可添加「未完成」标记，并在备注中记录原因和后续处理。',
    'For blocked items, add the “Unfinished” tag and record the reason and next step in notes.',
    '停止中の項目には「未完了」タグを付け、理由と次の対応をメモに記録してください。'
  ],
  save: ['保存', 'Save', '保存'],
  cancel: ['取消', 'Cancel', 'キャンセル'],

  // Import preview
  importTitle: ['导入预览', 'Import preview', 'インポート確認'],
  importRule: [
    '导入采用合并方式：相同仓库按 GitHub 地址或 ID 匹配，不会清空未出现在文件中的现有记录。',
    'Import merges by repository ID or GitHub URL. Existing records absent from the file are kept.',
    'ID または GitHub URL で照合してマージします。ファイルにない既存レコードは保持されます。'
  ],
  added: ['新增', 'Added', '追加'],
  updated: ['更新', 'Updated', '更新'],
  skipped: ['跳过', 'Skipped', 'スキップ'],
  confirmImport: ['确认导入并合并', 'Confirm merge', 'マージを確定'],
  discard: ['取消导入', 'Cancel import', 'インポート取消'],

  // Questions
  confirmDelete: [
    '确定删除这个仓库条目吗？这只会删除慢慢计划中的管理记录，不会删除 GitHub 仓库。',
    'Delete this repository entry? This removes only the planner record, not the GitHub repository.',
    'この管理記録を削除しますか？GitHub 上のリポジトリは削除されません。'
  ],
  confirmClear: [
    '确定清空当前云端仓库清单中的 {count} 条记录吗？此操作无法在应用内撤销。不会删除 GitHub 仓库或原始 JSON 备份。建议先导出 JSON 备份。',
    'Clear all {count} repository records from the cloud list? This cannot be undone in the app. GitHub repositories and your original JSON backups will not be deleted. Export a JSON backup first if needed.',
    'クラウドのリポジトリ管理一覧 {count} 件をすべて消去しますか？アプリ内では元に戻せません。GitHub 上のリポジトリや元の JSON バックアップは削除されません。必要に応じて先に JSON をエクスポートしてください。'
  ],

  // Messages
  reading: ['正在读取云端清单…', 'Reading the cloud list…', 'クラウドの一覧を読み込んでいます…'],
  saving: ['正在保存…', 'Saving…', '保存しています…'],
  stillSaving: [
    '上一次的保存还没有完成，完成后才能继续修改。',
    'The previous change is still being saved. You can make changes when it is finished.',
    '前回の保存がまだ完了していません。完了するまで変更できません。'
  ],
  saved: ['已保存。', 'Saved.', '保存しました。'],
  deleted: ['已删除管理记录。', 'Repository entry deleted.', '管理記録を削除しました。'],
  cleared: ['已清空 {count} 条仓库管理记录。', 'Cleared {count} repository management records.', 'リポジトリ管理記録 {count} 件を消去しました。'],
  imported: ['导入完成。', 'Import completed.', 'インポートが完了しました。'],

  // Errors in what the user entered or chose
  errName: ['请填写仓库名称。', 'Repository name is required.', 'リポジトリ名を入力してください。'],
  errUrl: ['请输入有效的 GitHub 仓库地址。', 'Enter a valid GitHub repository URL.', '有効な GitHub URL を入力してください。'],
  errSameUrl: ['该 GitHub 地址已存在：{name}', 'This GitHub URL already exists: {name}', 'この GitHub URL は既に登録されています：{name}'],
  errLength: [
    '内容过长：名称和默认分支最多 120 字，分类 80 字，备注 5000 字，编号 200 字。',
    'Too long: at most 120 characters for the name and the branch, 80 for the category, 5000 for the notes and 200 for the ID.',
    '長すぎます：名前とブランチは 120 文字、分類は 80 文字、メモは 5000 文字、ID は 200 文字までです。'
  ],
  errWords: ['技术栈和标签各最多 30 个，每个最多 80 字。', 'At most 30 stack entries and 30 tags, with up to 80 characters each.', '技術スタックとタグはそれぞれ 30 個、各 80 文字までです。'],
  errTime: ['创建时间或更新时间不正确。', 'The creation or update time is invalid.', '作成日時または更新日時が正しくありません。'],
  errTooMany: ['清单最多 1000 条，没有保存。', 'The list can hold at most 1000 repositories. Nothing was saved.', '一覧に登録できるのは 1000 件までです。保存していません。'],
  errFile: ['JSON 格式或数据结构不正确，当前数据未改变。', 'Invalid JSON or schema. Existing data was not changed.', 'JSON またはデータ形式が正しくありません。既存データは変更されていません。'],
  errRecord: ['文件中第 {n} 条无效，当前数据未改变。{reason}', 'Entry {n} of the file is invalid. Existing data was not changed. {reason}', 'ファイルの {n} 件目が無効です。既存データは変更されていません。{reason}'],
  errRepeated: ['编号或网址与前面的重复。', 'Its ID or URL is the same as in an earlier entry.', 'ID または URL が前の項目と重複しています。'],
  errConflict: [
    '无法合并：导入后「{first}」和「{second}」的网址会相同。请先修改文件或清单。',
    'Cannot merge: “{first}” and “{second}” would have the same URL. Change the file or the list first.',
    'マージできません：「{first}」と「{second}」の URL が同じになります。先にファイルか一覧を修正してください。'
  ],
  errPreviewChanged: [
    '云端清单已有变化，预览已更新，尚未导入。请查看后再次确认。',
    'The cloud list has changed. The preview is updated and nothing was imported yet. Check it and confirm again.',
    'クラウドの一覧が変更されたためプレビューを更新しました。まだインポートしていません。確認して、もう一度確定してください。'
  ],

  // Errors of the cloud
  errSignedOut: ['请先在计划工作区登录现有账号。', 'Sign in with your account in the planner first.', '先に計画ワークスペースでログインしてください。'],
  errProject: ['仓库管理只能连接慢慢计划的 Supabase 项目。', 'Repository management only works with the Supabase project of this planner.', 'リポジトリ管理は、このプランナーの Supabase プロジェクトにのみ接続できます。'],
  errOffline: ['云端连接失败，请检查网络后重试。', 'Could not reach the cloud. Check the network and try again.', 'クラウドに接続できません。ネットワークを確認して再試行してください。'],
  errAnswer: ['云端返回了无法识别的数据。', 'The cloud returned data that cannot be read.', 'クラウドから読み取れないデータが返されました。'],
  errAccount: ['账号验证失败，请重新登录。', 'The account was not accepted. Sign in again.', 'アカウントを確認できません。もう一度ログインしてください。'],
  errRejected: ['云端拒绝了无效的仓库数据，请检查 JSON 内容。', 'The cloud rejected invalid repository data. Check the JSON content.', '無効なリポジトリデータのためクラウドに拒否されました。JSON の内容を確認してください。'],
  errTooLarge: ['清单超过 1 MB，云端没有保存。请缩短备注或减少仓库。', 'The list is larger than 1 MB and was not saved. Shorten the notes or remove repositories.', '一覧が 1 MB を超えているため保存されていません。メモを短くするか、リポジトリを減らしてください。'],
  errRateLimited: ['请求过于频繁，请等待约 1 分钟后重试。', 'Too many requests. Wait about one minute and try again.', 'リクエストが多すぎます。約 1 分待ってから再試行してください。'],
  errCloud: ['云端仓库资料读取或保存失败（{code}）。', 'Reading or saving the cloud list failed ({code}).', 'クラウドの読み込みまたは保存に失敗しました（{code}）。'],
  errUnexpected: ['操作失败，请关闭后重新打开。', 'This did not work. Close the window and open it again.', '操作に失敗しました。閉じてから、もう一度開いてください。']
};

// Values that are saved in Chinese and shown in the language of the page.
const NAMES = {
  status: {
    待整理: ['待整理', 'To review', '確認待ち'], 进行中: ['进行中', 'In progress', '進行中'], 已暂停: ['已暂停', 'Paused', '一時停止'],
    已完成: ['已完成', 'Completed', '完了'], 未完成: ['未完成', 'Unfinished', '未完了']
  },
  priority: { 高: ['高', 'High', '高'], 中: ['中', 'Medium', '中'], 低: ['低', 'Low', '低'] },
  category: {
    计划管理: ['计划管理', 'Planning', '計画管理'], 技术扩展: ['技术扩展', 'Technology', '技術拡張'], 金融研究: ['金融研究', 'Finance', '金融リサーチ'],
    数据采集: ['数据采集', 'Data collection', 'データ収集'], 开发规范: ['开发规范', 'Standards', '開発規約'], 生活工具: ['生活工具', 'Everyday tools', '生活ツール'],
    知识管理: ['知识管理', 'Knowledge', 'ナレッジ管理'], 外语学习: ['外语学习', 'Languages', '語学学習'], 游戏: ['游戏', 'Games', 'ゲーム'],
    待分类: ['待分类', 'Uncategorized', '未分類']
  },
  tag: { 未完成: ['未完成', 'Unfinished', '未完了'] }
};
export const valuesOf = kind => Object.keys(NAMES[kind]);

let i18n = null;
let language = 0; // position in LANGUAGES
export function setI18n(api) { i18n = api; followLanguage(); }
// Called when the page changes its language. Until then the texts stay in the language that is shown.
export function followLanguage() { language = Math.max(0, LANGUAGES.indexOf(i18n?.getLanguage())); }

// vars: values for the {places} of the text. An error among them is shown as its text.
export function T(key, vars = {}) {
  return TEXTS[key][language].replace(/\{(\w+)\}/g, (place, name) => (vars[name]?.key ? show(vars[name]) : vars[name] ?? place));
}
// A message or error is kept as { key, vars } and only becomes text when it is shown,
// so that it follows a change of the language.
export const show = message => T(message.key, message.vars);
export const textError = (key, vars) => Object.assign(new Error(key), { key, vars });

// Names that the user made up are shown and saved as they are.
export const nameOf = (kind, value) => (Object.hasOwn(NAMES[kind], value) ? NAMES[kind][value][language] : value);
// The value to save for a typed name, for example '游戏' for 'Games' on the English page.
export const valueFromName = (kind, name) => valuesOf(kind).find(value => NAMES[kind][value][language] === name) || name;
