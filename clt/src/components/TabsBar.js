import { tabsStore } from '../stores/tabs.js';

const { computed } = Vue;
const { useRoute, useRouter } = VueRouter;

export default {
  name: 'TabsBar',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const tabs = computed(() => tabsStore.state.list);

    function isActive(path) {
      return route.path === path;
    }

    function close(tab) {
      tabsStore.close(tab.path, router);
    }

    function go(path) {
      router.push(path);
    }

    return { tabs, isActive, close, go };
  },
  template: `
    <div class="tabs-bar" v-if="tabs.length">
      <button
        v-for="tab in tabs"
        :key="tab.path"
        class="tab"
        :class="{ active: isActive(tab.path) }"
        @click="go(tab.path)"
      >
        <span>{{ tab.title }}</span>
        <span class="tab-close" @click.stop="close(tab)">×</span>
      </button>
    </div>
  `
};
