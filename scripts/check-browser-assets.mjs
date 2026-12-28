// Run with "docker exec -i … node --input-type=module - isolated|live" on stdin.
// The manifest on stdout is strictly limited to names under Next static/chunks.
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const prefix = '/_next/static/chunks/';
const validName = /^[a-z0-9_~-][a-z0-9_~.-]{0,112}\.(?:js|css)$/i;
const maxFiles = 256;
const maxBytes = 8 * 1024 * 1024;
const pages = [
  '/', '/catalog?category=telefony&product=iphone-17&product=iphone-17-pro&product=iphone-16', '/product/iphone-17',
  '/cart', '/compare?models=apple-watch-series-12%2Capple-watch-ultra-3', '/legal/privacy',
];
function fail(message) { throw new Error(message); }

function dependencies(html) {
  const found = new Set();
  for (const [tag] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link)\b[^>]{0,2048}>/gi)) {
    const script = /^<script\b/i.test(tag);
    if (!script && !/\srel=["']stylesheet["']/i.test(tag)) continue;
    const url = (script ? /\ssrc=["']([^"']+)["']/i : /\shref=["']([^"']+)["']/i).exec(tag)?.[1];
    if (!url || !url.startsWith(prefix)) continue;
    const name = url.slice(prefix.length);
    if (!validName.test(name) || !name.endsWith(script ? '.js' : '.css')) fail('Неожиданный формат ссылки на файл интерфейса.');
    found.add(name);
  }
  for (const suffix of ['.js', '.css']) {
    if (![...found].some(name => name.endsWith(suffix))) fail('Нет обязательных ссылок на ' + suffix);
  }
  return found;
}

async function verify(mode, { root = '/app/.next/static/chunks', request = fetch } = {}) {
  if (!['isolated', 'live'].includes(mode)) fail('Ожидался этап isolated или live.');
  const deadline = AbortSignal.timeout(60000);
  async function load(path) {
    const response = await request('http://127.0.0.1:3000' + path, {
      signal: AbortSignal.any([deadline, AbortSignal.timeout(12000)]), redirect: 'error',
    });
    const kind = path.endsWith('.js') ? /^(?:application|text)\/(?:java|ecma)script$/i :
      path.endsWith('.css') ? /^text\/css$/i : /^text\/html$/i;
    const mime = (response.headers.get('content-type') || '').split(';')[0].trim();
    if (response.status !== 200 || !kind.test(mime)) {
      await response.body?.cancel().catch(() => {});
      fail('HTTP ' + response.status + ' или неверный тип файла ' + path);
    }
    const parts = [];
    let size = 0;
    for await (const part of response.body) {
      size += part.length;
      if (size > maxBytes) fail('Слишком большой ответ ' + path);
      parts.push(part);
    }
    if (!size) fail('Пустой ответ ' + path);
    return Buffer.concat(parts, size);
  }

  const assets = new Set();
  for (const page of (mode === 'isolated' ? ['/'] : pages)) {
    const html = (await load(page)).toString('utf8');
    // Next embeds its unused 404 boundary in the hydration data on healthy pages.
    const markup = html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
    if (!markup.includes('/brand/logo-macbook.svg') || /Application error|Internal Server Error|Страница не найдена/i.test(markup)) {
      fail('Не получена страница магазина ' + page);
    }
    for (const name of dependencies(html)) assets.add(name);
  }
  // With the test database offline, cover product and cart chunks directly.
  if (mode === 'isolated') {
    for (const item of await readdir(root, { withFileTypes: true })) {
      if (!item.isFile() || !/\.(?:js|css)$/i.test(item.name)) continue;
      if (!validName.test(item.name)) fail('Проверьте имена файлов сборки.');
      assets.add(item.name);
    }
  }
  if (!assets.size || assets.size > maxFiles) fail('Проверьте состав сборки.');
  const list = [...assets].sort();
  const result = [];
  for (let i = 0; i < list.length; i += 3) {
    const checked = await Promise.all(list.slice(i, i + 3).map(async name => {
      const file = await readFile(join(root, name));
      if (!file.length || file.length > maxBytes || /^\s*(?:<|Internal Server Error)/i.test(file.subarray(0, 100).toString())) {
        fail('Неверное содержимое файла ' + name);
      }
      const bytes = await load(prefix + name);
      if (!bytes.equals(file)) fail('Ответ отличается от файла в образе ' + name);
      return name + '\t' + createHash('sha256').update(bytes).digest('hex');
    }));
    result.push(...checked);
  }
  return result.join('\n') + '\n';
}

export { dependencies, verify };
if (process.argv[1] === '-' || (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)) {
  verify(process.argv[2]).then(manifest => process.stdout.write(manifest)).catch(error => {
    console.error('Ошибка проверки JS/CSS:', error.message);
    process.exitCode = 1;
  });
}
