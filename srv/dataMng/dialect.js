/**
 * SQL 方言适配：把 Excel 中的类型描述转换为 MSSQL / MySQL 可执行类型，
 * 并负责标识符引用。支持两种数据库共用同一份字段定义。
 */

// Excel 中常见的拼写偏差
const TYPE_ALIASES = {
  vachar: 'varchar',
  nvachar: 'nvarchar',
  ncharvar: 'nvarchar'
};

const SUPPORTED = new Set([
  'int', 'bigint', 'smallint', 'tinyint', 'bit',
  'decimal', 'numeric', 'money', 'real', 'float', 'double',
  'date', 'time', 'datetime', 'datetime2',
  'char', 'varchar', 'nchar', 'nvarchar', 'text', 'ntext',
  'binary', 'varbinary', 'image', 'blob',
  'uniqueidentifier'
]);

export function parseSqlType(raw) {
  const text = String(raw ?? '').trim().replace(/^\[([^\]]+)\]/, '$1').trim();
  const matched = text.match(/^([A-Za-z]+)\s*(?:\(\s*([^)]*)\s*\))?$/);
  if (!matched) {
    throw new Error(`无法识别的字段类型：${raw}`);
  }
  let base = matched[1].toLowerCase();
  base = TYPE_ALIASES[base] || base;
  if (!SUPPORTED.has(base)) {
    throw new Error(`暂不支持的字段类型：${raw}`);
  }
  const args = matched[2]
    ? matched[2].split(',').map((item) => item.trim().toLowerCase()).filter(Boolean)
    : [];
  return { base, args };
}

export function isUniqueIdentifier(raw) {
  return parseSqlType(raw).base === 'uniqueidentifier';
}

/** 归一化为当前数据库的类型字符串，用于建表以及和现有表结构比对 */
export function normalizeType(raw, dialect) {
  const { base, args } = parseSqlType(raw);
  if (dialect === 'MYSQL') {
    switch (base) {
      case 'uniqueidentifier': return 'char(36)';
      case 'nvarchar': return `varchar(${args[0] || 255})`;
      case 'nchar': return `char(${args[0] || 1})`;
      case 'ntext': return 'text';
      case 'datetime2': return 'datetime';
      case 'bit': return 'tinyint';
      case 'money': return 'decimal(19,4)';
      case 'image': return 'longblob';
      case 'varbinary': return args[0] === 'max' ? 'longblob' : `varbinary(${args[0] || 255})`;
      default: return withArgs(base, args);
    }
  }
  switch (base) {
    case 'uniqueidentifier': return 'uniqueidentifier';
    case 'nvarchar': return `nvarchar(${args[0] || 255})`;
    case 'nchar': return `nchar(${args[0] || 1})`;
    case 'ntext': return 'ntext';
    case 'varbinary': return args[0] === 'max' ? 'varbinary(max)' : `varbinary(${args[0] || 255})`;
    case 'image': return 'image';
    case 'blob': return 'varbinary(max)';
    default: return withArgs(base, args);
  }
}

export function quoteIdentifier(name, dialect) {
  if (dialect === 'MYSQL') {
    return `\`${String(name).replace(/`/g, '``')}\``;
  }
  return `[${String(name).replace(/]/g, ']]')}]`;
}

export function buildColumnDefinition(column, dialect, options = {}) {
  const { primary = false } = options;
  const type = normalizeType(column.sqlType, dialect);
  const nullability = primary ? 'NOT NULL' : 'NULL';
  return `${quoteIdentifier(column.name, dialect)} ${type} ${nullability}`;
}

function withArgs(base, args) {
  return args.length ? `${base}(${args.join(',')})` : base;
}
