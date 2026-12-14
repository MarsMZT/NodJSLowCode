import { userStore } from '../stores/user.js';
import { tabsStore } from '../stores/tabs.js';
import { addDynamicRoutes, resetDynamicRoutes, hasLeafPath } from './dynamic.js';

export function setupRouterGuard(router) {
  router.beforeEach(async (to) => {
    if (to.meta.public) {
      if (to.path === '/login' && userStore.state.token) {
        return userStore.firstMenuPath() || '/';
      }
      return true;
    }

    if (!userStore.state.token) {
      return { path: '/login', query: { redirect: to.fullPath } };
    }

    try {
      if (!userStore.state.profile) {
        await userStore.loadProfile();
      }
      if (!userStore.state.ready) {
        await userStore.loadMenus();
        addDynamicRoutes(router, userStore.state.menus);
        userStore.state.ready = true;
      }

      if (to.path === '/') {
        return userStore.firstMenuPath() || '/forbidden';
      }

      if (to.meta.permission && !userStore.hasPermission(to.meta.permission)) {
        return '/forbidden';
      }

      // 首次进入动态路由时，路由尚未注册，会先匹配到 404；注册后重新解析
      if (to.name === 'not-found' && hasLeafPath(userStore.state.menus, to.path)) {
        return { path: to.path, replace: true };
      }

      return true;
    } catch (error) {
      userStore.logout();
      tabsStore.reset();
      resetDynamicRoutes();
      return {
        path: '/login',
        query: { redirect: to.fullPath, message: error.message }
      };
    }
  });
}
