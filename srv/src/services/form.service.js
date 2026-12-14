import { seedRecords } from '../data/forms.js';
import { hasPermission } from '../security/permissions.js';
import { getDefinition } from './form-definition.service.js';
import { HttpError } from '../utils/http.js';

/** 演示用内存数据；正式实现替换为 Knex + 动态表访问 */
const store = structuredClone(seedRecords);
const sequence = {};

function assertPermission(user, formKey, action) {
  if (!hasPermission(user.permissions, `form:${formKey}:${action}`)) {
    throw new HttpError(403, `无权限执行操作：${action}`);
  }
}

export { getDefinition };

function canAccessRecord(user, record) {
  if (user.dataScope === 'all') return true;
  if (user.dataScope === 'dept') return record.dept === user.dept;
  return record.createdBy === user.username;
}

function assertRecordAccess(user, record) {
  if (!canAccessRecord(user, record)) {
    throw new HttpError(403, '无权访问该数据');
  }
}

function validateRequired(definition, data) {
  for (const field of definition.fields) {
    if (!field.required || field.readonly) continue;
    const value = data[field.key];
    if (value === undefined || value === null || String(value).trim() === '') {
      throw new HttpError(400, `${field.label}不能为空`);
    }
  }
}

function nextDocNo(definition) {
  const { prefix, seqLength } = definition.numberRule;
  const now = new Date();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const datePrefix = `${prefix}${date}`;
  const key = `${definition.formKey}-${date}`;

  // 扫描已有单据，避免重启或多次创建后单号重复
  const max = (store[definition.formKey] || [])
    .map((record) => record.doc_no)
    .filter((docNo) => typeof docNo === 'string' && docNo.startsWith(datePrefix))
    .reduce((acc, docNo) => Math.max(acc, Number(docNo.slice(datePrefix.length)) || 0), 0);

  const seq = Math.max(max, sequence[key] || 0) + 1;
  sequence[key] = seq;
  return `${datePrefix}${String(seq).padStart(seqLength, '0')}`;
}

function applyDefaults(definition) {
  const data = {};
  for (const field of definition.fields) {
    if (field.defaultValue !== undefined) data[field.key] = field.defaultValue;
  }
  return data;
}

export function listRecords(formKey, user, query = {}) {
  assertPermission(user, formKey, 'view');
  const definition = getDefinition(formKey);
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(query.pageSize) || 10));

  const rows = (store[formKey] || []).filter((record) => canAccessRecord(user, record));
  return {
    definition,
    total: rows.length,
    page,
    pageSize,
    rows: rows.slice((page - 1) * pageSize, page * pageSize)
  };
}

export function getRecord(formKey, id, user) {
  assertPermission(user, formKey, 'view');
  const record = (store[formKey] || []).find((item) => item.id === id);
  if (!record) throw new HttpError(404, '单据不存在');
  assertRecordAccess(user, record);
  return { definition: getDefinition(formKey), record };
}

export function createRecord(formKey, user, payload = {}) {
  assertPermission(user, formKey, 'create');
  const definition = getDefinition(formKey);
  const data = { ...payload };
  validateRequired(definition, data);

  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const record = {
    ...applyDefaults(definition),
    ...data,
    id: `${formKey}-${Date.now()}`,
    doc_no: data.doc_no || nextDocNo(definition),
    createdBy: user.username,
    createdAt: now,
    updatedAt: now,
    dept: data.dept || user.dept
  };
  store[formKey].unshift(record);
  return { definition, record };
}

export function updateRecord(formKey, id, user, payload = {}) {
  assertPermission(user, formKey, 'update');
  const definition = getDefinition(formKey);
  const record = (store[formKey] || []).find((item) => item.id === id);
  if (!record) throw new HttpError(404, '单据不存在');
  assertRecordAccess(user, record);

  const merged = { ...record, ...payload };
  validateRequired(definition, merged);
  Object.assign(record, payload, {
    updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ')
  });
  return { definition, record };
}

export function removeRecord(formKey, id, user) {
  assertPermission(user, formKey, 'delete');
  const records = store[formKey] || [];
  const index = records.findIndex((item) => item.id === id);
  if (index < 0) throw new HttpError(404, '单据不存在');
  assertRecordAccess(user, records[index]);
  records.splice(index, 1);
  return { id };
}
