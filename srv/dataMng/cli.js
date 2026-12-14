import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encryptSecret, isEncrypted } from '../src/config/secret.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTING_FILE = path.resolve(__dirname, '../src/config/config.setting');

/**
 * 兼容明文配置：DB.PWD 未加密且长度小于 20 时视为明文，
 * 加密后回写 config.setting，避免数据库密码以明文落盘。
 */
function ensureEncryptedPassword() {
  const settings = JSON.parse(fs.readFileSync(SETTING_FILE, 'utf8'));
  const password = settings.DB && settings.DB.PWD;
  if (typeof password !== 'string' || !password) return false;
  if (isEncrypted(password) || password.length >= 20) return false;

  settings.DB.PWD = encryptSecret(password);
  fs.writeFileSync(SETTING_FILE, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
  return true;
}

const [filePath, sheetName, tableName] = process.argv.slice(2);

if (!filePath) {
  console.error('用法：node dataMng/cli.js <Excel路径> [工作表名] [表名]');
  process.exit(1);
}

if (ensureEncryptedPassword()) {
  console.log('检测到 DB.PWD 为明文密码，已加密并回写 config.setting');
}

// 加密完成后再加载配置，确保连接使用最新设置
const { syncTableFromExcel } = await import('./index.js');
const { closeDb } = await import('../src/db/index.js');

try {
  const summary = await syncTableFromExcel({ filePath, sheetName, tableName });
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  console.error(`同步失败：${error.message}`);
  process.exitCode = 1;
} finally {
  await closeDb();
}
