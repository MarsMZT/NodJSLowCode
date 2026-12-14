import { login, getProfile } from '../services/auth.service.js';
import { authenticate } from '../middleware/authenticate.js';
import { ok, readBody } from '../utils/http.js';

export const authRoutes = [
  {
    method: 'POST',
    path: '/api/auth/login',
    handlers: [
      async (req, res) => {
        const body = await readBody(req);
        const result = await login(body.username, body.password);
        ok(res, result, '登录成功');
      }
    ]
  },
  {
    method: 'GET',
    path: '/api/auth/me',
    handlers: [
      authenticate,
      async (req, res) => {
        const user = await getProfile(req.user.id);
        ok(res, { user, permissions: user.permissions, dataScope: user.dataScope });
      }
    ]
  }
];
