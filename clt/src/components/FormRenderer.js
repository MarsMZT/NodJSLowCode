const { ref } = Vue;

/**
 * 表单渲染器：根据后端表单定义中的 fields 动态渲染控件。
 * 控件类型通过 template 分支扩展，可替换为控件注册表。
 */
export default {
  name: 'FormRenderer',
  props: {
    fields: { type: Array, default: () => [] },
    modelValue: { type: Object, default: () => ({}) },
    readonly: { type: Boolean, default: false }
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const errors = ref({});

    const span = (field) => Math.min(24, Math.max(4, field.span || 8));

    function update(key, value, type) {
      let next = value;
      if (type === 'number' && value !== '') next = Number(value);
      emit('update:modelValue', { ...props.modelValue, [key]: next });
      if (errors.value[key]) errors.value = { ...errors.value, [key]: '' };
    }

    function validate() {
      const next = {};
      for (const field of props.fields) {
        if (!field.required) continue;
        const value = props.modelValue?.[field.key];
        if (value === undefined || value === null || String(value).trim() === '') {
          next[field.key] = `${field.label}不能为空`;
        }
      }
      errors.value = next;
      return Object.keys(next).length === 0;
    }

    return { errors, span, update, validate };
  },
  template: `
    <div class="form-grid">
      <div
        v-for="field in fields"
        :key="field.key"
        class="form-item"
        :style="{ gridColumn: 'span ' + span(field) }"
      >
        <label class="form-label">
          {{ field.label }}
          <span v-if="field.required" class="required">*</span>
        </label>

        <template v-if="field.type === 'select'">
          <select
            class="input"
            :value="modelValue[field.key] ?? ''"
            :disabled="readonly || field.readonly"
            @change="update(field.key, $event.target.value, field.type)"
          >
            <option value="">请选择</option>
            <option v-for="option in field.options || []" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </template>

        <template v-else-if="field.type === 'textarea'">
          <textarea
            class="input textarea"
            :value="modelValue[field.key] ?? ''"
            :readonly="readonly || field.readonly"
            @input="update(field.key, $event.target.value, field.type)"
          ></textarea>
        </template>

        <template v-else>
          <input
            class="input"
            :type="field.type === 'number' ? 'number' : (field.type === 'date' ? 'date' : 'text')"
            :value="modelValue[field.key] ?? ''"
            :readonly="readonly || field.readonly"
            :disabled="readonly || field.readonly"
            @input="update(field.key, $event.target.value, field.type)"
          />
        </template>

        <span v-if="errors[field.key]" class="error-text">{{ errors[field.key] }}</span>
        <span v-if="field.hint" class="hint">{{ field.hint }}</span>
      </div>
    </div>
  `
};
