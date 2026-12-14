/**
 * 极简路由：支持 /api/forms/:formKey/data/:id 形式的路径参数。
 * 中间件链采用 Express 风格 (req, res, next)。
 */
export class Router {
  constructor() {
    this.routes = [];
  }

  add(method, path, handlers) {
    const { regex, keys } = compile(path);
    this.routes.push({ method: method.toUpperCase(), regex, keys, handlers });
  }

  match(method, pathname) {
    for (const route of this.routes) {
      if (route.method !== method.toUpperCase()) continue;
      const matched = route.regex.exec(pathname);
      if (!matched) continue;
      const params = {};
      route.keys.forEach((key, index) => {
        params[key] = decodeURIComponent(matched[index + 1]);
      });
      return { handlers: route.handlers, params };
    }
    return null;
  }
}

function compile(path) {
  const keys = [];
  const pattern = path
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\/:(\w+)/g, (_, key) => {
      keys.push(key);
      return '/([^/]+)';
    });
  return { regex: new RegExp(`^${pattern}/?$`), keys };
}

export async function runHandlers(req, res, handlers, index = 0) {
  if (index >= handlers.length) return;
  const next = () => runHandlers(req, res, handlers, index + 1);
  return handlers[index](req, res, next);
}
