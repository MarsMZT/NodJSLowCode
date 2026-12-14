/**
 * 权限模型（RBAC + 数据范围）
 *
 * 权限码约定：
 *   menu:<module>                 模块菜单可见
 *   form:<formKey>:view|create|update|delete   表单级操作权限
 *   form:design                   表单定义设计权限
 *   menu:design                   系统框架/菜单设计权限
 *   *                             超级权限（仅演示用的管理员）
 *
 * 数据范围：
 *   all  -> 全部数据
 *   dept -> 本部门数据
 *   self -> 本人创建的数据
 */
export const ROLES = {
  admin: {
    name: '系统管理员',
    permissions: ['*'],
    dataScope: 'all'
  },
  buyer: {
    name: '采购专员',
    permissions: [
      'menu:purchase',
      'form:purchase_apply:view',
      'form:purchase_apply:create',
      'form:purchase_apply:update',
      'form:purchase_apply:delete',
      'form:purchase_order:view'
    ],
    dataScope: 'dept'
  },
  sales: {
    name: '销售专员',
    permissions: [
      'menu:sales',
      'form:sales_order:view',
      'form:sales_order:create',
      'form:sales_order:update',
      'form:sales_order:delete'
    ],
    dataScope: 'self'
  }
};

function matchOne(granted, required) {
  if (granted === '*') return true;
  const g = granted.split(':');
  const r = required.split(':');
  if (g.length !== r.length) return false;
  return g.every((segment, index) => segment === '*' || segment === r[index]);
}

export function hasPermission(grantedList, required) {
  if (!required) return true;
  return (grantedList || []).some((granted) => matchOne(granted, required));
}
