import { api } from '../api/index.js';
import { userStore } from '../stores/user.js';
import { resetDynamicRoutes } from '../router/dynamic.js';

const { ref, computed, onActivated } = Vue;
const { useRouter } = VueRouter;

const COMPONENT_OPTIONS = [
  { value: 'form-list', label: '表单列表' },
  { value: 'form-design', label: '表单设计' },
  { value: 'menu-design', label: '菜单设计' },
  { value: 'user-list', label: '用户管理' }
];

/** 递归树节点组件：渲染菜单层级并提供上移/下移/加子级/加同级/删除操作 */
const MenuTreeNode = {
  name: 'MenuTreeNode',
  props: {
    nodes: { type: Array, default: () => [] },
    selectedKey: { type: String, default: '' }
  },
  emits: ['select', 'action'],
  setup(props) {
    const openKeys = ref(
      (props.nodes || [])
        .filter((node) => Array.isArray(node.children))
        .map((node) => node.key)
    );

    function toggle(key) {
      openKeys.value = openKeys.value.includes(key)
        ? openKeys.value.filter((item) => item !== key)
        : [...openKeys.value, key];
    }

    return { openKeys, toggle };
  },
  template: `
    <ul class="menu-tree">
      <li v-for="node in nodes" :key="node.key">
        <div
          class="menu-tree-row"
          :class="{ active: selectedKey === node.key }"
          @click="$emit('select', node)"
        >
          <span v-if="node.children" class="tree-caret" @click.stop="toggle(node.key)">
            {{ openKeys.includes(node.key) ? '▾' : '▸' }}
          </span>
          <span v-else class="tree-caret placeholder">·</span>
          <span class="tree-title">{{ node.title }}</span>
          <span class="tree-meta">{{ node.children ? '分组' : node.path }}</span>
          <span class="tree-ops" @click.stop>
            <button class="link" title="上移" @click="$emit('action', { type: 'up', node })">↑</button>
            <button class="link" title="下移" @click="$emit('action', { type: 'down', node })">↓</button>
            <button class="link" title="添加子节点" @click="$emit('action', { type: 'child', node })">+子</button>
            <button
              v-if="node.children"
              class="link"
              title="添加子分组"
              @click="$emit('action', { type: 'group', node })"
            >+组</button>
            <button class="link" title="添加同级节点" @click="$emit('action', { type: 'sibling', node })">+同级</button>
            <button class="link danger" @click="$emit('action', { type: 'remove', node })">删除</button>
          </span>
        </div>
        <MenuTreeNode
          v-if="node.children && openKeys.includes(node.key)"
          :nodes="node.children"
          :selected-key="selectedKey"
          @select="$emit('select', $event)"
          @action="$emit('action', $event)"
        />
      </li>
    </ul>
  `
};

MenuTreeNode.components = { MenuTreeNode };

/**
 * 系统框架定义（菜单设计）。
 * 左侧维护模块树，右侧配置节点属性；保存后重新加载菜单并重建动态路由。
 */
export default {
  name: 'MenuDesignView',
  components: { MenuTreeNode },
  setup() {
    const router = useRouter();
    const tree = ref([]);
    const original = ref('');
    const selectedKey = ref('');
    const forms = ref([]);
    const loading = ref(false);
    const saving = ref(false);
    const error = ref('');
    const message = ref('');
    const loaded = ref(false);

    const selected = computed(() => findNode(tree.value, selectedKey.value));
    const isGroup = computed(() => Array.isArray(selected.value?.children));
    const dirty = computed(() => JSON.stringify(tree.value) !== original.value);

    function walk(nodes, callback) {
      for (const node of nodes || []) {
        callback(node);
        if (node.children) walk(node.children, callback);
      }
    }

    function findNode(nodes, key) {
      for (const node of nodes || []) {
        if (node.key === key) return node;
        if (node.children) {
          const found = findNode(node.children, key);
          if (found) return found;
        }
      }
      return null;
    }

    function findLocation(nodes, key, parent = null) {
      for (let index = 0; index < (nodes || []).length; index += 1) {
        const node = nodes[index];
        if (node.key === key) return { list: nodes, index, parent };
        if (node.children) {
          const found = findLocation(node.children, key, node);
          if (found) return found;
        }
      }
      return null;
    }

    function nextKey(prefix) {
      const keys = new Set();
      walk(tree.value, (node) => keys.add(node.key));
      let seq = 1;
      while (keys.has(`${prefix}_${seq}`)) seq += 1;
      return `${prefix}_${seq}`;
    }

    function newLeaf() {
      return {
        key: nextKey('page'),
        title: '新页面',
        path: '',
        component: 'form-list',
        formKey: '',
        permission: ''
      };
    }

    function newGroup(title = '新分组') {
      return { key: nextKey('group'), title, icon: '组', children: [newLeaf()] };
    }

    function newModule() {
      return { key: nextKey('module'), title: '新模块', icon: '新', children: [newLeaf()] };
    }

    async function load() {
      if (loaded.value) return;
      loaded.value = true;
      loading.value = true;
      error.value = '';
      try {
        const [definition, definitions] = await Promise.all([
          api.menuDefinition(),
          api.definitions().catch(() => [])
        ]);
        tree.value = definition;
        original.value = JSON.stringify(tree.value);
        forms.value = definitions;
        selectedKey.value = tree.value[0]?.key || '';
      } catch (err) {
        error.value = err.message;
      } finally {
        loading.value = false;
      }
    }

    function selectNode(node) {
      selectedKey.value = node.key;
    }

    function addModule() {
      const node = newModule();
      tree.value.push(node);
      selectedKey.value = node.key;
    }

    function handleAction({ type, node }) {
      const location = findLocation(tree.value, node.key);
      if (!location) return;

      if (type === 'up' && location.index > 0) {
        location.list.splice(location.index, 1);
        location.list.splice(location.index - 1, 0, node);
        return;
      }
      if (type === 'down' && location.index < location.list.length - 1) {
        location.list.splice(location.index, 1);
        location.list.splice(location.index + 1, 0, node);
        return;
      }
      if (type === 'child') {
        addChild(node);
        return;
      }
      if (type === 'group') {
        if (!node.children) return;
        const group = newGroup();
        node.children.push(group);
        selectedKey.value = group.key;
        return;
      }
      if (type === 'sibling') {
        const sibling = location.parent ? newLeaf() : newModule();
        location.list.splice(location.index + 1, 0, sibling);
        selectedKey.value = sibling.key;
        return;
      }
      if (type === 'remove') {
        removeNode(location, node);
      }
    }

    function addChild(node) {
      if (!node.children) {
        if (!window.confirm(`「${node.title}」当前是页面节点，添加子级后将变为分组并清除路由配置，确定继续吗？`)) {
          return;
        }
        node.children = [newLeaf()];
        delete node.path;
        delete node.component;
        delete node.formKey;
        delete node.permission;
      } else {
        node.children.push(newLeaf());
      }
      selectedKey.value = node.children[node.children.length - 1].key;
    }

    function removeNode(location, node) {
      if (location.parent && location.parent.children.length <= 1) {
        error.value = `分组「${location.parent.title}」至少需要一个子节点，请先删除整个分组`;
        return;
      }
      const label = node.children ? `模块/分组「${node.title}」及其子节点` : `页面「${node.title}」`;
      if (!window.confirm(`确定删除${label}吗？`)) return;
      location.list.splice(location.index, 1);
      if (selectedKey.value === node.key) {
        selectedKey.value = location.list[Math.min(location.index, location.list.length - 1)]?.key || '';
      }
    }

    function onFormKeyChange() {
      const node = selected.value;
      if (!node || !node.formKey) return;
      if (!node.path) node.path = `/list/${node.formKey}`;
      if (!node.permission) node.permission = `form:${node.formKey}:view`;
    }

    function validate() {
      const keys = new Set();
      const paths = new Set();
      let invalid = '';
      const visit = (nodes, label) => {
        if (!nodes || !nodes.length) {
          invalid = invalid || `${label}至少需要一个节点`;
          return;
        }
        for (const node of nodes) {
          if (invalid) return;
          if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(node.key || '')) {
            invalid = `节点标识不合法：${node.key || '空'}`;
            return;
          }
          if (keys.has(node.key)) {
            invalid = `节点标识重复：${node.key}`;
            return;
          }
          keys.add(node.key);
          if (!node.title || !node.title.trim()) {
            invalid = `节点「${node.key}」缺少标题`;
            return;
          }
          if (Array.isArray(node.children)) {
            visit(node.children, `分组「${node.title}」`);
            continue;
          }
          if (!node.path || !String(node.path).startsWith('/')) {
            invalid = `页面「${node.title}」缺少有效的路由地址`;
            return;
          }
          if (paths.has(node.path)) {
            invalid = `路由地址重复：${node.path}`;
            return;
          }
          paths.add(node.path);
          if (!node.component) {
            invalid = `页面「${node.title}」缺少组件标识`;
            return;
          }
        }
      };
      visit(tree.value, '菜单树');
      return invalid;
    }

    async function save() {
      const invalid = validate();
      if (invalid) {
        error.value = invalid;
        message.value = '';
        return;
      }
      saving.value = true;
      error.value = '';
      message.value = '';
      try {
        const data = await api.saveMenuDefinition(tree.value);
        tree.value = data;
        original.value = JSON.stringify(tree.value);
        await userStore.loadMenus();
        resetDynamicRoutes();
        userStore.state.ready = false;
        message.value = '保存成功，导航与动态路由已更新';
      } catch (err) {
        error.value = err.message;
      } finally {
        saving.value = false;
      }
    }

    async function reset() {
      if (dirty.value && !window.confirm('确定放弃当前修改并重新加载吗？')) return;
      loading.value = true;
      error.value = '';
      message.value = '';
      try {
        const data = await api.menuDefinition();
        tree.value = data;
        original.value = JSON.stringify(tree.value);
        selectedKey.value = tree.value[0]?.key || '';
      } catch (err) {
        error.value = err.message;
      } finally {
        loading.value = false;
      }
    }

    function backToRuntime() {
      router.push(userStore.firstMenuPath() || '/forbidden');
    }

    onActivated(load);

    return {
      tree,
      selected,
      selectedKey,
      isGroup,
      dirty,
      forms,
      loading,
      saving,
      error,
      message,
      componentOptions: COMPONENT_OPTIONS,
      selectNode,
      handleAction,
      addModule,
      onFormKeyChange,
      save,
      reset,
      backToRuntime
    };
  },
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h2>系统框架定义</h2>
          <p class="sub">
            配置分级模块与页面绑定，保存后导航、动态路由与权限过滤即时生效
            <span v-if="dirty" class="dirty-tag">未保存</span>
          </p>
        </div>
        <div class="actions">
          <button class="btn" @click="backToRuntime">返回导航</button>
          <button class="btn" :disabled="loading || saving" @click="reset">重置</button>
          <button class="btn primary" :disabled="loading || saving" @click="save">
            {{ saving ? '保存中…' : '保存定义' }}
          </button>
        </div>
      </div>

      <div v-if="error" class="error-banner">{{ error }}</div>
      <div v-if="message" class="success-banner">{{ message }}</div>
      <div v-if="loading" class="card empty-card">加载中…</div>

      <div v-else class="menu-designer">
        <aside class="card designer-panel">
          <div class="designer-panel-head">
            <span>菜单结构</span>
            <button class="link" @click="addModule">+ 添加模块</button>
          </div>
          <MenuTreeNode :nodes="tree" :selected-key="selectedKey" @select="selectNode" @action="handleAction" />
          <div v-if="!tree.length" class="empty">暂无模块，点击“添加模块”开始配置</div>
        </aside>

        <section class="card designer-panel">
          <div class="designer-panel-head"><span>节点属性</span></div>
          <div v-if="selected" class="form-two designer-form">
            <div class="form-item">
              <label class="form-label">节点标题</label>
              <input class="input" v-model="selected.title" />
            </div>
            <div class="form-item">
              <label class="form-label">节点标识</label>
              <input class="input" v-model="selected.key" placeholder="如 purchase" />
            </div>
            <div class="form-item">
              <label class="form-label">节点类型</label>
              <input class="input" :value="isGroup ? '分组（含子节点）' : '页面（叶子节点）'" readonly />
            </div>
            <div class="form-item">
              <label class="form-label">图标/简称</label>
              <input class="input" v-model="selected.icon" placeholder="如 采" />
            </div>

            <template v-if="!isGroup">
              <div class="form-item full">
                <label class="form-label">路由地址</label>
                <input class="input" v-model="selected.path" placeholder="如 /list/purchase_apply" />
              </div>
              <div class="form-item">
                <label class="form-label">绑定组件</label>
                <select class="input" v-model="selected.component">
                  <option v-for="option in componentOptions" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
              </div>
              <div class="form-item">
                <label class="form-label">权限码</label>
                <input class="input" v-model="selected.permission" placeholder="如 form:purchase_apply:view" />
              </div>
              <div v-if="selected.component === 'form-list'" class="form-item full">
                <label class="form-label">绑定表单</label>
                <select class="input" v-model="selected.formKey" @change="onFormKeyChange">
                  <option value="">（不绑定）</option>
                  <option v-for="form in forms" :key="form.formKey" :value="form.formKey">
                    {{ form.title }}（{{ form.formKey }}）
                  </option>
                </select>
                <span class="hint">选择表单后会自动补全路由与查看权限</span>
              </div>
            </template>

            <div v-else class="form-item full">
              <span class="hint">分组节点包含 {{ selected.children.length }} 个子节点，通过左侧“+子 / +组”继续扩展。</span>
            </div>
          </div>
          <div v-else class="empty">请在左侧选择要配置的节点</div>
        </section>
      </div>
    </div>
  `
};
