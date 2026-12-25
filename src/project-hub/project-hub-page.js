import { createProjectHubService } from './project-hub-service.js';
import { validateRegistry } from './project-hub-validation.js';
import { STORAGE_KEY } from './project-hub-storage.js';

const $ = id => document.getElementById(id);
const THEME_KEY = 'personal-planner:theme:v1';
const dictionaries = {
  zh: {
    noMatchTitle:'没有符合条件的项目',noMatchText:'请修改搜索内容或筛选条件。',nameInvalid:'项目名称不能为空，最多 120 个字符。',descriptionInvalid:'项目简介最多 2000 个字符。',notesInvalid:'备注最多 10000 个字符。',pathInvalid:'目录必须是仓库内的相对路径，例如 apps/demo。',saveFailed:'保存失败，原有数据没有改变。请检查浏览器的存储空间。',
    changedElsewhere:'该项目已在其他页面中修改。现在保存会覆盖那边的修改。',dataUnavailable:'其他页面的数据变化使本地数据不可用，暂时无法保存。请先复制已填写的内容，关闭窗口后页面会重新载入。',
    subtitle:'统一管理 APP / Game 项目',toggleTheme:'切换主题',newProject:'＋ 新建项目',total:'全部项目',active:'开发中',planned:'规划中',archived:'已归档',
    search:'搜索编号、名称、简介、技术栈或标签',allTypes:'全部类型',allStatuses:'全部状态',allRepos:'全部仓库',noRepo:'未关联仓库',standalone:'独立仓库',monorepo:'共享仓库目录',
    projectList:'项目列表',importJson:'导入 JSON',exportJson:'导出 JSON',storageNote:'数据仅保存在当前浏览器，请定期导出 JSON 备份。',back:'返回慢慢计划',
    type:'项目类型',id:'项目编号',name:'项目名称',description:'项目简介',status:'项目状态',priority:'优先级',repoMode:'仓库关联方式',branch:'默认分支',visibility:'可见性',
    unknown:'未知',projectPath:'共享仓库内项目目录',repoHint:'只保存仓库关联，不会自动创建或修改 GitHub 仓库。',tech:'技术栈（逗号分隔）',tags:'标签（逗号分隔）',notes:'备注',
    statusPlanned:'规划中',statusInitialized:'已初始化',statusActive:'开发中',statusPaused:'已暂停',statusCompleted:'已完成',statusArchived:'已归档',
    low:'低',normal:'普通',high:'高',cancel:'取消',save:'保存项目',edit:'编辑',archiveAction:'归档',restore:'恢复',github:'打开 GitHub ↗',details:'详细信息',
    emptyTitle:'还没有项目',emptyText:'先登记一个项目，仓库可以稍后再关联。',updated:'更新时间',created:'创建时间',repo:'仓库',path:'目录',priorityLabel:'优先级',
    saved:'项目已保存。',archivedMessage:'项目已归档。',restoredMessage:'项目已恢复为规划中。',confirmArchive:'确定归档这个项目吗？编号不会回收。',confirmRestore:'将项目恢复为规划中，继续吗？',
    exportDone:'JSON 注册表已导出。',importInvalid:'JSON 无效或不符合当前结构，未修改本地数据：',importConfirm:'将先下载当前注册表备份，再整体替换现有项目数据。继续吗？',
    importDone:'JSON 导入成功。',storageError:'本地项目数据不可用。请导入有效 JSON 备份恢复；原始数据不会被自动覆盖。',noData:'当前注册表不可用。',invalidRepo:'请输入 https://github.com/owner/repository 格式的地址。',
    pathRequired:'共享仓库模式必须填写项目目录。',importReadError:'无法读取 JSON 文件。',formNameRequired:'项目名称不能为空。',countUnit:'个项目',
    repositoryConflict:'该共享仓库目录已被其他项目使用。',statusError:'项目状态更新失败。',noProject:'项目不存在。',language:'语言'
  },
  en: {
    noMatchTitle:'No matching projects',noMatchText:'Change the search text or filters.',nameInvalid:'A project name is required (up to 120 characters).',descriptionInvalid:'The description is limited to 2000 characters.',notesInvalid:'Notes are limited to 10000 characters.',pathInvalid:'The directory must be a relative path inside the repository, such as apps/demo.',saveFailed:'Saving failed and the existing data was not changed. Check the browser storage space.',
    changedElsewhere:'This project was changed in another tab. Saving now overwrites that change.',dataUnavailable:'Project data was changed in another tab and is not available, so saving is blocked. Copy your input first; the page reloads when you close this window.',
    subtitle:'Register and manage APP / Game projects',toggleTheme:'Toggle theme',newProject:'+ New project',total:'All projects',active:'Active',planned:'Planned',archived:'Archived',
    search:'Search ID, name, description, stack or tags',allTypes:'All types',allStatuses:'All statuses',allRepos:'All repositories',noRepo:'No repository',standalone:'Standalone repo',monorepo:'Monorepo directory',
    projectList:'Projects',importJson:'Import JSON',exportJson:'Export JSON',storageNote:'Data stays in this browser. Export JSON backups regularly.',back:'Back to Planner',
    type:'Project type',id:'Project ID',name:'Project name',description:'Description',status:'Status',priority:'Priority',repoMode:'Repository mode',branch:'Default branch',visibility:'Visibility',
    unknown:'Unknown',projectPath:'Project directory in shared repository',repoHint:'Repository links are stored only; no GitHub repository is created or modified.',tech:'Tech stack (comma separated)',tags:'Tags (comma separated)',notes:'Notes',
    statusPlanned:'Planned',statusInitialized:'Initialized',statusActive:'Active',statusPaused:'Paused',statusCompleted:'Completed',statusArchived:'Archived',
    low:'Low',normal:'Normal',high:'High',cancel:'Cancel',save:'Save project',edit:'Edit',archiveAction:'Archive',restore:'Restore',github:'Open GitHub ↗',details:'Details',
    emptyTitle:'No projects yet',emptyText:'Register a project first. You can link a repository later.',updated:'Updated',created:'Created',repo:'Repository',path:'Path',priorityLabel:'Priority',
    saved:'Project saved.',archivedMessage:'Project archived.',restoredMessage:'Project restored as planned.',confirmArchive:'Archive this project? Its ID will never be reused.',confirmRestore:'Restore this project as planned?',
    exportDone:'Registry JSON exported.',importInvalid:'Invalid JSON or incompatible registry; local data was not changed: ',importConfirm:'The current registry will be downloaded as a backup before replacing all project data. Continue?',
    importDone:'JSON imported successfully.',storageError:'Project data is unavailable. Import a valid JSON backup to recover it; stored data will not be overwritten automatically.',noData:'Registry is unavailable.',invalidRepo:'Enter a URL in https://github.com/owner/repository format.',
    pathRequired:'A project directory is required for monorepo mode.',importReadError:'Could not read the JSON file.',formNameRequired:'Project name is required.',countUnit:'projects',
    repositoryConflict:'This directory is already assigned in the shared repository.',statusError:'Could not update project status.',noProject:'Project not found.',language:'Language'
  },
  ja: {
    noMatchTitle:'条件に合うプロジェクトはありません',noMatchText:'検索語または絞り込み条件を変更してください。',nameInvalid:'プロジェクト名は必須です（120文字まで）。',descriptionInvalid:'説明は2000文字までです。',notesInvalid:'メモは10000文字までです。',pathInvalid:'ディレクトリは apps/demo のような、リポジトリ内の相対パスで入力してください。',saveFailed:'保存できませんでした。元のデータは変更されていません。ブラウザーの保存容量を確認してください。',
    changedElsewhere:'このプロジェクトは別のページで変更されました。今保存すると、その変更は上書きされます。',dataUnavailable:'別のページでの変更によりデータを利用できないため、保存できません。入力内容をコピーしてから閉じてください。閉じるとページを再読み込みします。',
    subtitle:'APP / Game プロジェクトを登録・管理',toggleTheme:'テーマ切替',newProject:'＋ 新規プロジェクト',total:'全プロジェクト',active:'開発中',planned:'計画中',archived:'アーカイブ',
    search:'ID、名前、説明、技術、タグを検索',allTypes:'すべての種類',allStatuses:'すべての状態',allRepos:'すべてのリポジトリ',noRepo:'未関連付け',standalone:'独立リポジトリ',monorepo:'共有リポジトリのディレクトリ',
    projectList:'プロジェクト一覧',importJson:'JSONをインポート',exportJson:'JSONをエクスポート',storageNote:'データはこのブラウザーに保存されます。定期的にJSONをバックアップしてください。',back:'慢慢計画に戻る',
    type:'種類',id:'プロジェクトID',name:'プロジェクト名',description:'説明',status:'状態',priority:'優先度',repoMode:'リポジトリ方式',branch:'デフォルトブランチ',visibility:'公開設定',
    unknown:'不明',projectPath:'共有リポジトリ内のディレクトリ',repoHint:'リンクのみ保存します。GitHubリポジトリは作成・変更しません。',tech:'技術スタック（カンマ区切り）',tags:'タグ（カンマ区切り）',notes:'メモ',
    statusPlanned:'計画中',statusInitialized:'初期化済み',statusActive:'開発中',statusPaused:'一時停止',statusCompleted:'完了',statusArchived:'アーカイブ',
    low:'低',normal:'普通',high:'高',cancel:'キャンセル',save:'保存',edit:'編集',archiveAction:'アーカイブ',restore:'復元',github:'GitHubを開く ↗',details:'詳細',
    emptyTitle:'プロジェクトはありません',emptyText:'まずプロジェクトを登録してください。リポジトリは後から関連付けできます。',updated:'更新日',created:'作成日',repo:'リポジトリ',path:'ディレクトリ',priorityLabel:'優先度',
    saved:'保存しました。',archivedMessage:'アーカイブしました。',restoredMessage:'計画中として復元しました。',confirmArchive:'アーカイブしますか？IDは再利用されません。',confirmRestore:'計画中として復元しますか？',
    exportDone:'JSONをエクスポートしました。',importInvalid:'JSONが無効、または互換性がありません。ローカルデータは変更されていません：',importConfirm:'既存データをバックアップしてから全プロジェクトを置き換えます。続行しますか？',
    importDone:'JSONをインポートしました。',storageError:'プロジェクトデータを利用できません。有効なJSONバックアップをインポートしてください。',noData:'登録データを利用できません。',invalidRepo:'https://github.com/owner/repository 形式のURLを入力してください。',
    pathRequired:'共有リポジトリ方式ではディレクトリが必要です。',importReadError:'JSONファイルを読み込めません。',formNameRequired:'プロジェクト名を入力してください。',countUnit:'件',
    repositoryConflict:'このディレクトリは既に使用されています。',statusError:'状態を更新できませんでした。',noProject:'プロジェクトが見つかりません。',language:'言語'
  }
};
let language = 'zh';
let service = null;
let editingId = null;
let editingUpdatedAt = null;
let reloadAfterClose = false;
const t = key => (dictionaries[language] || dictionaries.zh)[key] || key;
const statusKey = value => ({planned:'statusPlanned',initialized:'statusInitialized',active:'statusActive',paused:'statusPaused',completed:'statusCompleted',archived:'statusArchived'}[value] || value);
const priorityKey = value => ({low:'low',normal:'normal',high:'high'}[value] || value);
const dateText = value => {
  const locale = language === 'ja' ? 'ja-JP' : language === 'en' ? 'en-US' : 'zh-CN';
  try { return new Intl.DateTimeFormat(locale, {year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value)); }
  catch { return value; }
};
// Validation messages for the fields a user can fill in; anything else only occurs in damaged files.
const FIELD_ERRORS = { name: 'nameInvalid', description: 'descriptionInvalid', notes: 'notesInvalid', 'repository.url': 'invalidRepo', 'repository.projectPath': 'pathInvalid' };
function fieldError(item) {
  if (item.message.startsWith('This directory is already assigned')) return t('repositoryConflict');
  const key = FIELD_ERRORS[item.path.replace(/^projects\[\d+\]\./, '')];
  return key ? t(key) : item.path + ': ' + item.message;
}
const fileError = item => { const text = fieldError(item); return text.startsWith(item.path) ? text : item.path + ': ' + text; };
function failureText(failure, fallback = 'statusError') {
  if (failure.details?.length) return [...new Set(failure.details.map(fieldError))].join('\n');
  return t(failure.code || fallback);
}
function showMessage(message, error = false) {
  const node = $('ph-message');
  node.textContent = message;
  node.classList.toggle('ph-error', error);
  node.hidden = !message;
}
function setTheme(value) {
  const next = value === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'dark' ? '#11161e' : '#f7f8fc';
  try { localStorage.setItem(THEME_KEY, next); } catch {}
}
function initPreferences() {
  try {
    const theme = localStorage.getItem(THEME_KEY);
    setTheme(theme === 'light' ? 'light' : 'dark');
    const appLanguage = window.PlannerI18n?.getLanguage?.();
    if (['zh','en','ja'].includes(appLanguage)) language = appLanguage;
  } catch { setTheme('dark'); }
  $('ph-language').value = language;
  window.addEventListener('planner-language-change', event => {
    const next = event.detail?.language;
    if (!['zh','en','ja'].includes(next)) return;
    language = next;
    $('ph-language').value = language;
    applyLanguage();
    render();
  });
  $('ph-language').addEventListener('change', event => {
    language = ['zh','en','ja'].includes(event.target.value) ? event.target.value : 'zh';
    window.PlannerI18n?.setLanguage?.(language);
    applyLanguage();
    render();
  });
  $('ph-theme').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
}
function applyLanguage() {
  document.documentElement.lang = language === 'ja' ? 'ja' : language === 'en' ? 'en' : 'zh-CN';
  document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(node => { node.placeholder = t(node.dataset.i18nPlaceholder); });
  $('ph-language').setAttribute('aria-label', t('language'));
}
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}
function makeButton(label, action, className = 'ph-button ph-quiet ph-small') {
  const button = make('button', className, label);
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}
function currentFilters() {
  return {
    query: $('ph-search').value.trim().toLocaleLowerCase(),
    type: $('ph-filter-type').value,
    status: $('ph-filter-status').value,
    repo: $('ph-filter-repo').value
  };
}
function filteredProjects() {
  const filters = currentFilters();
  return service.getRegistry().projects.filter(project => {
    if (filters.type !== 'all' && project.type !== filters.type) return false;
    if (filters.status !== 'all' && project.status !== filters.status) return false;
    const mode = project.repository?.mode || 'none';
    if (filters.repo !== 'all' && mode !== filters.repo) return false;
    const text = [project.id, project.name, project.description, project.notes, ...project.tags, ...project.techStack].join(' ').toLocaleLowerCase();
    return !filters.query || text.includes(filters.query);
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
function renderCard(project) {
  const card = make('article', 'ph-project-card');
  const head = make('div', 'ph-project-head');
  const title = make('div', 'ph-project-title');
  title.append(make('span', 'ph-type-tag ' + (project.type === 'app' ? 'is-app' : 'is-game'), project.type === 'app' ? 'APP' : 'GAME'));
  title.append(make('code', 'ph-project-id', project.id));
  title.append(make('h3', '', project.name));
  head.append(title, make('span', 'ph-status-tag status-' + project.status, t(statusKey(project.status))));
  const description = make('p', 'ph-project-description', project.description || '—');
  const meta = make('div', 'ph-project-meta');
  meta.append(make('span', '', t('priorityLabel') + ': ' + t(priorityKey(project.priority))));
  meta.append(make('span', '', project.repository ? t(project.repository.mode) : t('noRepo')));
  if (project.repository?.mode === 'monorepo') meta.append(make('code', '', project.repository.projectPath));
  if (project.techStack.length) meta.append(make('span', '', project.techStack.join(' · ')));
  if (project.tags.length) meta.append(make('span', 'ph-tags', project.tags.map(tag => '#' + tag).join(' ')));
  const details = make('details', 'ph-project-details');
  details.append(make('summary', '', t('details')));
  details.append(make('p', '', t('created') + ': ' + dateText(project.createdAt)));
  if (project.notes) details.append(make('p', '', project.notes));
  if (project.repository) {
    const line = make('p', '');
    line.append(document.createTextNode(t('repo') + ': '));
    const link = make('a', '', project.repository.url);
    link.href = project.repository.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    line.append(link); details.append(line);
    if (project.repository.projectPath) details.append(make('p', '', t('path') + ': ' + project.repository.projectPath));
  }
  const footer = make('div', 'ph-project-footer');
  footer.append(make('small', '', t('updated') + ': ' + dateText(project.updatedAt)));
  const actions = make('div', 'ph-card-actions');
  if (project.repository?.url) {
    const link = make('a', 'ph-button ph-quiet ph-small', t('github'));
    link.href = project.repository.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; actions.append(link);
  }
  if (project.status !== 'archived') {
    actions.append(makeButton(t('edit'), () => openEditor(project)));
    actions.append(makeButton(t('archiveAction'), () => {
      if (!window.confirm(t('confirmArchive'))) return;
      const result = service.setStatus(project.id, 'archived');
      if (!result.ok) return showMessage(failureText(result), true);
      render(); showMessage(t('archivedMessage'));
    }));
  } else {
    actions.append(makeButton(t('restore'), () => {
      if (!window.confirm(t('confirmRestore'))) return;
      const result = service.setStatus(project.id, 'planned');
      if (!result.ok) return showMessage(failureText(result), true);
      render(); showMessage(t('restoredMessage'));
    }));
  }
  footer.append(actions);
  card.append(head, description, meta, details, footer);
  return card;
}
function render() {
  if (!service?.getRegistry()) return;
  const registry = service.getRegistry(), summary = service.summary();
  $('ph-total').textContent = summary.total;
  $('ph-active').textContent = summary.active;
  $('ph-planned').textContent = summary.planned;
  $('ph-archived').textContent = summary.archived;
  const projects = filteredProjects(), list = $('ph-project-list');
  list.replaceChildren();
  $('ph-count').textContent = projects.length + ' ' + t('countUnit');
  if (!projects.length) {
    const empty = make('div', 'ph-empty');
    const none = !registry.projects.length;
    empty.append(make('h3', '', t(none ? 'emptyTitle' : 'noMatchTitle')), make('p', '', t(none ? 'emptyText' : 'noMatchText')));
    list.append(empty);
    return;
  }
  projects.forEach(project => list.append(renderCard(project)));
}
function updateRepositoryFields() {
  const mode = $('ph-repo-mode').value;
  $('ph-repo-fields').hidden = mode === 'none';
  $('ph-path-wrap').hidden = mode !== 'monorepo';
}
function openEditor(project = null) {
  editingId = project?.id || null;
  editingUpdatedAt = project?.updatedAt || null;
  $('ph-form').reset();
  $('ph-type').disabled = Boolean(project);
  $('ph-type').value = project?.type || 'app';
  $('ph-id').value = project?.id || service.getNextId($('ph-type').value);
  $('ph-name').value = project?.name || $('ph-id').value;
  $('ph-description').value = project?.description || '';
  $('ph-status').value = project?.status === 'archived' ? 'planned' : (project?.status || 'planned');
  $('ph-priority').value = project?.priority || 'normal';
  $('ph-repo-mode').value = project?.repository?.mode || 'none';
  $('ph-repo-url').value = project?.repository?.url || '';
  $('ph-branch').value = project?.repository?.defaultBranch || 'main';
  $('ph-visibility').value = project?.repository?.visibility || 'unknown';
  $('ph-path').value = project?.repository?.projectPath || '';
  $('ph-tech').value = (project?.techStack || []).join(', ');
  $('ph-tags').value = (project?.tags || []).join(', ');
  $('ph-notes').value = project?.notes || '';
  $('ph-form-error').textContent = '';
  $('ph-form-id').textContent = project?.id || 'PROJECT';
  $('ph-dialog-title').textContent = project ? t('edit') : t('newProject');
  updateRepositoryFields();
  $('ph-dialog').showModal();
}
function formInput() {
  return {
    type: $('ph-type').value, name: $('ph-name').value, description: $('ph-description').value,
    status: $('ph-status').value, priority: $('ph-priority').value, repoMode: $('ph-repo-mode').value,
    repoUrl: $('ph-repo-url').value, defaultBranch: $('ph-branch').value, visibility: $('ph-visibility').value,
    projectPath: $('ph-path').value, techStack: $('ph-tech').value, tags: $('ph-tags').value, notes: $('ph-notes').value
  };
}
function submitForm(event) {
  event.preventDefault();
  if (reloadAfterClose) { $('ph-form-error').textContent = t('dataUnavailable'); return; }
  const input = formInput();
  if (!input.name.trim()) { $('ph-form-error').textContent = t('formNameRequired'); return; }
  if (input.repoMode === 'monorepo' && !input.projectPath.trim()) { $('ph-form-error').textContent = t('pathRequired'); return; }
  try {
    const result = editingId ? service.update(editingId, input) : service.create(input);
    if (!result.ok) { $('ph-form-error').textContent = failureText(result); return; }
    $('ph-dialog').close(); $('ph-type').disabled = false; editingId = null;
    render(); showMessage(t('saved'));
  } catch (error) { $('ph-form-error').textContent = failureText(error); }
}
function downloadJson(value, filename) {
  const blob = new Blob([JSON.stringify(value, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function downloadText(value, filename) {
  const blob = new Blob([String(value)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function importFile(file) {
  if (!file) return;
  let payload;
  try { payload = JSON.parse(await file.text()); }
  catch { return showMessage(t('importReadError'), true); }
  const errors = validateRegistry(payload);
  if (errors.length) return showMessage(t('importInvalid') + errors.slice(0, 8).map(fileError).join('；'), true);
  if (!window.confirm(t('importConfirm'))) return;
  try {
    const current = service.getRegistry();
    if (current) downloadJson(current, 'project-hub-before-import.json');
    else {
      const raw = service.exportRawStoredValue();
      if (raw !== null) downloadText(raw, 'project-hub-before-recovery.txt');
    }
  } catch { return showMessage(t('noData'), true); }
  const result = service.importRegistry(payload);
  if (!result.ok) return showMessage(failureText(result, 'importInvalid'), true);
  $('ph-recovery').hidden = true;
  $('ph-new').disabled = false;
  $('ph-export').disabled = false;
  render(); showMessage(t('importDone'));
}
// Another tab saved while the editor is open: adopt its data but keep what the user typed.
function syncOpenEditor() {
  reloadAfterClose = !service.refresh();
  if (reloadAfterClose) { $('ph-form-error').textContent = t('dataUnavailable'); return; }
  if (editingId) {
    const project = service.getRegistry().projects.find(item => item.id === editingId);
    $('ph-form-error').textContent = project?.updatedAt === editingUpdatedAt ? '' : t('changedElsewhere');
    return;
  }
  $('ph-form-error').textContent = '';
  const nextId = service.getNextId($('ph-type').value);
  if ($('ph-name').value === $('ph-id').value) $('ph-name').value = nextId;
  $('ph-id').value = nextId;
}
function afterEditorClosed() {
  if ($('ph-dialog').open) return;
  if (reloadAfterClose) window.location.reload(); else render();
}
function closeEditor() {
  $('ph-dialog').close(); $('ph-type').disabled = false; editingId = null;
  afterEditorClosed();
}
function bindEvents() {
  $('ph-new').addEventListener('click', () => openEditor());
  $('ph-close').addEventListener('click', closeEditor);
  $('ph-cancel').addEventListener('click', closeEditor);
  $('ph-form').addEventListener('submit', submitForm);
  $('ph-dialog').addEventListener('close', afterEditorClosed); // covers the Escape key
  $('ph-type').addEventListener('change', () => {
    const nextId = service.getNextId($('ph-type').value);
    if (!$('ph-name').value.trim() || $('ph-name').value === $('ph-id').value) $('ph-name').value = nextId;
    $('ph-id').value = nextId;
  });
  $('ph-repo-mode').addEventListener('change', updateRepositoryFields);
  ['ph-search','ph-filter-type','ph-filter-status','ph-filter-repo'].forEach(id => $(id).addEventListener('input', render));
  // The page is opened in its own tab, so going back closes it and the planner stays signed in.
  // Without a planner tab, the links open the planner as usual.
  document.querySelectorAll('[data-return]').forEach(link => link.addEventListener('click', event => {
    if (!window.opener || window.opener.closed) return;
    event.preventDefault();
    window.opener.focus();
    window.close();
  }));
  $('ph-export').addEventListener('click', () => {
    try { downloadJson(service.exportRegistry(), 'project-hub-registry.json'); showMessage(t('exportDone')); }
    catch (error) { showMessage(failureText(error, 'noData'), true); }
  });
  $('ph-import').addEventListener('click', () => $('ph-import-file').click());
  $('ph-import-file').addEventListener('change', event => { importFile(event.target.files?.[0]); event.target.value = ''; });
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) {
      if ($('ph-dialog').open) syncOpenEditor(); else window.location.reload();
    }
    if (event.key === THEME_KEY && ['light','dark'].includes(event.newValue)) setTheme(event.newValue);
  });
}
function init() {
  initPreferences();
  applyLanguage();
  service = createProjectHubService();
  if (!service.loadResult.ok) {
    $('ph-recovery').hidden = false;
    $('ph-recovery').textContent = t('storageError') + (service.loadResult.details?.length ? '\n' + service.loadResult.details.slice(0, 6).map(fileError).join('\n') : '');
    $('ph-new').disabled = true; $('ph-export').disabled = true;
  } else {
    if (service.loadResult.isNew) {
      const result = service.initialize();
      if (!result.ok) {
        $('ph-recovery').hidden = false; $('ph-recovery').textContent = failureText(result, 'storageError');
        $('ph-new').disabled = true; $('ph-export').disabled = true;
      }
    }
  }
  bindEvents();
  render();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
