import { config } from '../config/index.js';
import { getAuthUser } from '../security/user.service.js';
import { verifyToken } from '../utils/jwt.js';
import { HttpError } from '../utils/http.js';

/** 登录校验中间件：解析 Bearer Token，注入 req.user */
export async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = verifyToken(token, config.JWT_SECRET);
  if (!payload) throw new HttpError(401, '未登录或登录已过期');

  const user = await getAuthUser(payload.sub);
  if (!user) throw new HttpError(401, '用户不存在或已被禁用');

  req.user = {
    id: user.id,
    username: user.username,
    name: user.name,
    dept: user.dept,
    role: user.role,
    roleName: user.roleName,
    permissions: user.permissions,
    dataScope: user.dataScope
  };
  return next();
}
