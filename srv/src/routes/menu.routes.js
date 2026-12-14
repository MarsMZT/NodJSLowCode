import { getMenuTree } from '../services/menu.service.js';
import { authenticate } from '../middleware/authenticate.js';
import { ok } from '../utils/http.js';

export const menuRoutes = [
  {
    method: 'GET',
    path: '/api/menus',
    handlers: [
      authenticate,
      async (req, res) => {
        ok(res, getMenuTree(req.user));
      }
    ]
  }
];
