// Runs the page tests of one module (?module=diary) or of all modules (?module=all).
import { closeApp } from './app.js';

export const MODULES = [
  'platform', 'planner', 'company', 'diary', 'learning-meetings', 'language-learning',
  'ai-management', 'weather', 'stock', 'repository-management', 'agent', 'project-hub'
];
const output = document.getElementById('results');
const summary = document.getElementById('summary');

function line(text, className) {
  const item = document.createElement('div');
  item.className = className;
  item.textContent = text;
  output.append(item);
}

function showLinks(selected) {
  const links = ['all', ...MODULES].map(name => {
    const link = document.createElement('a');
    link.href = '?module=' + name;
    link.textContent = name === 'all' ? '全部' : name;
    if (name === selected) link.setAttribute('aria-current', 'page');
    return link;
  });
  document.getElementById('modules').append(...links);
}

async function run(selected) {
  const result = { passed: 0, failed: [] };
  for (const name of selected === 'all' ? MODULES : [selected]) {
    line(name, 'module');
    const { tests } = await import('../' + name + '/' + name + '.page.js');
    for (const [title, test] of Object.entries(tests)) {
      summary.textContent = '正在运行：' + name + ' / ' + title;
      try {
        await test();
        result.passed++;
        line('✓ ' + title, 'passed');
      } catch (error) {
        result.failed.push(name + ' / ' + title + ': ' + error.message);
        line('✗ ' + title + '\n    ' + error.message, 'failed');
      }
    }
  }
  closeApp();
  localStorage.clear();
  summary.textContent = (result.failed.length ? '有失败：' : '全部通过：') + result.passed + ' 项通过，' + result.failed.length + ' 项失败';
  window.testResult = result;
}

const selected = new URLSearchParams(location.search).get('module');
showLinks(selected);
if (selected === 'all' || MODULES.includes(selected)) run(selected);
else summary.textContent = '请选择要测试的模块。';
