/**
 * 分级模块树。定义结构入库后，运行态按用户权限过滤并生成导航与路由。
 * component 字段对应前端组件注册表中的键，实现“调整定义即可影响界面”。
 */
export const menuTree = [
  {
    key: 'purchase',
    title: '采购管理',
    icon: '采',
    children: [
      {
        key: 'purchase-apply',
        title: '采购申请',
        path: '/list/purchase_apply',
        component: 'form-list',
        formKey: 'purchase_apply',
        permission: 'form:purchase_apply:view'
      },
      {
        key: 'purchase-order',
        title: '采购订单',
        path: '/list/purchase_order',
        component: 'form-list',
        formKey: 'purchase_order',
        permission: 'form:purchase_order:view'
      }
    ]
  },
  {
    key: 'sales',
    title: '销售管理',
    icon: '销',
    children: [
      {
        key: 'sales-order',
        title: '销售订单',
        path: '/list/sales_order',
        component: 'form-list',
        formKey: 'sales_order',
        permission: 'form:sales_order:view'
      }
    ]
  },
  {
    key: 'system',
    title: '系统管理',
    icon: '系',
    children: [
      {
        key: 'system-menu-design',
        title: '菜单设计',
        path: '/system/menu-design',
        component: 'menu-design',
        permission: 'menu:design'
      },
      {
        key: 'system-form-design',
        title: '表单设计',
        path: '/system/form-design',
        component: 'form-design',
        permission: 'form:design'
      },
      {
        key: 'system-users',
        title: '用户管理',
        path: '/system/users',
        component: 'user-list',
        permission: 'user:list'
      }
    ]
  }
];
