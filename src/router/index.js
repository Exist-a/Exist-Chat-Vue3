import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/index.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/login/LoginPage.vue'),
    },
    {
      path: '/',
      component: () => import('@/views/layout/LayoutContainer.vue'),
      redirect: '/chatPage/chat',
      children: [
        {
          path: '/chatPage',
          redirect: '/chatPage/chat',
          component: () => import('@/views/chat/ChatPage.vue'),

          children: [
            {
              path: '/chatPage/chat',
              name: 'chat',
              component: () => import('@/views/chat/ChatIndex.vue'),
            },
            {
              path: '/chatPage/user',
              name: 'user',
              component: () => import('@/views/chat/UserIndex.vue'),
            },
            {
              path: '/chatPage/add',
              name: 'add',
              component: () => import('@/views/chat/AddIndex.vue'),
            },
          ],
        },
      ],
    },
  ],
})
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const tokenExpireTime = Number(localStorage.getItem('token-expire-time'))
  const isAuthenticated = token && Date.now() < tokenExpireTime

  // 已登录状态下访问登录页，直接跳转首页
  if (to.name === 'login' && isAuthenticated) {
    return next('/')
  }

  // 未登录状态下访问需要认证的页面，跳转登录页
  if (!isAuthenticated && to.name !== 'login') {
    ElMessage.error('身份认证过期，请重新登录')
    const userStore = useUserStore()
    userStore.deleteUserInfo()
    localStorage.removeItem('token')
    localStorage.removeItem('token-expire-time')
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  // 其他情况正常放行
  next()
})
export default router
