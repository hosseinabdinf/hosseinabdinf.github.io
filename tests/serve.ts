import { createServer, type Server, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { spawnSync } from 'node:child_process';

function buildVariants() {
  for (const mode of [[], ['--base'], ['--demo'], ['--demo-base']]) {
    const result = spawnSync(process.execPath, ['scripts/build.mjs', ...mode], {
      encoding: 'utf8',
      env: { ...process.env, BASE_PATH: '/', SITE_URL: 'https://hosseinabdinf.github.io' },
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Build ${mode.join(' ')} failed:\n${result.stdout}\n${result.stderr}`);
  }
}

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.wasm': 'application/wasm', '.pdf': 'application/pdf',
};

async function send(response: ServerResponse, file: string, status: number) {
  const data = await readFile(file);
  response.writeHead(status, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' });
  response.end(data);
}

const variants = [
  [4325, 'dist', ''], [4326, 'dist-demo', ''],
  [4327, 'dist-demo-base', '/research-preview'], [4328, 'dist-base', '/research-preview'],
] as const;

function serve(folder: string, prefix: string) {
  const root = resolve(folder);
  return createServer(async (request, response) => {
    try {
      const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      if (prefix && !path.startsWith(`${prefix}/`)) {
        await send(response, resolve(root, '404.html'), 404);
        return;
      }
      const file = resolve(root, `.${path.slice(prefix.length)}`);
      if (file !== root && !file.startsWith(`${root}${sep}`)) {
        await send(response, resolve(root, '404.html'), 404);
        return;
      }
      const info = await stat(file);
      if (info.isDirectory() && !path.endsWith('/')) {
        response.writeHead(308, { Location: `${path}/` }).end();
        return;
      }
      await send(response, info.isDirectory() ? resolve(file, 'index.html') : file, 200);
    } catch {
      await send(response, resolve(root, '404.html'), 404);
    }
  });
}

function close(server: Server) {
  return new Promise<void>((done) => {
    server.close(() => done());
    server.closeAllConnections();
  });
}

export default async function setup() {
  buildVariants();
  const servers = variants.map(([port, folder, prefix]) => ({ port, server: serve(folder, prefix) }));
  try {
    await Promise.all(servers.map(({ port, server }) => new Promise<void>((done, reject) => {
      server.once('error', reject);
      server.listen(port, 'localhost', () => done());
    })));
  } catch (error) {
    await Promise.all(servers.map(({ server }) => close(server)));
    throw error;
  }
  return () => Promise.all(servers.map(({ server }) => close(server)));
}
