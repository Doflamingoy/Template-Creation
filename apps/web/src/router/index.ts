import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'landing',
      component: () => import('../views/LandingView.vue'),
    },
    {
      path: '/editor',
      name: 'page-editor',
      component: () => import('../views/PageEditorView.vue'),
    },
    // Shared link: the saved site, view only — even for whoever saved it.
    {
      path: '/site',
      name: 'site',
      component: () => import('../views/PageEditorView.vue'),
    },
    // Live demo: the template with its sample content, view only.
    {
      path: '/demo',
      name: 'demo',
      component: () => import('../views/PageEditorView.vue'),
    },
    // Login and register are hidden for now. To bring them back, restore these
    // routes (LoginView.vue / RegisterView.vue are still in src/views).
    // { path: '/login', name: 'login', component: () => import('../views/LoginView.vue') },
    // { path: '/register', name: 'register', component: () => import('../views/RegisterView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
