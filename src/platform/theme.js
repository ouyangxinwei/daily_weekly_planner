// Light and dark theme of the page. The choice is shared with Project Hub.
const THEME_KEY = 'personal-planner:theme:v1';
const root = document.documentElement;
const toggle = document.getElementById('theme-toggle');

function savedTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch (error) { return null; }
}

function showTheme(theme) {
  const dark = theme !== 'light';
  root.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#11161e' : '#f7f8fc');
  const label = window.PlannerI18n.t(dark ? '切换到白色主题' : '切换到黑色主题');
  toggle.textContent = label;
  toggle.setAttribute('aria-label', label);
}

export function startTheme() {
  showTheme(savedTheme());
  toggle.addEventListener('click', () => {
    showTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (error) { /* used until the page is closed */ }
  });
  window.addEventListener('planner-language-change', () => showTheme(root.dataset.theme));
}
