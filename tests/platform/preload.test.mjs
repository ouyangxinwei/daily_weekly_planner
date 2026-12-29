// index.html preloads every module of the start, so that they download together and not one by one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('../../', import.meta.url);
const read = url => readFileSync(url, 'utf8');
const ENTRY = new URL('src/platform/app-bootstrap.js', ROOT);

// app-bootstrap.js, the modules of its start steps, and everything those import directly.
function startModules() {
  const found = new Set();
  const visit = url => {
    if (found.has(url.href)) return;
    found.add(url.href);
    const source = read(url);
    const imports = [...source.matchAll(/^(?:import|export)\s(?:[\w$*{},\s]*?\sfrom\s+)?['"](\.[^'"]+)['"]/gm)];
    if (url.href === ENTRY.href) imports.push(...source.matchAll(/\bimport\(['"](\.[^'"]+)['"]\)/g));
    for (const [, path] of imports) visit(new URL(path, url));
  };
  visit(ENTRY);
  return [...found].map(href => './' + href.slice(ROOT.href.length)).sort();
}

test('index.html preloads exactly the modules of the start', () => {
  const preloaded = [...read(new URL('index.html', ROOT)).matchAll(/<link rel="modulepreload" href="([^"]+)">/g)]
    .map(match => match[1]).sort();
  assert.deepEqual(preloaded, startModules());
});
