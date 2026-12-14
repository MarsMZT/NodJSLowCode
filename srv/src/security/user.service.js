import crypto from 'node:crypto';
import { ROLES } from './permissions.js';
import * as repository from './user.repository.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { HttpError } from '../utils/http.js';

/**
 * 用户定义表 Sys_User 没有角色字段，演示版按用户编码映射到内置角色；
 * 编码不匹配时使用最小权限角色 sales。
 */
const ROLE_BY_CODE = { admin: 'admin', buyer: 'buyer', sales: 'sales' };
const DEFAULT_ROLE = 'sales';
const STATUS_LABELS = { '1': '生效', '0': '保存', '-1': '禁用' };

/** 登录校验：Code 或 Name 均可作为登录名 */
export async function verifyCredentials(login, password) {
  if (!login || !password) {
    throw new HttpError(400, '用户名和密码不能为空');
  }
  const record = await repository.findByLogin(String(login).trim());
  if (!record || !verifyPassword(String(password), record.passwordHash)) {
    throw new HttpError(401, '用户名或密码错误');
  }
  if (Number(record.status) !== 1) {
    throw new HttpError(403, '该用户已被禁用或未生效');
  }
  return toProfile(record);
}

/** 供鉴权中间件按 UUID 读取登录用户 */
export async function getAuthUser(uuid) {
  const record = await repository.findByUuid(uuid);
  if (!record || Number(record.status) !== 1) return null;
  return toProfile(record);
}

export async function listUsers(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 10));
  const status = query.status === undefined || query.status === '' ? null : Number(query.status);
  const result = await repository.listUsers({
    keyword: String(query.keyword || '').trim(),
    status,
    page,
    pageSize
  });
  return {
    total: result.total,
    page,
    pageSize,
    rows: result.rows.map(toUserItem)
  };
}

export async function createUser(payload = {}) {
  const input = normalize(payload);
  validate(input, { requirePassword: true });

  if (await repository.existsCode(input.code)) {
    throw new HttpError(400, `用户编码已存在：${input.code}`);
  }
  if (await repository.existsName(input.name)) {
    throw new HttpError(400, `用户名称已存在：${input.name}`);
  }

  const record = await repository.insertUser({
    uuid: crypto.randomUUID(),
    code: input.code,
    name: input.name,
    passwordHash: hashPassword(input.password),
    mobileCode: input.mobileCode,
    mail: input.mail,
    phoneCode: input.phoneCode,
    descp: input.descp,
    status: input.status
  });
  if (input.avatar) {
    await repository.updateAvatar(record.uuid, parseAvatar(input.avatar));
    return toUserItem(await repository.findByUuid(record.uuid));
  }
  return toUserItem(record);
}

export async function updateUser(uuid, payload = {}) {
  const existing = await repository.findByUuid(uuid);
  if (!existing) throw new HttpError(404, '用户不存在');

  const input = normalize(payload);
  validate(input, { requirePassword: false });

  if (await repository.existsCode(input.code, uuid)) {
    throw new HttpError(400, `用户编码已存在：${input.code}`);
  }
  if (await repository.existsName(input.name, uuid)) {
    throw new HttpError(400, `用户名称已存在：${input.name}`);
  }

  let record = await repository.updateUser(uuid, {
    code: input.code,
    name: input.name,
    passwordHash: input.password ? hashPassword(input.password) : null,
    mobileCode: input.mobileCode,
    mail: input.mail,
    phoneCode: input.phoneCode,
    descp: input.descp,
    status: input.status
  });
  if (input.avatar !== undefined) {
    await repository.updateAvatar(uuid, parseAvatar(input.avatar));
    record = await repository.findByUuid(uuid);
  }
  return toUserItem(record);
}

export async function removeUser(uuid, currentUuid) {
  if (uuid === currentUuid) {
    throw new HttpError(400, '不能删除当前登录用户');
  }
  const removed = await repository.deleteUser(uuid);
  if (!removed) throw new HttpError(404, '用户不存在');
  return { id: uuid };
}

/** 首次启动且表为空时写入演示账号，保证登录可用 */
export async function ensureSeedUsers() {
  const total = await repository.countUsers();
  if (total > 0) return { seeded: 0, total };

  const seeds = [
    { code: 'admin', name: '系统管理员', password: 'admin123', descp: '信息中心' },
    { code: 'buyer', name: '采购专员', password: 'buyer123', descp: '采购部' },
    { code: 'sales', name: '销售专员', password: 'sales123', descp: '销售部' }
  ];

  for (const seed of seeds) {
    await repository.insertUser({
      uuid: crypto.randomUUID(),
      code: seed.code,
      name: seed.name,
      passwordHash: hashPassword(seed.password),
      mobileCode: '',
      mail: '',
      phoneCode: '',
      descp: seed.descp,
      status: 1
    });
  }
  return { seeded: seeds.length, total: seeds.length };
}

function toProfile(record) {
  const roleKey = resolveRole(record.code);
  const role = ROLES[roleKey];
  return {
    ...toUserItem(record),
    username: record.code,
    dept: '',
    role: roleKey,
    roleName: role.name,
    permissions: role.permissions,
    dataScope: role.dataScope
  };
}

function toUserItem(record) {
  if (!record) return null;
  const roleKey = resolveRole(record.code);
  return {
    id: record.uuid,
    uuid: record.uuid,
    code: record.code,
    name: record.name,
    mobileCode: record.mobileCode,
    mail: record.mail,
    phoneCode: record.phoneCode,
    descp: record.descp,
    status: record.status,
    statusLabel: STATUS_LABELS[String(record.status)] || String(record.status),
    avatar: toDataUrl(record.avatar),
    role: roleKey,
    roleName: ROLES[roleKey].name,
    createTime: record.createTime,
    modifyTime: record.modifyTime
  };
}

function resolveRole(code) {
  const key = String(code || '').trim().toLowerCase();
  return ROLES[ROLE_BY_CODE[key]] ? ROLE_BY_CODE[key] : DEFAULT_ROLE;
}

function normalize(payload) {
  return {
    code: String(payload.code ?? '').trim(),
    name: String(payload.name ?? '').trim(),
    password: payload.password === undefined || payload.password === null ? '' : String(payload.password),
    mobileCode: String(payload.mobileCode ?? '').trim(),
    mail: String(payload.mail ?? '').trim(),
    phoneCode: String(payload.phoneCode ?? '').trim(),
    descp: String(payload.descp ?? '').trim(),
    status: payload.status === undefined || payload.status === '' ? 0 : Number(payload.status),
    avatar: payload.avatar
  };
}

/** 将前端 Data URL 解析为二进制头像，空值表示清除 */
function parseAvatar(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  const matched = String(raw).match(/^data:image\/(png|jpe?g|gif|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!matched) {
    throw new HttpError(400, '头像格式不正确，请选择 PNG/JPG/GIF/WEBP 图片');
  }
  const buffer = Buffer.from(matched[2], 'base64');
  if (!buffer.length) throw new HttpError(400, '头像内容为空');
  if (buffer.length > 2 * 1024 * 1024) {
    throw new HttpError(400, '头像大小不能超过 2MB');
  }
  return buffer;
}

function toDataUrl(buffer) {
  if (!buffer || !buffer.length) return '';
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  return `data:${detectMime(bytes)};base64,${bytes.toString('base64')}`;
}

function detectMime(bytes) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes.slice(0, 3).toString('ascii') === 'GIF') return 'image/gif';
  if (bytes.slice(0, 4).toString('ascii') === 'RIFF' && bytes.slice(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  return 'application/octet-stream';
}

function validate(input, options) {
  const { requirePassword } = options;

  if (!input.code) throw new HttpError(400, '用户编码不能为空');
  if (!/^[A-Za-z0-9_]{2,50}$/.test(input.code)) {
    throw new HttpError(400, '用户编码只能由字母、数字、下划线组成，长度 2-50');
  }
  if (!input.name) throw new HttpError(400, '用户名称不能为空');
  if (input.name.length > 50) throw new HttpError(400, '用户名称长度不能超过 50');

  if (requirePassword && !input.password) {
    throw new HttpError(400, '密码不能为空');
  }
  if (input.password) {
    if (input.password.length <= 6) throw new HttpError(400, '密码长度必须大于 6 位');
    if (!/[a-z]/.test(input.password) || !/[A-Z]/.test(input.password) || !/\d/.test(input.password)) {
      throw new HttpError(400, '密码必须同时包含大写字母、小写字母和数字');
    }
  }

  if (input.mobileCode && !/^1[3-9]\d{9}$/.test(input.mobileCode)) {
    throw new HttpError(400, '手机号格式不正确');
  }
  if (input.mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.mail)) {
    throw new HttpError(400, '邮件地址格式不正确');
  }
  if (input.phoneCode && !/^[0-9+\-\s]{5,20}$/.test(input.phoneCode)) {
    throw new HttpError(400, '电话号码格式不正确');
  }
  if (input.descp.length > 250) throw new HttpError(400, '用户描述长度不能超过 250');
  if (![1, 0, -1].includes(input.status)) {
    throw new HttpError(400, '用户状态只能是 1（生效）、0（保存）、-1（禁用）');
  }
}
