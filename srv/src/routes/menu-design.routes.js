import { getMenuDefinition, saveMenuDefinition } from '../services/menu-definition.service.js';
import { authenticate } from '../middleware/authenticate.js';
import { requirePermission } from '../middleware/authorize.js';
import { ok, readBody } from '../utils/http.js';

/** 系统框架（菜单/模块）设计接口：仅 menu:design 权限可访问 */
const designGuard = [authenticate, requirePermission('menu:design')];

export const menuDesignRoutes = [
  {
    method: 'GET',
    path: '/api/menu-definitions',
    handlers: [
      ...designGuard,
      async (req, res) => {
        ok(res, getMenuDefinition());
      }
    ]
  },
  {
    method: 'PUT',
    path: '/api/menu-definitions',
    handlers: [
      ...designGuard,
      async (req, res) => {
        const body = await readBody(req);
        ok(res, saveMenuDefinition(body), '菜单定义已保存');
      }
    ]
  }
];
