import FormListView from '../views/FormListView.js';
import FormDesignView from '../views/FormDesignView.js';
import MenuDesignView from '../views/MenuDesignView.js';
import UserListView from '../views/UserListView.js';

/**
 * 模块定义中的 component 字段 -> 前端组件。
 * 后端调整模块绑定的组件键，前端即可渲染不同视图。
 */
const componentMap = {
  'form-list': FormListView,
  'form-design': FormDesignView,
  'menu-design': MenuDesignView,
  'user-list': UserListView
};

let removers = [];
let loaded = false;

export function addDynamicRoutes(router, menus) {
  if (loaded) return;
  loaded = true;

  walkLeaves(menus, (leaf) => {
    if (!leaf.path || !leaf.component) return;
    const component = componentMap[leaf.component];
    if (!component) return;

    const name = `dynamic-${leaf.key}`;
    if (router.hasRoute(name)) return;

    removers.push(
      router.addRoute('layout', {
        path: leaf.path,
        name,
        component,
        meta: {
          title: leaf.title,
          formKey: leaf.formKey,
          permission: leaf.permission
        }
      })
    );
  });
}

export function resetDynamicRoutes() {
  removers.forEach((remove) => remove());
  removers = [];
  loaded = false;
}

export function hasLeafPath(menus, path) {
  let found = false;
  walkLeaves(menus, (leaf) => {
    if (leaf.path === path) found = true;
  });
  return found;
}

function walkLeaves(nodes, callback) {
  for (const node of nodes || []) {
    if (node.children && node.children.length) {
      walkLeaves(node.children, callback);
    } else {
      callback(node);
    }
  }
}
