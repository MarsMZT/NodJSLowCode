import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { menuTree as seedMenuTree } from '../data/menus.js';
import { HttpError } from '../utils/http.js';

/**
 * 系统框架定义存储（设计态）。
 * 演示版以 JSON 文件持久化菜单树，正式实现应落库到 sys_module / sys_module_leaf 等表。
 * 首次启动时以 data/menus.js 的内置菜单树初始化。
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const FILE_PATH = path.join(DATA_DIR, 'menu-tree.json');

const KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;

let cache = null;

function persist() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE_PATH, JSON.stringify(cache, null, 2), 'utf8');
}

function ensureLoaded() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(FILE_PATH, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`  [警告] 菜单定义文件读取失败，改用内置菜单：${error.message}`);
    }
    cache = structuredClone(seedMenuTree);
    persist();
  }
  return cache;
}

/** 设计态：返回完整菜单树（不过滤权限） */
export function getMenuDefinition() {
  return ensureLoaded();
}

function normalizeNodes(nodes, context) {
  if (!Array.isArray(nodes) || !nodes.length) {
    throw new HttpError(400, `${context.label}至少需要一个节点`);
  }
  return nodes.map((node) => {
    if (!node || typeof node !== 'object') {
      throw new HttpError(400, `${context.label}存在格式不正确的节点`);
    }
    if (!node.key || !KEY_PATTERN.test(node.key)) {
      throw new HttpError(400, `节点标识不合法：${node.key || '空'}（仅字母、数字、下划线、短横线，且以字母开头）`);
    }
    if (context.keys.has(node.key)) {
      throw new HttpError(400, `节点标识重复：${node.key}`);
    }
    context.keys.add(node.key);
    if (!node.title || !String(node.title).trim()) {
      throw new HttpError(400, `节点「${node.key}」缺少标题`);
    }

    const result = { key: node.key, title: String(node.title).trim() };
    if (node.icon) result.icon = String(node.icon).trim();

    if (Array.isArray(node.children)) {
      if (!node.children.length) {
        throw new HttpError(400, `分组「${result.title}」至少需要一个子节点`);
      }
      result.children = normalizeNodes(node.children, {
        ...context,
        label: `分组「${result.title}」`
      });
      return result;
    }

    if (!node.path || !String(node.path).startsWith('/')) {
      throw new HttpError(400, `页面「${result.title}」缺少有效的路由地址`);
    }
    if (context.paths.has(node.path)) {
      throw new HttpError(400, `路由地址重复：${node.path}`);
    }
    context.paths.add(node.path);
    if (!node.component) {
      throw new HttpError(400, `页面「${result.title}」缺少组件标识`);
    }
    result.path = String(node.path).trim();
    result.component = String(node.component).trim();
    if (node.formKey) result.formKey = String(node.formKey).trim();
    if (node.permission) result.permission = String(node.permission).trim();
    return result;
  });
}

/** 保存整棵菜单树（覆盖） */
export function saveMenuDefinition(payload) {
  const nodes = Array.isArray(payload) ? payload : payload?.tree;
  if (!Array.isArray(nodes) || !nodes.length) {
    throw new HttpError(400, '菜单树不能为空');
  }
  const tree = normalizeNodes(nodes, { keys: new Set(), paths: new Set(), label: '菜单树' });
  cache = tree;
  persist();
  return tree;
}
