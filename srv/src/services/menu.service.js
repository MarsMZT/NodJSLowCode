import { getMenuDefinition } from './menu-definition.service.js';
import { hasPermission } from '../security/permissions.js';

function filterNodes(nodes, permissions) {
  const result = [];
  for (const node of nodes) {
    if (node.children && node.children.length) {
      const children = filterNodes(node.children, permissions);
      if (children.length) result.push({ ...node, children });
      continue;
    }
    if (!node.permission || hasPermission(permissions, node.permission)) {
      result.push({ ...node });
    }
  }
  return result;
}

/** 按登录用户的权限过滤模块树，运行态据此渲染导航与动态路由 */
export function getMenuTree(user) {
  return filterNodes(getMenuDefinition(), user.permissions || []);
}

export function getFirstMenuPath(nodes) {
  for (const node of nodes) {
    if (node.children && node.children.length) {
      const found = getFirstMenuPath(node.children);
      if (found) return found;
    } else if (node.path) {
      return node.path;
    }
  }
  return null;
}
