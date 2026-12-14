import { api } from '../api/index.js';

const { reactive } = Vue;

/** 用户管理页面的数据状态与操作，页面只负责展示 */
export const userManageStore = {
  state: reactive({
    rows: [],
    total: 0,
    page: 1,
    pageSize: 10,
    keyword: '',
    status: '',
    loading: false,
    saving: false,
    error: ''
  }),

  async load() {
    const state = this.state;
    state.loading = true;
    state.error = '';
    try {
      const data = await api.users({
        keyword: state.keyword,
        status: state.status,
        page: state.page,
        pageSize: state.pageSize
      });
      state.rows = data.rows;
      state.total = data.total;
    } catch (error) {
      state.error = error.message;
    } finally {
      state.loading = false;
    }
  },

  search() {
    this.state.page = 1;
    return this.load();
  },

  async save(payload, id) {
    this.state.saving = true;
    try {
      if (id) {
        await api.updateUser(id, payload);
      } else {
        await api.createUser(payload);
      }
      await this.load();
    } finally {
      this.state.saving = false;
    }
  },

  async remove(id) {
    await api.removeUser(id);
    if (this.state.rows.length === 1 && this.state.page > 1) {
      this.state.page -= 1;
    }
    await this.load();
  },

  reset() {
    Object.assign(this.state, {
      rows: [],
      total: 0,
      page: 1,
      keyword: '',
      status: '',
      error: ''
    });
  }
};
