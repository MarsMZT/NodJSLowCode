import crypto from 'node:crypto';

/**
 * config.setting 中敏感字段的加解密工具（AES-256-GCM）。
 *
 * 注意：演示工程将密钥派生材料写在代码中，仅用于避免配置文件出现明文密码。
 * 生产环境应将密钥放入独立的密钥管理系统或受限权限文件，并定期轮换。
 */
const KEY = crypto.scryptSync('lowcode-demo-config-key', 'lowcode-demo-config-salt', 32);
const PREFIX = 'enc:v1:';

export function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

export function encryptSecret(plainText) {
  if (plainText === undefined || plainText === null || plainText === '') return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const encrypted = Buffer.concat([
    cipher.update(String(plainText), 'utf8'),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(value) {
  if (!value) return '';
  if (!isEncrypted(value)) return String(value);
  try {
    const [ivText, tagText, dataText] = value.slice(PREFIX.length).split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(ivText, 'base64'));
    decipher.setAuthTag(Buffer.from(tagText, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataText, 'base64')),
      decipher.final()
    ]);
    return decrypted.toString('utf8');
  } catch {
    throw new Error('DB_PWD 解密失败，请检查 config.setting 中的密文或密钥是否变更');
  }
}
