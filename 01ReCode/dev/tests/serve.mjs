// Local server for the page tests: node 01ReCode/dev/tests/serve.mjs
// It only answers this computer, and adds shared/inject.js to the app page when the page is opened with ?test.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.argv[2]) || 8940;
const ROOT = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const TESTS = '/01ReCode/dev/tests/';
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/plain'
};

async function answer(url) {
  const path = decodeURIComponent(url.pathname);
  const file = resolve(ROOT, '.' + path);
  const hidden = path.split(/[\\/]/).some(part => part.startsWith('.')); // .env, .git and similar
  if (hidden || !file.startsWith(ROOT + sep)) return null;
  const content = await readFile(file);
  if (!path.endsWith('/index.html') || !url.searchParams.has('test')) return content;
  return content.toString().replace('<head>', '<head><script src="' + TESTS + 'shared/inject.js"></script>');
}

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/') return response.writeHead(302, { Location: TESTS + 'index.html' }).end();
  const content = await answer(url).catch(() => null);
  if (content === null) return response.writeHead(404).end('Not found');
  const type = TYPES[extname(url.pathname)] || 'application/octet-stream';
  response.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }).end(content);
}).listen(PORT, '127.0.0.1', () => console.log('Page tests: http://127.0.0.1:' + PORT + '/'));
