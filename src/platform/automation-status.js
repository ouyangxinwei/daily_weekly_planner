// Window with the result of the latest automated test run on GitHub.
import { failureText, localTime, readGithub, REPOSITORY_URL, shortCommit, showStatus } from './github.js';

const WORKFLOW = '/actions/workflows/nightly-e2e.yml';
const CONCLUSIONS = { success: '测试通过', failure: '测试失败', cancelled: '已取消', timed_out: '运行超时', action_required: '需要处理' };
const $ = id => document.getElementById(id);

function resultOf(run) {
  if (run.status !== 'completed') return ['pending', run.status === 'in_progress' ? '正在运行' : '等待运行'];
  return [run.conclusion === 'success' ? 'success' : 'failure', CONCLUSIONS[run.conclusion] || run.conclusion];
}

function detailsOf(run) {
  const minutes = Math.max(0, Math.round((new Date(run.updated_at) - new Date(run.run_started_at || run.created_at)) / 60000));
  return ['#' + run.run_number, localTime(run.created_at), minutes + ' min', shortCommit(run.head_sha)].join(' · ');
}

async function showLatestRun() {
  const link = $('automation-last-run');
  const show = showStatus.bind(null, { status: $('automation-last-status'), className: 'automation-status', label: $('automation-last-text'), meta: $('automation-last-meta') });
  const showLink = (href, text) => Object.assign(link, { href, textContent: text });
  show('pending', '正在检查…', '正在读取 GitHub Actions 最近一次自动化测试记录。');
  try {
    const { workflow_runs: runs = [] } = await readGithub(WORKFLOW + '/runs?per_page=5');
    const [run] = runs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    if (run) {
      show(...resultOf(run), detailsOf(run));
      showLink(run.html_url, '查看本次运行与测试报告');
    } else {
      show('pending', '暂无运行记录', '首次自动化测试运行后，这里会显示结果。');
      showLink(REPOSITORY_URL + WORKFLOW, '打开 GitHub Actions');
    }
  } catch (error) {
    show('failure', '检查失败', failureText(error));
    showLink(REPOSITORY_URL + WORKFLOW, '打开 GitHub Actions');
  }
}

export function startAutomationStatus() {
  const dialog = $('automation-dialog');
  $('open-automation-tests').addEventListener('click', () => {
    dialog.showModal();
    showLatestRun();
  });
  $('automation-refresh').addEventListener('click', showLatestRun);
  for (const id of ['automation-close', 'automation-done']) $(id).addEventListener('click', () => dialog.close());
}
