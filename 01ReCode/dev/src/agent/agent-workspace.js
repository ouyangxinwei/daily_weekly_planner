// Entry: task and run workflow, lifecycle. ctx.auth is not used: Agent has separate credentials.
import { connect, disconnect, isConnected, request } from './agent-api.js';
import { mountShell, stepListHtml, taskListHtml } from './agent-view.js';

const DEFAULT_STANDARD_REPOSITORY = 'ouyangxinwei/oooo_Dev_Standard';
const MAX_STEPS_PER_CLICK = 5;

let dialog = null;
let runId = null;
let session = 0; // changes when the dialog closes; the results of earlier actions are then not shown

const $ = id => dialog.querySelector('#' + id);
const read = id => $(id).value.trim();
const taskPath = id => '/agent/tasks/' + encodeURIComponent(id);
const runPath = id => '/agent/runs/' + encodeURIComponent(id);

// ---------- Page ----------
function showStatus(message, isError = false) {
  $('agent-status').textContent = message;
  $('agent-status').dataset.error = String(isError);
}

// The close button stays usable, so a request without an answer cannot trap the user.
function setLocked(locked) {
  dialog.querySelectorAll('button:not(#agent-close)').forEach(button => { button.disabled = locked; });
}

function showConnected(connected) {
  $('agent-login-panel').hidden = connected;
  $('agent-main-panel').hidden = !connected;
}

// Runs one user action with the buttons locked. Nothing is shown once the dialog has been closed.
async function runAction(action) {
  const current = session;
  setLocked(true);
  try {
    await action();
  } catch (error) {
    if (current === session) showStatus(error.message, true);
  } finally {
    if (current === session) setLocked(false);
  }
}

// ---------- Loading ----------
async function refreshTasks() {
  const data = await request('/agent/tasks?limit=50');
  $('agent-task-list').innerHTML = taskListHtml(data.items || []);
}

async function loadRun(id) {
  const run = await request(runPath(id));
  const steps = run.steps || [];
  const report = steps.find(step => step.step_key === 'summarize')?.result?.report_markdown;
  const canExecute = ['queued', 'running'].includes(run.status);
  runId = run.id;
  $('agent-run-panel').hidden = false;
  $('agent-run-title').textContent = 'Run #' + run.run_number + ' · ' + run.status;
  $('agent-run-steps').innerHTML = stepListHtml(steps);
  $('agent-report').textContent = report || '报告将在汇总步骤完成后生成。';
  $('agent-execute').hidden = !canExecute;
  $('agent-pause').hidden = !canExecute;
  $('agent-resume').hidden = run.status !== 'paused';
}

// ---------- Actions ----------
function connectAccount() {
  const username = read('agent-username'), password = $('agent-password').value;
  if (!username || !password) return showStatus('请输入账号和密码。', true);
  return runAction(async () => {
    const current = session;
    connect(username, password);
    try {
      await refreshTasks();
    } catch (error) {
      if (current === session) disconnect();
      throw error;
    }
    showConnected(true);
    showStatus('连接成功。密码仅保留在当前页面内存中。');
  });
}

async function createTask() {
  const task = await request('/agent/tasks', 'POST', {
    title: read('agent-task-title'),
    description: read('agent-task-description'),
    task_type: 'repository_audit',
    target_repository: read('agent-target-repository'),
    scope: { standard_repository: read('agent-standard-repository') }
  });
  $('agent-create-task').reset();
  $('agent-standard-repository').value = DEFAULT_STANDARD_REPOSITORY;
  await refreshTasks();
  showStatus('Task 已创建：' + task.id);
}

async function createRun(taskId) {
  const run = await request(taskPath(taskId) + '/runs', 'POST', { reason: 'manual' });
  await loadRun(run.id);
  showStatus('Run 已创建。');
  await refreshTasks();
}

async function showLatestRun(taskId) {
  const task = await request(taskPath(taskId));
  if (task.runs?.length) await loadRun(task.runs[0].id);
  else showStatus('该任务尚无 Run。');
  await refreshTasks();
}

async function executeSteps() {
  let count = 0, hasNext = true;
  try {
    while (hasNext && count < MAX_STEPS_PER_CLICK) {
      const result = await request(runPath(runId) + '/execute', 'POST', {});
      hasNext = result.next_step_available;
      count++;
    }
  } catch (error) {
    await loadRun(runId).catch(() => {}); // show the steps that did finish
    throw error;
  }
  await loadRun(runId);
  await refreshTasks();
  showStatus('本次执行 ' + count + ' 个 Step。每次最多 ' + MAX_STEPS_PER_CLICK + ' 步，可继续点击。');
}

async function changeRun(action, message) {
  await request(runPath(runId) + '/' + action, 'POST', {});
  await loadRun(runId);
  showStatus(message);
}

// ---------- Lifecycle ----------
function onTaskListClick(event) {
  const create = event.target.closest('[data-agent-run]');
  const detail = event.target.closest('[data-agent-detail]');
  if (create) runAction(() => createRun(create.dataset.agentRun));
  else if (detail) runAction(() => showLatestRun(detail.dataset.agentDetail));
}

function onDialogClose() {
  session++;
  disconnect();
  runId = null;
  setLocked(false);
  $('agent-password').value = '';
  showConnected(false);
  $('agent-run-panel').hidden = true;
  showStatus('已断开连接，密码已从页面内存清除。');
}

function init(ctx) {
  const openButton = document.getElementById('open-agent-workspace');
  if (!openButton) return;
  dialog = ctx.root;
  mountShell(dialog);
  const onClick = (id, handler) => $(id).addEventListener('click', handler);
  const onRunClick = (id, action) => onClick(id, () => { if (runId) runAction(action); });

  openButton.addEventListener('click', () => {
    dialog.showModal();
    if (isConnected()) refreshTasks().catch(error => showStatus(error.message, true));
  });
  dialog.addEventListener('close', onDialogClose);
  onClick('agent-close', () => dialog.close());
  onClick('agent-connect', connectAccount);
  onClick('agent-refresh', () => runAction(async () => {
    await refreshTasks();
    showStatus('任务列表已刷新。');
  }));
  onClick('agent-task-list', onTaskListClick);
  $('agent-create-task').addEventListener('submit', event => {
    event.preventDefault();
    runAction(createTask);
  });
  onRunClick('agent-execute', executeSteps);
  onRunClick('agent-pause', () => changeRun('pause', 'Run 已暂停。'));
  onRunClick('agent-resume', () => changeRun('resume', 'Run 已恢复。'));
}

window.PlannerModules.register({ id: 'agent', name: 'Agent 管理', owner: '项目所有者', mount: '#agent-workspace-dialog', init });
