import { api } from '../api/index.js';
import FormRenderer from '../components/FormRenderer.js';

const { ref, computed, onActivated } = Vue;
const { useRoute } = VueRouter;

const TYPE_OPTIONS = [
  { value: 'text', label: '单行文本' },
  { value: 'number', label: '数字' },
  { value: 'date', label: '日期' },
  { value: 'select', label: '下拉选择' },
  { value: 'textarea', label: '多行文本' }
];
const SPAN_OPTIONS = [4, 6, 8, 12, 16, 18, 24];

/**
 * 表单设计器：左侧字段列表、中间属性面板、右侧实时预览。
 * 保存后写入后端表单定义，运行时列表与详情立即按新定义渲染。
 */
export default {
  name: 'FormDesignView',
  components: { FormRenderer },
  setup() {
    const route = useRoute();
    const definitions = ref([]);
    const formKey = ref('');
    const definition = ref(null);
    const original = ref('');
    const selectedIndex = ref(-1);
    const previewModel = ref({});
    const loading = ref(false);
    const saving = ref(false);
    const error = ref('');
    const message = ref('');
    const loaded = ref(false);

    const dirty = computed(
      () => !!definition.value && JSON.stringify(definition.value) !== original.value
    );
    const selectedField = computed(
      () => definition.value?.fields?.[selectedIndex.value] || null
    );

    function typeLabel(type) {
      return TYPE_OPTIONS.find((item) => item.value === type)?.label || type;
    }

    async function loadList() {
      if (loaded.value) return;
      loaded.value = true;
      loading.value = true;
      error.value = '';
      try {
        definitions.value = await api.definitions();
        const queryKey = route.query.formKey || '';
        const target =
          definitions.value.find((item) => item.formKey === queryKey) || definitions.value[0];
        if (target) {
          await selectForm(target.formKey, true);
        }
      } catch (err) {
        error.value = err.message;
      } finally {
        loading.value = false;
      }
    }

    async function selectForm(key, force = false) {
      if (!key) return false;
      if (key === formKey.value && !force) return false;
      if (!force && dirty.value && !window.confirm('当前表单有未保存的修改，切换后将丢失，确定继续吗？')) {
        return false;
      }
      loading.value = true;
      error.value = '';
      message.value = '';
      try {
        const data = await api.definition(key);
        formKey.value = key;
        definition.value = JSON.parse(JSON.stringify(data));
        original.value = JSON.stringify(definition.value);
        selectedIndex.value = definition.value.fields.length ? 0 : -1;
        previewModel.value = {};
        return true;
      } catch (err) {
        error.value = err.message;
        return false;
      } finally {
        loading.value = false;
      }
    }

    async function onFormChange(key, event) {
      const switched = await selectForm(key);
      if (!switched && event) event.target.value = formKey.value;
    }

    async function reset() {
      if (dirty.value && !window.confirm('确定放弃当前修改并重新加载吗？')) return;
      await selectForm(formKey.value, true);
    }

    function addField() {
      if (!definition.value) return;
      const fields = definition.value.fields;
      let seq = fields.length + 1;
      while (fields.some((field) => field.key === `field_${seq}`)) seq += 1;
      fields.push({ key: `field_${seq}`, label: `字段${seq}`, type: 'text', span: 8 });
      selectedIndex.value = fields.length - 1;
    }

    function removeField(index) {
      const field = definition.value.fields[index];
      if (!window.confirm(`确定删除字段「${field.label || field.key}」吗？`)) return;
      definition.value.fields.splice(index, 1);
      if (selectedIndex.value >= definition.value.fields.length) {
        selectedIndex.value = definition.value.fields.length - 1;
      }
    }

    function moveField(index, delta) {
      const fields = definition.value.fields;
      const target = index + delta;
      if (target < 0 || target >= fields.length) return;
      const [field] = fields.splice(index, 1);
      fields.splice(target, 0, field);
      selectedIndex.value = target;
    }

    function onTypeChange() {
      const field = selectedField.value;
      if (!field) return;
      if (field.type === 'select') {
        if (!field.options || !field.options.length) {
          field.options = [
            { value: 'option1', label: '选项1' },
            { value: 'option2', label: '选项2' }
          ];
        }
      } else {
        delete field.options;
      }
    }

    function addOption() {
      const field = selectedField.value;
      if (!field) return;
      if (!field.options) field.options = [];
      field.options.push({ value: '', label: '' });
    }

    function removeOption(index) {
      selectedField.value.options.splice(index, 1);
    }

    function validate() {
      const def = definition.value;
      if (!def) return '表单定义尚未加载';
      if (!def.title || !def.title.trim()) return '表单名称不能为空';
      if (!def.fields.length) return '表单至少需要一个字段';
      const keys = new Set();
      for (let i = 0; i < def.fields.length; i += 1) {
        const field = def.fields[i];
        const position = `第 ${i + 1} 个字段`;
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(field.key || '')) {
          return `${position}的字段名不合法（仅字母、数字、下划线，且不能以数字开头）`;
        }
        if (keys.has(field.key)) return `字段名重复：${field.key}`;
        keys.add(field.key);
        if (!field.label || !field.label.trim()) return `${position}缺少显示名称`;
        if (field.type === 'select') {
          const options = (field.options || []).filter(
            (option) => String(option.value || '').trim() !== ''
          );
          if (!options.length) return `${position}为下拉框，至少需要一个选项`;
          const values = options.map((option) => String(option.value));
          if (new Set(values).size !== values.length) return `${position}的选项值存在重复`;
        }
      }
      if (!String(def.numberRule?.prefix || '').trim()) return '单号前缀不能为空';
      return '';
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
        const payload = {
          title: definition.value.title,
          numberRule: definition.value.numberRule,
          fields: definition.value.fields
        };
        const data = await api.saveDefinition(formKey.value, payload);
        definition.value = JSON.parse(JSON.stringify(data));
        original.value = JSON.stringify(definition.value);
        const index = definitions.value.findIndex((item) => item.formKey === formKey.value);
        if (index >= 0) {
          definitions.value[index] = {
            formKey: data.formKey,
            title: data.title,
            fieldCount: data.fields.length,
            updatedAt: data.updatedAt
          };
        }
        message.value = '保存成功，运行时表单已同步更新';
      } catch (err) {
        error.value = err.message;
      } finally {
        saving.value = false;
      }
    }

    onActivated(loadList);

    return {
      definitions,
      formKey,
      definition,
      selectedIndex,
      selectedField,
      previewModel,
      loading,
      saving,
      error,
      message,
      dirty,
      typeOptions: TYPE_OPTIONS,
      spanOptions: SPAN_OPTIONS,
      typeLabel,
      onFormChange,
      reset,
      addField,
      removeField,
      moveField,
      onTypeChange,
      addOption,
      removeOption,
      save
    };
  },
  template: `
    <div class="page designer-page">
      <div class="page-head">
        <div>
          <h2>表单设计</h2>
          <p class="sub">
            在线配置字段、控件类型与校验规则；保存后运行时列表与详情即时生效
            <span v-if="dirty" class="dirty-tag">未保存</span>
          </p>
        </div>
        <div class="actions">
          <select class="input designer-select" :value="formKey" @change="onFormChange($event.target.value, $event)">
            <option v-for="item in definitions" :key="item.formKey" :value="item.formKey">
              {{ item.title }}（{{ item.fieldCount }} 字段）
            </option>
          </select>
          <button class="btn" :disabled="loading || saving" @click="reset">重置</button>
          <button class="btn primary" :disabled="loading || saving || !definition" @click="save">
            {{ saving ? '保存中…' : '保存定义' }}
          </button>
        </div>
      </div>

      <div v-if="error" class="error-banner">{{ error }}</div>
      <div v-if="message" class="success-banner">{{ message }}</div>
      <div v-if="loading" class="card empty-card">加载中…</div>

      <div v-else-if="definition" class="designer">
        <aside class="card designer-panel designer-fields">
          <div class="designer-panel-head">
            <span>字段列表</span>
            <button class="link" @click="addField">+ 添加字段</button>
          </div>
          <ul class="field-list">
            <li
              v-for="(field, index) in definition.fields"
              :key="field.key + '-' + index"
              class="field-item"
              :class="{ active: index === selectedIndex }"
              @click="selectedIndex = index"
            >
              <div class="field-main">
                <span class="field-label">{{ field.label || '未命名字段' }}</span>
                <span class="field-meta">{{ typeLabel(field.type) }} · 跨度 {{ field.span }}</span>
              </div>
              <div class="field-ops" @click.stop>
                <button class="link" :disabled="index === 0" @click="moveField(index, -1)">↑</button>
                <button
                  class="link"
                  :disabled="index === definition.fields.length - 1"
                  @click="moveField(index, 1)"
                >↓</button>
                <button class="link danger" @click="removeField(index)">删除</button>
              </div>
            </li>
            <li v-if="!definition.fields.length" class="empty">暂无字段</li>
          </ul>
        </aside>

        <section class="card designer-panel designer-props">
          <div class="designer-panel-head"><span>字段属性</span></div>

          <div v-if="selectedField" class="form-two designer-form">
            <div class="form-item">
              <label class="form-label">显示名称</label>
              <input class="input" v-model="selectedField.label" />
            </div>
            <div class="form-item">
              <label class="form-label">字段名</label>
              <input class="input" v-model="selectedField.key" placeholder="如 amount" />
            </div>
            <div class="form-item">
              <label class="form-label">控件类型</label>
              <select class="input" v-model="selectedField.type" @change="onTypeChange">
                <option v-for="option in typeOptions" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
            </div>
            <div class="form-item">
              <label class="form-label">栅格宽度</label>
              <select class="input" v-model.number="selectedField.span">
                <option v-for="span in spanOptions" :key="span" :value="span">{{ span }} / 24</option>
              </select>
            </div>
            <div class="form-item full">
              <label class="form-label">默认值</label>
              <input class="input" v-model="selectedField.defaultValue" placeholder="留空表示无默认值" />
            </div>
            <div class="form-item full">
              <label class="form-label">提示文字</label>
              <input class="input" v-model="selectedField.hint" placeholder="显示在控件下方" />
            </div>
            <div class="form-item full check-line">
              <label><input type="checkbox" v-model="selectedField.required" /> 必填</label>
              <label><input type="checkbox" v-model="selectedField.readonly" /> 只读</label>
              <label><input type="checkbox" v-model="selectedField.hidden" /> 列表隐藏</label>
            </div>
          </div>
          <div v-else class="empty">请在左侧选择要配置的字段</div>

          <div v-if="selectedField && selectedField.type === 'select'" class="options-block">
            <div class="designer-panel-head sub-head">
              <span>下拉选项</span>
              <button class="link" @click="addOption">+ 添加选项</button>
            </div>
            <div v-for="(option, index) in selectedField.options" :key="index" class="option-row">
              <input class="input" v-model="option.value" placeholder="选项值" />
              <input class="input" v-model="option.label" placeholder="显示文本" />
              <button class="link danger" @click="removeOption(index)">删除</button>
            </div>
          </div>

          <div class="designer-panel-head sub-head"><span>表单属性</span></div>
          <div class="form-two designer-form">
            <div class="form-item">
              <label class="form-label">表单名称</label>
              <input class="input" v-model="definition.title" />
            </div>
            <div class="form-item">
              <label class="form-label">单号前缀</label>
              <input class="input" v-model="definition.numberRule.prefix" />
            </div>
            <div class="form-item">
              <label class="form-label">流水号长度</label>
              <input class="input" type="number" min="1" max="12" v-model.number="definition.numberRule.seqLength" />
            </div>
            <div class="form-item">
              <label class="form-label">表单标识</label>
              <input class="input" :value="definition.formKey" readonly />
            </div>
          </div>
        </section>

        <section class="card designer-panel designer-preview">
          <div class="designer-panel-head">
            <span>实时预览</span>
            <span class="hint">修改字段后立即反映</span>
          </div>
          <div class="preview-body">
            <FormRenderer v-model="previewModel" :fields="definition.fields" />
          </div>
        </section>
      </div>
    </div>
  `
};
