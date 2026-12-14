import fs from 'node:fs';
import path from 'node:path';
import { config } from './config/index.js';
import { buildRouter } from './routes/index.js';
import { runHandlers } from './router.js';
import { HttpError, fail } from './utils/http.js';

const apiRouter = buildRouter();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

export default async function handleRequest(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  try {
    if (url.pathname.startsWith('/api')) {
      const matched = apiRouter.match(req.method, url.pathname);
      if (!matched) throw new HttpError(404, '接口不存在');
      req.params = matched.params;
      req.query = Object.fromEntries(url.searchParams.entries());
      await runHandlers(req, res, matched.handlers);
      return;
    }
    await serveStatic(req, res, url.pathname);
  } catch (error) {
    handleError(res, error);
  }
}

async function serveStatic(req, res, pathname) {
  const root = path.resolve(config.CLIENT_DIR);
  let relative = '/index.html';
  try {
    relative = decodeURIComponent(pathname);
  } catch {
    throw new HttpError(400, '非法路径');
  }
  if (relative === '/') relative = '/index.html';

  const resolved = path.resolve(root, `.${relative}`);
  if (!resolved.startsWith(root)) throw new HttpError(403, '禁止访问该路径');

  let target = resolved;
  try {
    const stat = await fs.promises.stat(target);
    if (stat.isDirectory()) target = path.join(target, 'index.html');
  } catch {
    if (path.extname(relative)) throw new HttpError(404, '资源不存在');
    target = path.join(root, 'index.html');
  }

  try {
    await fs.promises.stat(target);
  } catch {
    throw new HttpError(404, '前端文件不存在，请确认 clt 目录');
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
  });
  fs.createReadStream(target).pipe(res);
}

function handleError(res, error) {
  const status = error instanceof HttpError ? error.status : 500;
  const message = error instanceof HttpError ? error.message : '服务器内部错误';
  if (status >= 500) console.error('[error]', error);
  if (res.headersSent) {
    res.end();
    return;
  }
  fail(res, status, message, error.code);
}
