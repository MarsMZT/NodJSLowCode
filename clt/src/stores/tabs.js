import { userStore } from './user.js';

const { reactive } = Vue;

export const tabsStore = {
  state: reactive({ list: [] }),

  add(route) {
    if (!route.meta?.title || route.path.startsWith('/login')) return;
    if (this.state.list.some((tab) => tab.path === route.path)) return;
    this.state.list.push({
      path: route.path,
      title: route.meta.title
    });
  },

  close(path, router) {
    const index = this.state.list.findIndex((tab) => tab.path === path);
    if (index < 0) return;
    this.state.list.splice(index, 1);

    if (router.currentRoute.value.path !== path) return;
    const next = this.state.list[index] || this.state.list[index - 1];
    router.push(next ? next.path : userStore.firstMenuPath() || '/login');
  },

  reset() {
    this.state.list = [];
  }
};
