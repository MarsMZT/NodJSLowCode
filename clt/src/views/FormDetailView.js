import { api } from '../api/index.js';
import { userStore } from '../stores/user.js';
import FormRenderer from '../components/FormRenderer.js';

const { ref, computed, onMounted } = Vue;
const { useRoute, useRouter } = VueRouter;

export default {
  name: 'FormDetailView',
  components: { FormRenderer },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const formKey = route.params.formKey;
    const id = route.params.id;
    const isNew = id === 'new';

    const definition = ref(null);
    const model = ref({});
    const error = ref('');
    const loading = ref(true);
    const saving = ref(false);
    const renderer = ref(null);

    const listPath = computed(() => userStore.findMenuPath(formKey) || `/list/${formKey}`);
    const title = computed(() => `${isNew ? '新建' : '单据详情'} · ${definition.value?.title || ''}`);
    const can = (action) => userStore.hasPermission(`form:${formKey}:${action}`);
    const readonly = computed(() => (isNew ? !can('create') : !can('update')));
    const canDelete = computed(() => !isNew && can('delete'));

    async function load() {
      loading.value = true;
      error.value = '';
      try {
        definition.value = await api.form(formKey);
        if (isNew) {
          const defaults = {};
          for (const field of definition.value.fields) {
            if (field.defaultValue !== undefined) defaults[field.key] = field.defaultValue;
          }
          model.value = defaults;
        } else {
          const data = await api.record(formKey, id);
          definition.value = data.definition;
          model.value = { ...data.record };
        }
      } catch (err) {
        error.value = err.message;
      } finally {
        loading.value = false;
      }
    }

    async function save() {
      if (!renderer.value?.validate()) return;
      saving.value = true;
      error.value = '';
      try {
        if (isNew) {
          await api.create(formKey, model.value);
        } else {
          await api.update(formKey, id, model.value);
        }
        router.push(listPath.value);
      } catch (err) {
        error.value = err.message;
      } finally {
        saving.value = false;
      }
    }

    async function remove() {
      if (!window.confirm(`确定删除单据 ${model.value.doc_no || id} 吗？`)) return;
      try {
        await api.remove(formKey, id);
        router.push(listPath.value);
      } catch (err) {
        error.value = err.message;
      }
    }

    function back() {
      router.push(listPath.value);
    }

    onMounted(load);

    return {
      definition,
      model,
      error,
      loading,
      saving,
      renderer,
      title,
      readonly,
      canDelete,
      save,
      remove,
      back
    };
  },
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h2>{{ title }}</h2>
          <p class="sub">{{ definition?.formUuid || '' }}</p>
        </div>
        <div class="detail-actions">
          <button class="btn" @click="back">返回</button>
          <button v-if="!readonly" class="btn primary" :disabled="saving" @click="save">
            {{ saving ? '保存中…' : '保存' }}
          </button>
          <button v-if="canDelete" class="btn danger" @click="remove">删除</button>
        </div>
      </div>

      <div v-if="error" class="error-banner">{{ error }}</div>
      <div v-if="readonly && !loading" class="readonly-tip">当前账号对该表单只有查看权限，字段为只读。</div>

      <div v-if="loading" class="card empty-card">加载中…</div>

      <div v-else-if="definition" class="card form-card">
        <FormRenderer
          ref="renderer"
          v-model="model"
          :fields="definition.fields"
          :readonly="readonly"
        />
      </div>
    </div>
  `
};
