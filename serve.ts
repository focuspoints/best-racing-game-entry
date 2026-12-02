import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_DIR = resolve(dirname(fileURLToPath(import.meta.url)), 'game');
const portArg = process.argv.indexOf('--port');
const parsedPort = portArg >= 0 ? Number(process.argv[portArg + 1]) : 8080;
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 8080;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

const server = createServer((req, res) => {
  const reqUrl = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  let relPath = decodeURIComponent(reqUrl.pathname);
  if (relPath === '/' || relPath.endsWith('/')) relPath += 'index.html';
  const candidate = resolve(join(GAME_DIR, '.' + relPath));

  if (candidate !== GAME_DIR && !candidate.startsWith(GAME_DIR + sep)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    const info = statSync(candidate);
    if (!info.isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    const mime = CONTENT_TYPES[extname(candidate).toLowerCase()] ?? 'application/octet-stream';
    res.writeHead(200, {
      'content-type': mime,
      'content-length': info.size,
      'cache-control': 'no-store',
    });
    createReadStream(candidate).pipe(res);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`SOLARIS APEX running at http://127.0.0.1:${PORT}`);
});
