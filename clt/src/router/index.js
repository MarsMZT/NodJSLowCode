import LoginView from '../views/LoginView.js';
import AppLayout from '../layouts/AppLayout.js';
import FormDetailView from '../views/FormDetailView.js';
import ForbiddenView from '../views/ForbiddenView.js';
import NotFoundView from '../views/NotFoundView.js';

const { createRouter, createWebHashHistory } = VueRouter;

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { public: true, title: '登录' }
    },
    {
      path: '/',
      name: 'layout',
      component: AppLayout,
      children: [
        {
          path: 'form/:formKey/new',
          name: 'form-new',
          component: FormDetailView,
          meta: { title: '新建单据' }
        },
        {
          path: 'form/:formKey/:id',
          name: 'form-detail',
          component: FormDetailView,
          meta: { title: '单据详情' }
        }
      ]
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: ForbiddenView,
      meta: { title: '无权限' }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
      meta: { title: '页面不存在' }
    }
  ]
});

export default router;
