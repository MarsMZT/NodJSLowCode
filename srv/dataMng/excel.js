import path from 'node:path';
import XLSX from 'xlsx';

const NAME_HEADERS = ['字段名称', '字段名', '列名'];
const TYPE_HEADERS = ['字段类型', '类型', '数据类型'];

/**
 * 读取数据结构 Excel，返回表定义。
 * 支持的版式：
 *   行1：表名 | Sys_User
 *   行2：表用途 | 用户定义表
 *   行3：字段名称 | 字段描述 | 字段类型 | 备注
 *   行4+：字段数据
 */
export function readTableDefinition(filePath, sheetName) {
  const workbook = XLSX.readFile(filePath);
  const targetSheet = sheetName || workbook.SheetNames[0];
  const sheet = workbook.Sheets[targetSheet];
  if (!sheet) {
    throw new Error(`Excel 中不存在工作表：${targetSheet}（可选：${workbook.SheetNames.join('、')}）`);
  }

  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
  const headerIndex = matrix.findIndex((row) => {
    const cells = row.map((cell) => String(cell).trim());
    return cells.some((cell) => NAME_HEADERS.includes(cell)) && cells.some((cell) => TYPE_HEADERS.includes(cell));
  });
  if (headerIndex < 0) {
    throw new Error(`工作表 ${targetSheet} 未找到“字段名称/字段类型”表头`);
  }

  const header = matrix[headerIndex].map((cell) => String(cell).trim());
  const nameIndex = header.findIndex((cell) => NAME_HEADERS.includes(cell));
  const typeIndex = header.findIndex((cell) => TYPE_HEADERS.includes(cell));
  const descIndex = header.findIndex((cell) => ['字段描述', '描述'].includes(cell));
  const remarkIndex = header.findIndex((cell) => ['备注', '说明'].includes(cell));

  const meta = readMeta(matrix.slice(0, headerIndex));
  const columns = [];
  for (let rowIndex = headerIndex + 1; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex];
    const name = String(row[nameIndex] ?? '').trim();
    const sqlType = String(row[typeIndex] ?? '').trim();
    if (!name || !sqlType) continue;
    columns.push({
      name,
      description: descIndex >= 0 ? String(row[descIndex] ?? '').trim() : '',
      sqlType,
      remark: remarkIndex >= 0 ? String(row[remarkIndex] ?? '').trim() : ''
    });
  }

  if (!columns.length) {
    throw new Error(`工作表 ${targetSheet} 未读取到字段定义`);
  }

  return {
    sheetName: targetSheet,
    tableName: meta.tableName,
    tableDescription: meta.tableDescription,
    columns
  };
}

function readMeta(rows) {
  const meta = { tableName: '', tableDescription: '' };
  for (const row of rows) {
    const label = String(row[0] ?? '').trim();
    const value = String(row[1] ?? '').trim();
    if (!label) continue;
    if (['表名', '表名称'].includes(label)) meta.tableName = value;
    if (['表用途', '表描述', '用途'].includes(label)) meta.tableDescription = value;
  }
  return meta;
}

/** 默认以 Excel 文件名推断表名（去掉扩展名） */
export function inferTableName(filePath) {
  return path.basename(filePath, path.extname(filePath));
}
