import path from 'node:path';
import { getDb } from '../src/db/index.js';
import { readTableDefinition } from './excel.js';
import { buildColumnDefinition, isUniqueIdentifier, normalizeType, quoteIdentifier } from './dialect.js';
import { listColumns, tableExists } from './introspect.js';

/**
 * 根据数据结构 Excel 同步数据库表结构。
 * - 表不存在：按定义创建（首列自动作为主键）
 * - 表已存在：新增缺失字段、修改类型不一致字段、删除 Excel 中不存在的字段
 *
 * @param {object} options
 * @param {string} options.filePath Excel 文件路径
 * @param {string} [options.sheetName] 工作表名称，缺省取第一个工作表
 * @param {string} [options.tableName] 目标表名，缺省取 Excel 中的“表名”行
 * @param {boolean} [options.dropExtraColumns=true] 是否删除数据库中多出的字段
 */
export async function syncTableFromExcel(options = {}) {
  const { filePath, sheetName, tableName, dropExtraColumns = true } = options;
  if (!filePath) {
    throw new Error('缺少 Excel 文件路径（filePath）');
  }

  const definition = readTableDefinition(path.resolve(filePath), sheetName);
  const targetTable = String(tableName || definition.tableName || '').trim();
  if (!targetTable) {
    throw new Error('未能确定表名：请在 Excel“表名”行填写，或通过 tableName 参数传入');
  }

  const db = await getDb();
  const quotedTable = quoteIdentifier(targetTable, db.dialect);
  const primaryColumn = pickPrimaryColumn(definition.columns);

  const summary = {
    table: targetTable,
    dialect: db.dialect,
    created: false,
    added: [],
    modified: [],
    dropped: [],
    unchanged: []
  };

  if (!(await tableExists(db, targetTable))) {
    const columnSql = definition.columns.map((column) =>
      buildColumnDefinition(column, db.dialect, { primary: column.name === primaryColumn.name })
    );
    const primarySql = `CONSTRAINT ${quoteIdentifier(`PK_${targetTable}`, db.dialect)} PRIMARY KEY (${quoteIdentifier(primaryColumn.name, db.dialect)})`;
    await db.query(`CREATE TABLE ${quotedTable} (\n  ${columnSql.join(',\n  ')},\n  ${primarySql}\n)`);
    summary.created = true;
    summary.added = definition.columns.map((column) => column.name);
    return summary;
  }

  const existingColumns = new Map(
    (await listColumns(db, targetTable)).map((column) => [column.name.toLowerCase(), column])
  );

  for (const column of definition.columns) {
    const expectedType = normalizeType(column.sqlType, db.dialect);
    const key = column.name.toLowerCase();
    const current = existingColumns.get(key);

    if (!current) {
      const columnSql = buildColumnDefinition(column, db.dialect);
      if (db.dialect === 'MYSQL') {
        await db.query(`ALTER TABLE ${quotedTable} ADD COLUMN ${columnSql}`);
      } else {
        await db.query(`ALTER TABLE ${quotedTable} ADD ${columnSql}`);
      }
      summary.added.push(column.name);
      continue;
    }

    existingColumns.delete(key);

    if (current.type !== expectedType) {
      const definitionSql = buildColumnDefinition(column, db.dialect);
      if (db.dialect === 'MYSQL') {
        await db.query(`ALTER TABLE ${quotedTable} MODIFY COLUMN ${definitionSql}`);
      } else {
        await db.query(`ALTER TABLE ${quotedTable} ALTER COLUMN ${definitionSql}`);
      }
      summary.modified.push({ column: column.name, from: current.type, to: expectedType });
      continue;
    }

    summary.unchanged.push(column.name);
  }

  if (dropExtraColumns) {
    for (const column of existingColumns.values()) {
      await db.query(`ALTER TABLE ${quotedTable} DROP COLUMN ${quoteIdentifier(column.name, db.dialect)}`);
      summary.dropped.push(column.name);
    }
  }

  return summary;
}

function pickPrimaryColumn(columns) {
  const uuidColumn = columns.find((column) => isUniqueIdentifier(column.sqlType));
  return uuidColumn || columns[0];
}
