import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const scope = 'https://example.org/mala-mi/';
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');

function worker() {
  const events = {};
  const files = new Set();
  const deleted = [];
  let name;
  const self = {
    registration: { scope },
    clients: { claim() {} },
    skipWaiting() {},
    addEventListener(type, handler) { events[type] = handler; }
  };
  const cache = {
    addAll(requests) {
      for (const request of requests) files.add(request.url);
    },
    match(url) { return files.has(url.href) ? 'cached' : undefined; }
  };
  const caches = {
    async open(key) { name = key; return cache; },
    async keys() { return [name, 'gry-mi:' + scope + ':old', 'gry-mi:https://example.org/other/:old', 'other-app']; },
    async delete(key) { deleted.push(key); }
  };
  new Function('self', 'caches', 'fetch', read('sw.js'))(self, caches, () => 'network');
  async function send(type, path = '', method = 'GET') {
    let result;
    events[type]({
      request: new Request(new URL(path, scope), { method }),
      waitUntil(promise) { result = promise; },
      respondWith(promise) { result = promise; }
    });
    return result;
  }
  return { send, files, deleted };
}

test('the installed app starts in the catalog and caches every local runtime file for both games', async () => {
  const manifest = JSON.parse(read('app.webmanifest'));
  expect(new URL(manifest.id, new URL(scope).origin).href).toBe(scope);
  expect(new URL(manifest.start_url, scope).href).toBe(scope);
  expect(new URL(manifest.scope, scope).href).toBe(scope);
  expect(manifest.display).toBe('standalone');
  const { send, files } = worker();
  await send('install');
  const paths = [...files].map(url => new URL(url).pathname.slice(new URL(scope).pathname.length));
  const runtime = Array.from(new Bun.Glob('**/*.{html,js,webmanifest,css,webp,woff2,ttf,png}').scanSync({ cwd: import.meta.dir }))
    .filter(file => !file.endsWith('.test.js') && file !== 'sw.js' && !file.startsWith('node_modules/'));
  expect(paths.sort()).toEqual(runtime.sort());
  for (const icon of manifest.icons) expect(paths).toContain(icon.src);
  for (const page of ['index.html', 'mi-tower.html', 'przymiarka.html']) {
    expect(read(page)).toContain('href="app.webmanifest"');
    expect(read(page)).toContain('src="pwa.js');
    expect(read(page)).not.toMatch(/(?:src|href)="https?:/);
  }
  expect(read('przymiarka/play.js')).not.toContain("import('https:");
});

test('the worker handles versioned links offline and leaves other sites and caches on the same origin alone', async () => {
  const { send, deleted } = worker();
  await send('install');
  await send('activate');
  expect(deleted).toEqual(['gry-mi:' + scope + ':old']);
  for (const path of ['', '?v=old', 'index.html', 'mi-tower.html?v=test', 'przymiarka.html?debug&level=7', 'przymiarka/play.js?v=1']) {
    expect(await send('fetch', path)).toBe('cached');
  }
  expect(await send('fetch', 'missing.js')).toBe('network');
  expect(await send('fetch', '../other/index.html')).toBeUndefined();
  expect(await send('fetch', 'https://another.example/')).toBeUndefined();
  expect(await send('fetch', 'index.html', 'POST')).toBeUndefined();
});
