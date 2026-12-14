export default {
  name: 'NotFoundView',
  template: `
    <div style="min-height:100%;display:grid;place-items:center;background:#f4f6fb;">
      <div class="card" style="padding:42px;text-align:center;max-width:420px;">
        <h2 style="margin:0 0 8px;">页面不存在</h2>
        <p class="sub" style="margin-bottom:18px;">请检查地址，或返回系统首页。</p>
        <router-link class="btn primary" to="/" style="text-decoration:none;">返回首页</router-link>
      </div>
    </div>
  `
};
