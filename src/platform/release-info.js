// Running version, and the window with the deployment status and the release notes.
import { failureText, localTime, readGithub, REPOSITORY_URL, shortCommit, showStatus } from './github.js';

export const APP_VERSION = 'V11.0.0';
const SITE_ROOT = './'; // VERSION and releases.json are in the root of the repository
const VERSION_CHECK_INTERVAL = 5 * 60 * 1000;
// The words put before a change; releases from before 11.0.0 have plain notes without a type.
export const CHANGE_TYPES = {
  added: { zh: '新增：', en: 'New: ', ja: '追加：' },
  improved: { zh: '改进：', en: 'Improved: ', ja: '改善：' },
  fixed: { zh: '修复：', en: 'Fixed: ', ja: '修正：' }
};
const $ = id => document.getElementById(id);

// ---------- Version ----------
// '10.73.35' or 'v10.73.35' gives 'V10.73.35'; null when the text is not a version.
export function normalizeVersionDisplay(value) {
  const version = String(value || '').trim().replace(/^v/i, '');
  return /^\d+(\.\d+){1,3}$/.test(version) ? 'V' + version : null;
}

function showVersion(value) {
  const version = normalizeVersionDisplay(value);
  if (version) for (const id of ['runtime-version', 'release-current-version']) $(id).textContent = version;
}

async function refreshVersion() {
  try {
    const response = await fetch(SITE_ROOT + 'VERSION?runtime=' + Date.now(), { cache: 'no-store' });
    if (response.ok) showVersion(await response.text());
  } catch (error) { /* offline: the embedded version stays */ }
}

// ---------- Release notes ----------
// The entries of releases.json as title and lines in one language.
export function releaseHistory(releases, language) {
  return releases.map(release => ({
    title: ['V' + release.version, release.title[language], release.date].filter(Boolean).join(' · '),
    items: release.changes
      ? release.changes.map(change => CHANGE_TYPES[change.type][language] + change[language])
      : release.notes[language]
  }));
}

function releaseEntry({ title, items }) {
  const entry = document.createElement('section'), heading = document.createElement('h3'), list = document.createElement('ul');
  entry.className = 'release-entry';
  heading.textContent = title;
  list.append(...items.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  entry.append(heading, list);
  return entry;
}

async function showReleaseHistory() {
  const language = window.PlannerI18n.getLanguage(), host = $('release-history');
  $('release-github-link').href = REPOSITORY_URL + '/blob/main/releases.json';
  host.textContent = '正在读取更新履历…';
  try {
    const response = await fetch(SITE_ROOT + 'releases.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const releases = releaseHistory(await response.json(), language);
    if (releases.length) host.replaceChildren(...releases.map(releaseEntry));
    else host.textContent = '未找到版本记录，请点击下方 GitHub 链接查看。';
  } catch (error) {
    host.textContent = '暂时无法在线读取更新履历。请检查网络，或点击下方 GitHub 链接查看。';
  }
}

// ---------- Deployment ----------
async function showDeployment() {
  const show = showStatus.bind(null, { status: $('release-deploy-status'), className: 'release-status', label: $('release-deploy-text'), meta: $('release-deploy-meta') });
  show('pending', '正在检查…', '正在读取 main 分支与 GitHub Pages 部署记录。');
  try {
    const [commit, { workflow_runs: runs = [] }] = await Promise.all([readGithub('/commits/main'), readGithub('/actions/runs?branch=main&per_page=20')]);
    const sha = shortCommit(commit.sha);
    const run = runs
      .filter(item => item.name?.toLowerCase().includes('pages build and deployment') && item.head_sha === commit.sha)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))[0];
    if (!run) show('pending', '等待部署记录', 'main 最新提交 ' + sha + ' 尚无对应的 Pages 部署结果。');
    else if (run.status !== 'completed') show('pending', '正在部署', '当前 main 提交 ' + sha + ' 的 Pages 部署尚未完成。 查看运行记录：' + run.html_url);
    else if (run.conclusion === 'success') show('success', '部署成功', 'GitHub Pages 构建与部署已成功 · ' + [sha, localTime(run.updated_at), run.html_url].join(' · '));
    else show('failure', '部署失败', [sha, run.conclusion, run.html_url].join(' · '));
  } catch (error) {
    show('failure', '检查失败', failureText(error));
  }
}

export function startReleaseInfo() {
  const dialog = $('release-dialog');
  showVersion(APP_VERSION.split('_')[0]);
  refreshVersion();
  window.setInterval(refreshVersion, VERSION_CHECK_INTERVAL);
  window.addEventListener('focus', refreshVersion);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshVersion(); });
  window.addEventListener('planner-language-change', () => { if (dialog.open) showReleaseHistory(); });
  $('open-release').addEventListener('click', () => {
    dialog.showModal();
    showReleaseHistory();
    showDeployment();
  });
  $('release-refresh').addEventListener('click', showDeployment);
  for (const id of ['release-close', 'release-done']) $(id).addEventListener('click', () => dialog.close());
}
