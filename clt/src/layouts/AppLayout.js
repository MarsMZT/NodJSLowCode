import { userStore } from '../stores/user.js';
import { tabsStore } from '../stores/tabs.js';
import { resetDynamicRoutes } from '../router/dynamic.js';
import SidebarMenu from '../components/SidebarMenu.js';
import TabsBar from '../components/TabsBar.js';

const { computed, ref, watch } = Vue;
const { useRoute, useRouter } = VueRouter;

export default {
  name: 'AppLayout',
  components: { SidebarMenu, TabsBar },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const drawerOpen = ref(false);
    const userMenuOpen = ref(false);

    const state = userStore.state;
    const menus = computed(() => state.menus);
    const profile = computed(() => state.profile);
    const initial = computed(() => (state.profile?.name || 'U').slice(0, 1));
    const scopeText = computed(() => {
      const map = { all: '全部数据', dept: '本部门数据', self: '本人数据' };
      return map[state.profile?.dataScope] || state.profile?.dataScope || '';
    });

    watch(
      () => route.fullPath,
      () => tabsStore.add(route),
      { immediate: true }
    );

    function firstLeaf(node) {
      if (node.path) return node;
      for (const child of node.children || []) {
        const found = firstLeaf(child);
        if (found) return found;
      }
      return null;
    }

    function openModule(module) {
      const leaf = firstLeaf(module);
      if (leaf?.path) router.push(leaf.path);
      drawerOpen.value = false;
    }

    function onNavigate(node) {
      if (node.path) router.push(node.path);
      drawerOpen.value = false;
    }

    function logout() {
      userStore.logout();
      tabsStore.reset();
      resetDynamicRoutes();
      router.replace('/login');
    }

    return {
      state,
      menus,
      profile,
      initial,
      scopeText,
      drawerOpen,
      userMenuOpen,
      openModule,
      onNavigate,
      logout
    };
  },
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand">
          <span class="logo">LC</span>
          <span class="brand-name">企业低代码平台</span>
          <span class="env">Demo</span>
        </div>

        <nav class="top-menu">
          <button v-for="module in menus" :key="module.key" @click="openModule(module)">
            {{ module.title }}
          </button>
        </nav>

        <div class="top-right">
          <button class="icon-btn" title="通知">
            通知
            <span class="dot-badge">3</span>
          </button>

          <div class="user-box" @click="userMenuOpen = !userMenuOpen">
            <img v-if="profile?.avatar" class="avatar avatar-img" :src="profile.avatar" alt="用户头像" />
            <span v-else class="avatar">{{ initial }}</span>
            <span class="user-name">{{ profile?.name }}</span>
            <span class="caret">▾</span>
            <div v-if="userMenuOpen" class="user-menu" @click.stop>
              <div class="user-meta">
                {{ profile?.username }} · {{ profile?.roleName }}<br />
                数据范围：{{ scopeText }}
              </div>
              <button @click="logout">退出登录</button>
            </div>
          </div>

          <button class="icon-btn mobile-only" @click="drawerOpen = !drawerOpen">菜单</button>
        </div>
      </header>

      <div class="body">
        <aside class="sidebar" :class="{ open: drawerOpen }">
          <div class="sidebar-title">功能导航</div>
          <SidebarMenu :nodes="menus" @navigate="onNavigate" />
        </aside>

        <div v-if="drawerOpen" class="mask" @click="drawerOpen = false"></div>

        <main class="main">
          <TabsBar />
          <section class="content">
            <router-view v-slot="{ Component }">
              <keep-alive :max="10">
                <component :is="Component" :key="$route.fullPath" />
              </keep-alive>
            </router-view>
          </section>
        </main>
      </div>
    </div>
  `
};
