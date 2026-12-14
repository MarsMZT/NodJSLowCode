import { Router } from '../router.js';
import { authRoutes } from './auth.routes.js';
import { menuRoutes } from './menu.routes.js';
import { formRoutes } from './form.routes.js';
import { formDesignRoutes } from './form-design.routes.js';
import { menuDesignRoutes } from './menu-design.routes.js';
import { userRoutes } from './user.routes.js';

export function buildRouter() {
  const router = new Router();
  const routes = [
    ...authRoutes,
    ...menuRoutes,
    ...formRoutes,
    ...formDesignRoutes,
    ...menuDesignRoutes,
    ...userRoutes
  ];
  for (const route of routes) {
    router.add(route.method, route.path, route.handlers);
  }
  return router;
}
