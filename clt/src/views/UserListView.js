import { userManageStore } from '../stores/userManage.js';
import { userStore } from '../stores/user.js';

const { computed, onActivated, reactive, ref } = Vue;

export default {
  name: 'UserListView',
  setup() {
    const store = userManageStore;
    const state = store.state;

    const dialogVisible = ref(false);
    const editing = ref(null);
    const formError = ref('');
    const form = reactive(emptyForm());

    const pageCount = computed(() => Math.max(1, Math.ceil(state.total / state.pageSize)));

    onActivated(() => store.load());

    function emptyForm() {
      return {
        code: '',
        name: '',
        password: '',
        mobileCode: '',
        mail: '',
        phoneCode: '',
        descp: '',
        status: 1,
        avatar: ''
      };
    }

    function openCreate() {
      editing.value = null;
      Object.assign(form, emptyForm());
      formError.value = '';
      dialogVisible.value = true;
    }

    function openEdit(row) {
      editing.value = row;
      Object.assign(form, {
        code: row.code,
        name: row.name,
        password: '',
        mobileCode: row.mobileCode,
        mail: row.mail,
        phoneCode: row.phoneCode,
        descp: row.descp,
        status: row.status,
        avatar: row.avatar || ''
      });
      formError.value = '';
      dialogVisible.value = true;
    }

    function closeDialog() {
      dialogVisible.value = false;
    }

    async function submit() {
      formError.value = '';
      const payload = { ...form };
      if (editing.value && !payload.password) delete payload.password;
      try {
        await store.save(payload, editing.value ? editing.value.id : '');
        if (editing.value && editing.value.id === userStore.state.profile?.id) {
          await userStore.loadProfile();
        }
        dialogVisible.value = false;
      } catch (error) {
        formError.value = error.message;
      }
    }

    function onAvatarChange(event) {
      const file = event.target.files && event.target.files[0];
      event.target.value = '';
      if (!file) return;
      if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) {
        formError.value = '请选择 PNG/JPG/GIF/WEBP 格式的图片';
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        formError.value = '头像大小不能超过 2MB';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        form.avatar = String(reader.result || '');
        formError.value = '';
      };
      reader.onerror = () => {
        formError.value = '图片读取失败';
      };
      reader.readAsDataURL(file);
    }

    function clearAvatar() {
      form.avatar = '';
    }

    async function remove(row) {
      if (!window.confirm(`确定删除用户 ${row.name}（${row.code}）吗？`)) return;
      try {
        await store.remove(row.id);
      } catch (error) {
        state.error = error.message;
      }
    }

    function search() {
      store.search();
    }

    function resetSearch() {
      state.keyword = '';
      state.status = '';
      store.search();
    }

    function goPage(next) {
      if (next < 1 || next > pageCount.value) return;
      state.page = next;
      store.load();
    }

    function statusClass(status) {
      if (status === 1) return 'status-on';
      if (status === -1) return 'status-off';
      return 'status-saved';
    }

    return {
      store,
      state,
      dialogVisible,
      editing,
      form,
      formError,
      pageCount,
      openCreate,
      openEdit,
      closeDialog,
      submit,
      remove,
      search,
      resetSearch,
      goPage,
      statusClass,
      onAvatarChange,
      clearAvatar
    };
  },
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h2>用户管理</h2>
          <p class="sub">数据来源：用户定义表 Sys_User</p>
        </div>
      </div>

      <div class="toolbar card">
        <input
          class="input"
          v-model="state.keyword"
          placeholder="用户编码 / 名称 / 邮箱"
          @keyup.enter="search"
        />
        <select class="input select" v-model="state.status">
          <option value="">全部状态</option>
          <option value="1">生效</option>
          <option value="0">保存</option>
          <option value="-1">禁用</option>
        </select>
        <button class="btn" @click="search" :disabled="state.loading">查询</button>
        <button class="btn" @click="resetSearch">重置</button>
        <span class="toolbar-gap"></span>
        <button class="btn primary" @click="openCreate">新增用户</button>
      </div>

      <div v-if="state.error" class="error-banner">{{ state.error }}</div>

      <div class="card table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>用户编码</th>
              <th>用户名称</th>
              <th>手机号</th>
              <th>邮件地址</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in state.rows" :key="row.id">
              <td>{{ row.code }}</td>
              <td>
                <div class="user-cell">
                  <img v-if="row.avatar" class="avatar-thumb" :src="row.avatar" alt="" />
                  <span v-else class="avatar-thumb avatar-letter">{{ (row.name || 'U').slice(0, 1) }}</span>
                  <span>{{ row.name }}</span>
                </div>
              </td>
              <td>{{ row.mobileCode || '—' }}</td>
              <td>{{ row.mail || '—' }}</td>
              <td>
                <span class="status-badge" :class="statusClass(row.status)">{{ row.statusLabel }}</span>
              </td>
              <td>{{ row.createTime || '—' }}</td>
              <td class="op-cell">
                <button class="link" @click="openEdit(row)">编辑</button>
                <button class="link danger" @click="remove(row)">删除</button>
              </td>
            </tr>
            <tr v-if="!state.loading && !state.rows.length">
              <td colspan="7" class="empty">暂无用户数据</td>
            </tr>
            <tr v-if="state.loading">
              <td colspan="7" class="empty">加载中…</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <span>共 {{ state.total }} 条</span>
        <button :disabled="state.page <= 1" @click="goPage(state.page - 1)">上一页</button>
        <span>第 {{ state.page }} / {{ pageCount }} 页</span>
        <button :disabled="state.page >= pageCount" @click="goPage(state.page + 1)">下一页</button>
      </div>

      <div v-if="dialogVisible" class="modal-mask" @click.self="closeDialog">
        <div class="modal">
          <div class="modal-head">
            <h3>{{ editing ? '编辑用户' : '新增用户' }}</h3>
            <button class="link" @click="closeDialog">关闭</button>
          </div>
          <div class="modal-body">
            <div v-if="formError" class="error-banner">{{ formError }}</div>
            <div class="form-two">
              <div class="form-item full">
                <span class="form-label">头像</span>
                <div class="avatar-edit">
                  <img v-if="form.avatar" class="avatar-preview" :src="form.avatar" alt="头像预览" />
                  <span v-else class="avatar-preview avatar-letter">{{ (form.name || 'U').slice(0, 1) }}</span>
                  <div class="avatar-actions">
                    <label class="btn">
                      选择图片
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/gif,image/webp"
                        hidden
                        @change="onAvatarChange"
                      />
                    </label>
                    <button v-if="form.avatar" class="link" type="button" @click="clearAvatar">移除头像</button>
                    <span class="hint">PNG/JPG/GIF/WEBP，大小不超过 2MB</span>
                  </div>
                </div>
              </div>
              <label class="form-item">
                <span class="form-label">用户编码<span class="required">*</span></span>
                <input class="input" v-model="form.code" placeholder="字母、数字、下划线" />
              </label>
              <label class="form-item">
                <span class="form-label">用户名称<span class="required">*</span></span>
                <input class="input" v-model="form.name" placeholder="用于登录校验，需唯一" />
              </label>
              <label class="form-item">
                <span class="form-label">密码<span v-if="!editing" class="required">*</span></span>
                <input
                  class="input"
                  type="password"
                  v-model="form.password"
                  :placeholder="editing ? '留空表示不修改' : '大于6位，含大小写字母和数字'"
                />
              </label>
              <label class="form-item">
                <span class="form-label">状态</span>
                <select class="input select" v-model.number="form.status">
                  <option :value="1">生效</option>
                  <option :value="0">保存</option>
                  <option :value="-1">禁用</option>
                </select>
              </label>
              <label class="form-item">
                <span class="form-label">手机号</span>
                <input class="input" v-model="form.mobileCode" placeholder="11 位手机号" />
              </label>
              <label class="form-item">
                <span class="form-label">电话号码</span>
                <input class="input" v-model="form.phoneCode" placeholder="可选" />
              </label>
              <label class="form-item full">
                <span class="form-label">邮件地址</span>
                <input class="input" v-model="form.mail" placeholder="name@example.com" />
              </label>
              <label class="form-item full">
                <span class="form-label">用户描述</span>
                <textarea class="input textarea" v-model="form.descp"></textarea>
              </label>
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn" @click="closeDialog">取消</button>
            <button class="btn primary" :disabled="store.state.saving" @click="submit">
              {{ store.state.saving ? '保存中…' : '保存' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
};
