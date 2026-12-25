import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../dist/', import.meta.url)),
  port = Number(process.env.PORT) || 4173;
const type = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};
createServer(async (q, s) => {
  let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  const file = join(root, p);
  if (!file.startsWith(root)) return s.writeHead(403).end();
  try {
    const b = await readFile(file);
    s.writeHead(200, { 'content-type': type[extname(file)] || 'application/octet-stream' }).end(b);
  } catch {
    s.writeHead(404, { 'content-type': type['.html'] }).end(await readFile(join(root, '404.html')).catch(() => '404'));
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
