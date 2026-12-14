export default {
  name: 'ForbiddenView',
  template: `
    <div style="min-height:100%;display:grid;place-items:center;background:#f4f6fb;">
      <div class="card" style="padding:42px;text-align:center;max-width:420px;">
        <h2 style="margin:0 0 8px;">无访问权限</h2>
        <p class="sub" style="margin-bottom:18px;">当前账号没有访问该页面的权限，请联系管理员授权。</p>
        <router-link class="btn primary" to="/" style="text-decoration:none;">返回首页</router-link>
      </div>
    </div>
  `
};
