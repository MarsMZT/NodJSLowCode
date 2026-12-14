import { api } from '../api/index.js';
import { userStore } from '../stores/user.js';

const { ref, computed, onActivated } = Vue;
const { useRoute, useRouter } = VueRouter;

export default {
  name: 'FormListView',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const formKey = route.meta.formKey;

    const definition = ref(null);
    const rows = ref([]);
    const total = ref(0);
    const page = ref(1);
    const pageSize = 10;
    const loading = ref(false);
    const error = ref('');

    const columns = computed(() =>
      definition.value ? definition.value.fields.filter((field) => !field.hidden).slice(0, 7) : []
    );
    const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

    const can = (action) => userStore.hasPermission(`form:${formKey}:${action}`);
    const canDesign = computed(() => userStore.hasPermission('form:design'));

    function design() {
      router.push({ path: '/system/form-design', query: { formKey } });
    }

    async function load() {
      loading.value = true;
      error.value = '';
      try {
        const data = await api.records(formKey, { page: page.value, pageSize });
        definition.value = data.definition;
        rows.value = data.rows;
        total.value = data.total;
      } catch (err) {
        error.value = err.message;
      } finally {
        loading.value = false;
      }
    }

    function display(field, value) {
      if (value === undefined || value === null || value === '') return '—';
      if (field.type === 'select') {
        const option = (field.options || []).find((item) => item.value === value);
        return option ? option.label : value;
      }
      return value;
    }

    function open(row) {
      router.push(`/form/${formKey}/${row.id}`);
    }

    function create() {
      router.push(`/form/${formKey}/new`);
    }

    async function remove(row) {
      if (!window.confirm(`确定删除单据 ${row.doc_no} 吗？`)) return;
      try {
        await api.remove(formKey, row.id);
        if (rows.value.length === 1 && page.value > 1) page.value -= 1;
        await load();
      } catch (err) {
        error.value = err.message;
      }
    }

    function goPage(next) {
      if (next < 1 || next > pageCount.value) return;
      page.value = next;
      load();
    }

    onActivated(load);

    return {
      definition,
      rows,
      total,
      page,
      pageCount,
      loading,
      error,
      columns,
      can,
      canDesign,
      design,
      display,
      open,
      create,
      remove,
      goPage,
      load
    };
  },
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h2>{{ definition?.title || '表单列表' }}</h2>
          <p class="sub">表单标识：{{ definition?.formUuid || '' }}</p>
        </div>
        <div class="actions">
          <button v-if="canDesign" class="btn" @click="design">表单设计</button>
          <button class="btn" @click="load" :disabled="loading">刷新</button>
          <button v-if="can('create')" class="btn primary" @click="create">新建</button>
        </div>
      </div>

      <div v-if="error" class="error-banner">{{ error }}</div>

      <div class="card table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th v-for="column in columns" :key="column.key">{{ column.label }}</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id" @click="open(row)">
              <td v-for="column in columns" :key="column.key">
                <span
                  v-if="column.key === 'status'"
                  class="status-badge"
                  :class="'status-' + row[column.key]"
                >{{ display(column, row[column.key]) }}</span>
                <span v-else>{{ display(column, row[column.key]) }}</span>
              </td>
              <td class="op-cell" @click.stop>
                <button class="link" @click="open(row)">查看</button>
                <button v-if="can('update')" class="link" @click="open(row)">编辑</button>
                <button v-if="can('delete')" class="link danger" @click="remove(row)">删除</button>
              </td>
            </tr>
            <tr v-if="!loading && !rows.length">
              <td :colspan="columns.length + 1" class="empty">暂无数据</td>
            </tr>
            <tr v-if="loading">
              <td :colspan="columns.length + 1" class="empty">加载中…</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span>共 {{ total }} 条</span>
        <button :disabled="page <= 1" @click="goPage(page - 1)">上一页</button>
        <span>第 {{ page }} / {{ pageCount }} 页</span>
        <button :disabled="page >= pageCount" @click="goPage(page + 1)">下一页</button>
      </div>
    </div>
  `
};
