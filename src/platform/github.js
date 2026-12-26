// Public status of this repository on GitHub, and the status line that shows it.
export const REPOSITORY_URL = 'https://github.com/ouyangxinwei/daily_weekly_planner';
const API_URL = 'https://api.github.com/repos/ouyangxinwei/daily_weekly_planner';

export async function readGithub(path) {
  const response = await fetch(API_URL + path, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (!response.ok) throw new Error('GitHub API 暂不可用（HTTP ' + response.status + '）');
  return response.json();
}

export const shortCommit = sha => (sha || '').slice(0, 7);
export const localTime = value => new Date(value).toLocaleString(window.PlannerI18n.locale());
export const failureText = error => window.PlannerI18n.t(error.message);

// state: 'pending', 'success' or 'failure', written after the class name of the status line.
export function showStatus({ status, className, label, meta }, state, title, details) {
  status.className = className + ' ' + state;
  label.textContent = title;
  meta.textContent = details;
}
