// The display mode chosen at the entry screen. It controls visibility only; it is not authorization.
const KEY = 'planner:user_role';
const ROLES = ['personal', 'admin'];

function getRole() {
  try {
    const value = localStorage.getItem(KEY);
    return ROLES.includes(value) ? value : null;
  } catch {
    return null;
  }
}

function applyRole(role) {
  if (ROLES.includes(role)) document.documentElement.dataset.role = role;
  else delete document.documentElement.dataset.role;
}

function setRole(role) {
  if (!ROLES.includes(role)) return false;
  try { localStorage.setItem(KEY, role); } catch { /* storage unavailable: this page only */ }
  applyRole(role);
  return true;
}

function clearRole() {
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  applyRole(null);
}

function init() {
  applyRole(getRole());
  document.getElementById('sync-logout')?.addEventListener('click', clearRole);
}

if (!window.PlannerRole) {
  window.PlannerRole = Object.freeze({ key: KEY, getRole, setRole, clearRole });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}
