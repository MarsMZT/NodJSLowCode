import { config } from '../config/index.js';

let adapterPromise = null;

/** 按 config.setting 的 DB.TYPE 创建连接池适配器（MSSQL / MYSQL） */
export function getDb() {
  if (!adapterPromise) {
    adapterPromise = createAdapter().catch((error) => {
      adapterPromise = null;
      throw error;
    });
  }
  return adapterPromise;
}

export async function closeDb() {
  if (!adapterPromise) return;
  const adapter = await adapterPromise.catch(() => null);
  adapterPromise = null;
  if (adapter) await adapter.close();
}

async function createAdapter() {
  return config.DB.TYPE === 'MYSQL' ? createMysqlAdapter() : createMssqlAdapter();
}

async function createMssqlAdapter() {
  const mssql = (await import('mssql')).default;
  const pool = await new mssql.ConnectionPool({
    server: config.DB.SERVER,
    database: config.DB.NAME,
    user: config.DB.USER,
    password: config.DB.PWD,
    options: { encrypt: false, trustServerCertificate: true },
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 }
  }).connect();

  return {
    dialect: 'MSSQL',
    async query(sql, params = []) {
      const request = pool.request();
      params.forEach((value, index) => {
        if (Buffer.isBuffer(value)) {
          request.input(`p${index}`, mssql.VarBinary(mssql.MAX), value);
        } else {
          request.input(`p${index}`, value);
        }
      });
      const result = await request.query(toMssqlParams(sql));
      return {
        rows: result.recordset || [],
        affected: result.rowsAffected?.[0] ?? 0
      };
    },
    async close() {
      await pool.close();
    }
  };
}

async function createMysqlAdapter() {
  const mysql = (await import('mysql2/promise')).default;
  const pool = mysql.createPool({
    host: config.DB.SERVER,
    port: 3306,
    user: config.DB.USER,
    password: config.DB.PWD,
    database: config.DB.NAME,
    waitForConnections: true,
    connectionLimit: 10,
    allowPublicKeyRetrieval: true
  });

  return {
    dialect: 'MYSQL',
    async query(sql, params = []) {
      const [result] = await pool.query(sql, params);
      if (Array.isArray(result)) {
        return { rows: result, affected: result.length };
      }
      return { rows: [], affected: result.affectedRows ?? 0 };
    },
    async close() {
      await pool.end();
    }
  };
}

/** 统一使用 ? 占位符，MSSQL 侧转换为 @p0、@p1 ... */
function toMssqlParams(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `@p${index++}`);
}
