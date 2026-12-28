import { createServer } from 'node:http';
import { mkdir, open, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const data = resolve(process.env.ALTURA_DATA_DIR || join(homedir(), '.planet-altura'));
const development = process.argv.includes('--dev');
const output = development ? null : await readFile(join(root, 'dist/index.html'));
const vite =
  development &&
  (await (
    await import('vite')
  ).createServer({
    root,
    server: { middlewareMode: true },
    define: { 'import.meta.env.VITE_WAITLIST_URL': JSON.stringify(process.env.VITE_WAITLIST_URL || '/api/waitlist') },
  }));

// Keep registration data out of the web root. The only public operation is opt-in.
if (data === root || data.startsWith(root + '/')) throw new Error('Use a data directory outside the project.');
await mkdir(data, { recursive: true, mode: 0o700 });
const file = await open(join(data, 'waitlist.jsonl'), 'a+', 0o600);
const entries = (await file.readFile('utf8')).split('\n').filter(Boolean);
const registered = new Set(entries.map((line) => JSON.parse(line).email));
let writing = Promise.resolve();

function answer(res, code) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ joined: code === 200 }));
}

async function subscribe(req, res) {
  if (req.method !== 'POST') return answer(res, 405);
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return answer(res, 415);
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1024) return answer(res, 413);
  }
  let email;
  try {
    email = JSON.parse(body).email.trim().toLowerCase();
  } catch {
    return answer(res, 400);
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return answer(res, 400);
  const append = writing.then(async () => {
    if (registered.has(email)) return;
    await file.appendFile(JSON.stringify({ email, joinedAt: new Date().toISOString() }) + '\n');
    await file.sync();
    registered.add(email);
  });
  writing = append.catch(() => {});
  await append;
  answer(res, 200);
}

const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/api/waitlist') {
    void subscribe(req, res).catch(() => answer(res, 500));
  } else if (vite) {
    vite.middlewares(req, res);
  } else if ((path === '/' || path === '/index.html') && (req.method === 'GET' || req.method === 'HEAD')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(output);
  } else {
    res.writeHead(404).end();
  }
});
server.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => {
  console.log(`Planet Altura: http://localhost:${server.address().port}`);
});
