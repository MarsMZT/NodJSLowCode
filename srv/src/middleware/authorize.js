import { hasPermission } from '../security/permissions.js';
import { HttpError } from '../utils/http.js';

/** 通用权限中间件：校验指定权限码 */
export function requirePermission(code) {
  return async (req, res, next) => {
    if (!hasPermission(req.user?.permissions, code)) {
      throw new HttpError(403, `无权限访问：${code}`);
    }
    return next();
  };
}

/** 表单权限中间件：根据路由参数 formKey 动态生成权限码 */
export function requireFormAction(action) {
  return async (req, res, next) => {
    const formKey = req.params?.formKey;
    if (!formKey) throw new HttpError(400, '缺少表单标识');
    const code = `form:${formKey}:${action}`;
    if (!hasPermission(req.user?.permissions, code)) {
      throw new HttpError(403, `无权限访问：${code}`);
    }
    return next();
  };
}
