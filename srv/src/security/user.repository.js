import { getDb } from '../db/index.js';

const TABLE = 'Sys_User';
const LIST_COLUMNS = 'UUID, Code, Name, PWD, MobileCode, Mail, PhoneCode, Descp, CreateTime, ModiyTime, Status';
const PROFILE_COLUMNS = `${LIST_COLUMNS}, Avatar`;

/** 用户定义表（Sys_User）的数据访问层，SQL 统一使用 ? 占位符 */
export async function findByLogin(login) {
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT ${PROFILE_COLUMNS} FROM ${TABLE} WHERE Code = ? OR Name = ?`,
    [login, login]
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function findByUuid(uuid) {
  const db = await getDb();
  const { rows } = await db.query(`SELECT ${PROFILE_COLUMNS} FROM ${TABLE} WHERE UUID = ?`, [uuid]);
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function listUsers(options = {}) {
  const { keyword = '', status = null, page = 1, pageSize = 10 } = options;
  const db = await getDb();
  const conditions = [];
  const params = [];

  if (keyword) {
    conditions.push('(Code LIKE ? OR Name LIKE ? OR Mail LIKE ?)');
    const like = `%${keyword}%`;
    params.push(like, like, like);
  }
  if (status !== null && status !== undefined && status !== '') {
    conditions.push('Status = ?');
    params.push(Number(status));
  }

  const whereSql = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  const countResult = await db.query(`SELECT COUNT(1) AS total FROM ${TABLE}${whereSql}`, params);
  const total = Number(countResult.rows[0]?.total ?? 0);

  const offset = (page - 1) * pageSize;
  const sql = db.dialect === 'MYSQL'
    ? `SELECT ${PROFILE_COLUMNS} FROM ${TABLE}${whereSql} ORDER BY CreateTime DESC, Code ASC LIMIT ? OFFSET ?`
    : `SELECT ${PROFILE_COLUMNS} FROM ${TABLE}${whereSql} ORDER BY CreateTime DESC, Code ASC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`;
  const pageParams = db.dialect === 'MYSQL' ? [pageSize, offset] : [offset, pageSize];
  const { rows } = await db.query(sql, [...params, ...pageParams]);

  return { total, rows: rows.map(mapRow) };
}

export async function countUsers() {
  const db = await getDb();
  const { rows } = await db.query(`SELECT COUNT(1) AS total FROM ${TABLE}`);
  return Number(rows[0]?.total ?? 0);
}

export async function existsCode(code, excludeUuid = '') {
  const db = await getDb();
  const sql = excludeUuid
    ? `SELECT COUNT(1) AS total FROM ${TABLE} WHERE Code = ? AND UUID <> ?`
    : `SELECT COUNT(1) AS total FROM ${TABLE} WHERE Code = ?`;
  const { rows } = await db.query(sql, excludeUuid ? [code, excludeUuid] : [code]);
  return Number(rows[0]?.total ?? 0) > 0;
}

export async function existsName(name, excludeUuid = '') {
  const db = await getDb();
  const sql = excludeUuid
    ? `SELECT COUNT(1) AS total FROM ${TABLE} WHERE Name = ? AND UUID <> ?`
    : `SELECT COUNT(1) AS total FROM ${TABLE} WHERE Name = ?`;
  const { rows } = await db.query(sql, excludeUuid ? [name, excludeUuid] : [name]);
  return Number(rows[0]?.total ?? 0) > 0;
}

export async function insertUser(user) {
  const db = await getDb();
  const now = new Date();
  await db.query(
    `INSERT INTO ${TABLE}
       (UUID, Code, Name, PWD, MobileCode, Mail, PhoneCode, Descp, CreateTime, ModiyTime, Status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.uuid, user.code, user.name, user.passwordHash,
      user.mobileCode, user.mail, user.phoneCode, user.descp,
      now, now, user.status
    ]
  );
  return findByUuid(user.uuid);
}

export async function updateUser(uuid, user) {
  const db = await getDb();
  const now = new Date();
  const fields = [
    'Code = ?', 'Name = ?', 'MobileCode = ?', 'Mail = ?',
    'PhoneCode = ?', 'Descp = ?', 'Status = ?', 'ModiyTime = ?'
  ];
  const params = [
    user.code, user.name, user.mobileCode, user.mail,
    user.phoneCode, user.descp, user.status, now
  ];

  if (user.passwordHash) {
    fields.splice(3, 0, 'PWD = ?');
    params.splice(3, 0, user.passwordHash);
  }

  params.push(uuid);
  await db.query(`UPDATE ${TABLE} SET ${fields.join(', ')} WHERE UUID = ?`, params);
  return findByUuid(uuid);
}

export async function deleteUser(uuid) {
  const db = await getDb();
  const { affected } = await db.query(`DELETE FROM ${TABLE} WHERE UUID = ?`, [uuid]);
  return affected > 0;
}

/** 更新头像二进制内容（buffer 为 null 表示清除头像） */
export async function updateAvatar(uuid, buffer) {
  const db = await getDb();
  await db.query(
    `UPDATE ${TABLE} SET Avatar = ?, ModiyTime = ? WHERE UUID = ?`,
    [buffer, new Date(), uuid]
  );
}

function mapRow(row) {
  return {
    uuid: row.UUID,
    code: row.Code,
    name: row.Name,
    passwordHash: row.PWD,
    mobileCode: row.MobileCode || '',
    mail: row.Mail || '',
    phoneCode: row.PhoneCode || '',
    descp: row.Descp || '',
    createTime: formatTime(row.CreateTime),
    modifyTime: formatTime(row.ModiyTime),
    avatar: row.Avatar || null,
    status: Number(row.Status ?? 0)
  };
}

function formatTime(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (part) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
    + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
