import { api } from '../api/index.js';
import { tokenStorage } from '../api/http.js';

const { reactive: createState } = Vue;

export const userStore = {
  state: createState({
    token: tokenStorage.get(),
    profile: null,
    permissions: [],
    menus: [],
    ready: false
  }),

  async login(username, password) {
    const data = await api.login(username, password);
    tokenStorage.set(data.token);
    this.state.token = data.token;
    this.state.profile = data.user;
    this.state.permissions = data.permissions || [];
    this.state.menus = [];
    this.state.ready = false;
    return data;
  },

  async loadProfile() {
    if (!this.state.token) return null;
    const data = await api.me();
    this.state.profile = data.user;
    this.state.permissions = data.permissions || [];
    return data;
  },

  async loadMenus() {
    const menus = await api.menus();
    this.state.menus = menus;
    return menus;
  },

  hasPermission(code) {
    if (!code) return true;
    return this.state.permissions.some((granted) => permissionMatches(granted, code));
  },

  firstMenuPath() {
    return findFirstPath(this.state.menus);
  },

  findMenuPath(formKey) {
    return findFormPath(this.state.menus, formKey);
  },

  logout() {
    tokenStorage.clear();
    this.state.token = '';
    this.state.profile = null;
    this.state.permissions = [];
    this.state.menus = [];
    this.state.ready = false;
  }
};

function permissionMatches(granted, required) {
  if (granted === '*') return true;
  if (granted === required) return true;
  const g = granted.split(':');
  const r = required.split(':');
  if (g.length !== r.length) return false;
  return g.every((segment, index) => segment === '*' || segment === r[index]);
}

function findFirstPath(nodes) {
  for (const node of nodes || []) {
    if (node.children && node.children.length) {
      const found = findFirstPath(node.children);
      if (found) return found;
    } else if (node.path) {
      return node.path;
    }
  }
  return null;
}

function findFormPath(nodes, formKey) {
  for (const node of nodes || []) {
    if (node.formKey === formKey && node.path) return node.path;
    if (node.children && node.children.length) {
      const found = findFormPath(node.children, formKey);
      if (found) return found;
    }
  }
  return null;
}
