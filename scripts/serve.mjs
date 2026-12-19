import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const host = '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'
};

createServer((request, response) => {
  const requestUrl = new URL(request.url || '/', `http://${host}:${port}`);
  const requestPath = decodeURIComponent(requestUrl.pathname);
  if (requestPath === '/') {
    response.writeHead(302, { Location: '/src/' }).end();
    return;
  }
  if (requestPath === '/src') {
    response.writeHead(301, { Location: '/src/' }).end();
    return;
  }
  const pathname = requestPath === '/src/' ? '/src/index.html' : requestPath;
  const relativePath = normalize(pathname).replace(/^([/\\])+/, '');
  if (!(relativePath.startsWith(`src${sep}`) || relativePath.startsWith(`assets${sep}`))) {
    response.writeHead(403).end('Only src/ and assets/ are available from this preview server.');
    return;
  }
  const target = resolve(projectRoot, relativePath);
  if (target !== projectRoot && !target.startsWith(`${projectRoot}${sep}`)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const info = statSync(target);
    if (!info.isFile()) throw new Error('Not a file');
    const rangeHeader = request.headers.range;
    const rangeMatch = rangeHeader?.match(/^bytes=(\d*)-(\d*)$/);
    if (rangeMatch) {
      const start = rangeMatch[1] ? Number(rangeMatch[1]) : Math.max(0, info.size - Number(rangeMatch[2]));
      const end = rangeMatch[2] && rangeMatch[1] ? Math.min(Number(rangeMatch[2]), info.size - 1) : info.size - 1;
      if (start >= info.size || end < start) {
        response.writeHead(416, { 'Content-Range': `bytes */${info.size}` }).end();
        return;
      }
      response.writeHead(206, {
        'Content-Type': contentTypes[extname(target).toLowerCase()] || 'application/octet-stream',
        'Content-Length': end - start + 1,
        'Content-Range': `bytes ${start}-${end}/${info.size}`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store'
      });
      createReadStream(target, { start, end }).pipe(response);
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(target).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-store',
      'Accept-Ranges': 'bytes'
    });
    createReadStream(target).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
}).listen(port, host, () => {
  console.log(`The Tell-Tale Heart prototype: http://${host}:${port}/src/`);
  console.log('Press Ctrl+C to stop.');
});
