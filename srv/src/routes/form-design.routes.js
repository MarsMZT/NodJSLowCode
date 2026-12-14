import {
  listDefinitions,
  getDefinition,
  saveDefinition
} from '../services/form-definition.service.js';
import { authenticate } from '../middleware/authenticate.js';
import { requirePermission } from '../middleware/authorize.js';
import { ok, readBody } from '../utils/http.js';

/** 表单设计（设计态）接口：仅拥有 form:design 权限的账号可访问 */
const designGuard = [authenticate, requirePermission('form:design')];

export const formDesignRoutes = [
  {
    method: 'GET',
    path: '/api/form-definitions',
    handlers: [
      ...designGuard,
      async (req, res) => {
        ok(res, listDefinitions());
      }
    ]
  },
  {
    method: 'GET',
    path: '/api/form-definitions/:formKey',
    handlers: [
      ...designGuard,
      async (req, res) => {
        ok(res, getDefinition(req.params.formKey));
      }
    ]
  },
  {
    method: 'PUT',
    path: '/api/form-definitions/:formKey',
    handlers: [
      ...designGuard,
      async (req, res) => {
        const body = await readBody(req);
        ok(res, saveDefinition(req.params.formKey, body), '表单定义已保存');
      }
    ]
  }
];
