import {
  getDefinition,
  listRecords,
  getRecord,
  createRecord,
  updateRecord,
  removeRecord
} from '../services/form.service.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireFormAction } from '../middleware/authorize.js';
import { ok, readBody } from '../utils/http.js';

export const formRoutes = [
  {
    method: 'GET',
    path: '/api/forms/:formKey',
    handlers: [
      authenticate,
      async (req, res) => {
        ok(res, getDefinition(req.params.formKey));
      }
    ]
  },
  {
    method: 'GET',
    path: '/api/forms/:formKey/data',
    handlers: [
      authenticate,
      requireFormAction('view'),
      async (req, res) => {
        ok(res, listRecords(req.params.formKey, req.user, req.query));
      }
    ]
  },
  {
    method: 'GET',
    path: '/api/forms/:formKey/data/:id',
    handlers: [
      authenticate,
      requireFormAction('view'),
      async (req, res) => {
        ok(res, getRecord(req.params.formKey, req.params.id, req.user));
      }
    ]
  },
  {
    method: 'POST',
    path: '/api/forms/:formKey/data',
    handlers: [
      authenticate,
      requireFormAction('create'),
      async (req, res) => {
        const body = await readBody(req);
        ok(res, createRecord(req.params.formKey, req.user, body), '创建成功');
      }
    ]
  },
  {
    method: 'PUT',
    path: '/api/forms/:formKey/data/:id',
    handlers: [
      authenticate,
      requireFormAction('update'),
      async (req, res) => {
        const body = await readBody(req);
        ok(res, updateRecord(req.params.formKey, req.params.id, req.user, body), '保存成功');
      }
    ]
  },
  {
    method: 'DELETE',
    path: '/api/forms/:formKey/data/:id',
    handlers: [
      authenticate,
      requireFormAction('delete'),
      async (req, res) => {
        ok(res, removeRecord(req.params.formKey, req.params.id, req.user), '删除成功');
      }
    ]
  }
];
