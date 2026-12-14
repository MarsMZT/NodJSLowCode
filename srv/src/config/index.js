import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decryptSecret } from './secret.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTING_FILE = path.join(__dirname, 'config.setting');

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTING_FILE, 'utf8'));
  } catch (error) {
    throw new Error(`读取配置失败（${SETTING_FILE}）：${error.message}`);
  }
}

function resolveClientDir(value) {
  if (!value) return path.resolve(__dirname, '../../../clt');
  return path.isAbsolute(value) ? value : path.resolve(__dirname, value);
}

function deepFreeze(target) {
  Object.getOwnPropertyNames(target).forEach((key) => {
    const value = target[key];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  });
  return Object.freeze(target);
}

const settings = readSettings();
const db = settings.DB || {};
const dbType = String(db.TYPE || 'MSSQL').toUpperCase();

if (!['MSSQL', 'MYSQL'].includes(dbType)) {
  throw new Error(`DB.TYPE 配置无效：${db.TYPE}，可选值为 MSSQL 或 MYSQL`);
}

export const config = deepFreeze({
  PORT: Number(process.env.PORT || settings.PORT || 3000),
  JWT_SECRET: settings.JWT_SECRET || 'lowcode-demo-secret-please-change',
  TOKEN_TTL_SECONDS: Number(settings.TOKEN_TTL_SECONDS || 8 * 3600),
  CLIENT_DIR: resolveClientDir(settings.CLIENT_DIR),
  DB: {
    TYPE: dbType,
    SERVER: db.SERVER || '127.0.0.1',
    NAME: db.NAME || '',
    USER: db.USER || '',
    PWD: decryptSecret(db.PWD)
  }
});
