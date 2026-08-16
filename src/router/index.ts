import { createRouter, createWebHistory } from 'vue-router'
import OperationsShell from '../layouts/OperationsShell.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
    {
      path: '/',
      component: OperationsShell,
      children: [
        { path: '', redirect: '/workbench' },
        { path: 'workbench', name: 'workbench', component: () => import('../views/WorkbenchView.vue') },
        { path: 'contents', name: 'contents', component: () => import('../views/ContentListView.vue') },
        { path: 'contents/new', name: 'content-create', component: () => import('../views/ContentEditorView.vue') },
        { path: 'contents/:contentId/edit', name: 'content-edit', component: () => import('../views/ContentEditorView.vue') },
        { path: 'reviews/:contentId/:versionId', name: 'content-review', component: () => import('../views/ContentReviewView.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/workbench' },
  ],
})

router.beforeEach((to) => {
  const authenticated = Boolean(localStorage.getItem('mch-ops-session'))
  if (!to.meta.public && !authenticated) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.name === 'login' && authenticated) return { name: 'workbench' }
  return true
})

export default router
