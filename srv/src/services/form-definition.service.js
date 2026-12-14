import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formDefinitions } from '../data/forms.js';
import { HttpError } from '../utils/http.js';

/**
 * 表单定义存储（设计态）。
 * 演示版使用 JSON 文件持久化，正式实现应替换为 sys_form / sys_form_field 表并支持版本发布。
 * 首次启动时以 data/forms.js 中的内置定义初始化。
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const FILE_PATH = path.join(DATA_DIR, 'form-definitions.json');

const FIELD_TYPES = ['text', 'number', 'date', 'select', 'textarea'];
const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

let cache = null;

function ensureLoaded() {
  if (cache) return cache;
  try {
    const raw = fs.readFileSync(FILE_PATH, 'utf8');
    cache = JSON.parse(raw);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`  [警告] 表单定义文件读取失败，改用内置定义：${error.message}`);
    }
    cache = structuredClone(formDefinitions);
    persist();
  }
  return cache;
}

function persist() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE_PATH, JSON.stringify(cache, null, 2), 'utf8');
}

/** 定义摘要列表，供设计器选择表单 */
export function listDefinitions() {
  const store = ensureLoaded();
  return Object.values(store).map((definition) => ({
    formKey: definition.formKey,
    title: definition.title,
    fieldCount: Array.isArray(definition.fields) ? definition.fields.length : 0,
    updatedAt: definition.updatedAt || ''
  }));
}

export function getDefinition(formKey) {
  const definition = ensureLoaded()[formKey];
  if (!definition) throw new HttpError(404, '表单定义不存在');
  return definition;
}

function validateField(field, index) {
  const position = `第 ${index + 1} 个字段`;
  if (!field || typeof field !== 'object') throw new HttpError(400, `${position}格式不正确`);
  if (!field.key || !KEY_PATTERN.test(field.key)) {
    throw new HttpError(400, `${position}的字段名只能包含字母、数字、下划线，且不能以数字开头`);
  }
  if (!field.label || !String(field.label).trim()) {
    throw new HttpError(400, `${position}缺少显示名称`);
  }
  if (!FIELD_TYPES.includes(field.type)) {
    throw new HttpError(400, `${position}的控件类型不支持：${field.type}`);
  }
  if (field.type === 'select') {
    const options = (field.options || []).filter((option) => option && String(option.value).trim() !== '');
    if (!options.length) throw new HttpError(400, `${position}为下拉框，至少需要一个选项`);
    const values = options.map((option) => String(option.value));
    if (new Set(values).size !== values.length) {
      throw new HttpError(400, `${position}的选项值存在重复`);
    }
  }
}

function normalizeDefinition(formKey, payload) {
  if (!payload || typeof payload !== 'object') throw new HttpError(400, '表单定义不能为空');
  if (!payload.title || !String(payload.title).trim()) throw new HttpError(400, '表单名称不能为空');
  if (!Array.isArray(payload.fields) || !payload.fields.length) {
    throw new HttpError(400, '表单至少需要一个字段');
  }

  const seen = new Set();
  payload.fields.forEach((field, index) => {
    validateField(field, index);
    if (seen.has(field.key)) throw new HttpError(400, `字段名重复：${field.key}`);
    seen.add(field.key);
  });

  const prefix = String(payload.numberRule?.prefix || '').trim();
  if (!prefix) throw new HttpError(400, '单号前缀不能为空');
  const seqLength = Number(payload.numberRule?.seqLength) || 4;

  const fields = payload.fields.map((field) => {
    const next = {
      key: field.key,
      label: String(field.label).trim(),
      type: field.type,
      span: Math.min(24, Math.max(4, Number(field.span) || 8))
    };
    if (field.required) next.required = true;
    if (field.readonly) next.readonly = true;
    if (field.hidden) next.hidden = true;
    if (field.defaultValue !== undefined && field.defaultValue !== '') {
      next.defaultValue = field.defaultValue;
    }
    if (field.hint) next.hint = String(field.hint).trim();
    if (field.type === 'select') {
      next.options = (field.options || [])
        .filter((option) => option && String(option.value).trim() !== '')
        .map((option) => ({
          value: String(option.value).trim(),
          label: String(option.label || option.value).trim()
        }));
    }
    return next;
  });

  const store = ensureLoaded();
  const existing = store[formKey] || {};
  return {
    formKey,
    formUuid: existing.formUuid || `form-${Date.now()}`,
    title: String(payload.title).trim(),
    numberRule: { prefix, seqLength: Math.min(12, Math.max(1, seqLength)) },
    actions: existing.actions || ['view', 'create', 'update', 'delete'],
    fields,
    updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ')
  };
}

/** 保存（覆盖）指定表单定义 */
export function saveDefinition(formKey, payload) {
  if (!formKey || !KEY_PATTERN.test(formKey)) {
    throw new HttpError(400, '表单标识不合法');
  }
  const store = ensureLoaded();
  if (!store[formKey]) throw new HttpError(404, '表单定义不存在');
  const definition = normalizeDefinition(formKey, payload);
  store[formKey] = definition;
  persist();
  return definition;
}
