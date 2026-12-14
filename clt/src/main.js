import App from './App.js';
import router from './router/index.js';
import { setupRouterGuard } from './router/guard.js';

const { createApp } = Vue;

setupRouterGuard(router);

createApp(App).use(router).mount('#app');
