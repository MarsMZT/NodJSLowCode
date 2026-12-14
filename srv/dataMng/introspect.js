/** 结构自省：判断表是否存在、读取现有字段类型（MSSQL / MySQL 通用） */

export async function tableExists(db, tableName) {
  const sql = db.dialect === 'MYSQL'
    ? 'SELECT 1 AS ok FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?'
    : 'SELECT 1 AS ok FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = ?';
  const { rows } = await db.query(sql, [tableName]);
  return rows.length > 0;
}

export async function listColumns(db, tableName) {
  const sql = db.dialect === 'MYSQL'
    ? `SELECT COLUMN_NAME AS name, DATA_TYPE AS dataType, CHARACTER_MAXIMUM_LENGTH AS maxLength,
              NUMERIC_PRECISION AS numPrecision, NUMERIC_SCALE AS numScale
         FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
        ORDER BY ORDINAL_POSITION`
    : `SELECT COLUMN_NAME AS name, DATA_TYPE AS dataType, CHARACTER_MAXIMUM_LENGTH AS maxLength,
              NUMERIC_PRECISION AS numPrecision, NUMERIC_SCALE AS numScale
         FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = ?
        ORDER BY ORDINAL_POSITION`;

  const { rows } = await db.query(sql, [tableName]);
  return rows.map((row) => ({
    name: row.name,
    type: formatColumnType(row)
  }));
}

function formatColumnType(row) {
  const type = String(row.dataType ?? '').toLowerCase();
  const maxLength = row.maxLength;

  if (['char', 'varchar', 'nchar', 'nvarchar', 'binary', 'varbinary'].includes(type)) {
    if (Number(maxLength) === -1) return `${type}(max)`;
    const length = Number(maxLength);
    return `${type}(${Number.isFinite(length) ? length : 255})`;
  }
  if (['decimal', 'numeric'].includes(type)) {
    return `${type}(${row.numPrecision ?? 18},${row.numScale ?? 0})`;
  }
  return type;
}
