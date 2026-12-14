import {
  createUser,
  listUsers,
  removeUser,
  updateUser
} from '../security/user.service.js';
import { authenticate } from '../middleware/authenticate.js';
import { requirePermission } from '../middleware/authorize.js';
import { ok, readBody } from '../utils/http.js';

export const userRoutes = [
  {
    method: 'GET',
    path: '/api/users',
    handlers: [
      authenticate,
      requirePermission('user:list'),
      async (req, res) => {
        ok(res, await listUsers(req.query));
      }
    ]
  },
  {
    method: 'POST',
    path: '/api/users',
    handlers: [
      authenticate,
      requirePermission('user:create'),
      async (req, res) => {
        const body = await readBody(req, 6 * 1024 * 1024);
        ok(res, await createUser(body), '创建成功');
      }
    ]
  },
  {
    method: 'PUT',
    path: '/api/users/:id',
    handlers: [
      authenticate,
      requirePermission('user:update'),
      async (req, res) => {
        const body = await readBody(req, 6 * 1024 * 1024);
        ok(res, await updateUser(req.params.id, body), '保存成功');
      }
    ]
  },
  {
    method: 'DELETE',
    path: '/api/users/:id',
    handlers: [
      authenticate,
      requirePermission('user:delete'),
      async (req, res) => {
        ok(res, await removeUser(req.params.id, req.user.id), '删除成功');
      }
    ]
  }
];
