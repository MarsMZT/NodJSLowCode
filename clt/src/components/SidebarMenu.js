const { ref } = Vue;
const { useRoute } = VueRouter;

const SidebarMenu = {
  name: 'SidebarMenu',
  props: {
    nodes: { type: Array, default: () => [] }
  },
  emits: ['navigate'],
  setup(props) {
    const route = useRoute();
    const openKeys = ref(
      props.nodes.filter((node) => node.children && node.children.length).map((node) => node.key)
    );

    function toggle(key) {
      openKeys.value = openKeys.value.includes(key)
        ? openKeys.value.filter((item) => item !== key)
        : [...openKeys.value, key];
    }

    function isActive(path) {
      return route.path === path;
    }

    return { openKeys, toggle, isActive };
  },
  template: `
    <ul class="menu">
      <li v-for="node in nodes" :key="node.key">
        <template v-if="node.children && node.children.length">
          <div class="menu-group" @click="toggle(node.key)">
            <span class="menu-arrow" :class="{ open: openKeys.includes(node.key) }">▶</span>
            <span>{{ node.title }}</span>
          </div>
          <SidebarMenu
            v-show="openKeys.includes(node.key)"
            :nodes="node.children"
            @navigate="$emit('navigate', $event)"
          />
        </template>
        <button
          v-else
          class="menu-leaf"
          :class="{ active: isActive(node.path) }"
          @click="$emit('navigate', node)"
        >
          {{ node.title }}
        </button>
      </li>
    </ul>
  `
};

// 显式自注册，保证递归模板可以解析到自身
SidebarMenu.components = { SidebarMenu };

export default SidebarMenu;
