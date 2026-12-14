import { userStore } from '../stores/user.js';

const { ref } = Vue;
const { useRoute, useRouter } = VueRouter;

const demoAccounts = [
  { label: '系统管理员', username: 'admin', password: 'admin123', desc: '全部权限' },
  { label: '采购专员', username: 'buyer', password: 'buyer123', desc: '采购申请读写' },
  { label: '销售专员', username: 'sales', password: 'sales123', desc: '销售订单，本人数据' }
];

export default {
  name: 'LoginView',
  setup() {
    const router = useRouter();
    const route = useRoute();
    const username = ref('admin');
    const password = ref('admin123');
    const error = ref(route.query.message || '');
    const loading = ref(false);

    function fill(account) {
      username.value = account.username;
      password.value = account.password;
      error.value = '';
    }

    async function submit() {
      if (loading.value) return;
      error.value = '';
      loading.value = true;
      try {
        await userStore.login(username.value.trim(), password.value);
        const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
        router.replace(redirect);
      } catch (err) {
        error.value = err.message;
      } finally {
        loading.value = false;
      }
    }

    return { username, password, error, loading, submit, fill, demoAccounts };
  },
  template: `
    <div class="login-page">
      <div class="login-brand">
        <span class="logo">LC</span>
        <h1>企业低代码平台</h1>
        <p>
          以元数据驱动模块、表单、关联与权限，快速搭建报销、采购、销售等企业业务。
          本演示展示登录鉴权、权限菜单、三栏主框架、动态路由与表单渲染。
        </p>
        <ul class="login-points">
          <li>JWT 登录校验 + RBAC 权限中间件</li>
          <li>按权限动态生成菜单与路由</li>
          <li>表单定义驱动的列表与单据渲染</li>
          <li>数据范围隔离：全部 / 本部门 / 本人</li>
        </ul>
      </div>

      <div class="login-panel">
        <div class="login-card">
          <h2>登录</h2>
          <p class="sub">使用演示账号体验不同权限</p>

          <div v-if="error" class="login-error">{{ error }}</div>

          <form @submit.prevent="submit">
            <div class="field">
              <label>用户名</label>
              <input v-model="username" class="input" autocomplete="username" placeholder="请输入用户名" />
            </div>
            <div class="field">
              <label>密码</label>
              <input v-model="password" type="password" class="input" autocomplete="current-password" placeholder="请输入密码" />
            </div>
            <button type="submit" class="login-btn" :disabled="loading">
              {{ loading ? '登录中…' : '登 录' }}
            </button>
          </form>

          <div class="demo-accounts">
            <div class="demo-title">演示账号（点击填充）</div>
            <button
              v-for="account in demoAccounts"
              :key="account.username"
              class="account"
              type="button"
              @click="fill(account)"
            >
              <span>{{ account.label }} · {{ account.username }}</span>
              <small>{{ account.desc }}</small>
            </button>
          </div>
        </div>
      </div>
    </div>
  `
};
