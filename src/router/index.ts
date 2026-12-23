import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { BRAND } from '@/config/brand'
import HomePage from '@/pages/HomePage.vue'
import ProductDetailPage from '@/pages/ProductDetailPage.vue'
import CheckoutPage from '@/pages/CheckoutPage.vue'
import OrdersPage from '@/pages/OrdersPage.vue'
import OrderDetailPage from '@/pages/OrderDetailPage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomePage,
    meta: { title: `${BRAND.name} | ${BRAND.slogan}` },
  },
  {
    path: '/products',
    redirect: { path: '/', hash: '#products' },
  },
  {
    path: '/products/:slug',
    name: 'product-detail',
    component: ProductDetailPage,
    meta: { title: `商品详情 | ${BRAND.name}` },
  },
  {
    path: '/checkout',
    name: 'checkout',
    component: CheckoutPage,
    meta: { title: `确认订单 | ${BRAND.name}` },
  },
  {
    path: '/orders',
    name: 'orders',
    component: OrdersPage,
    meta: { title: `我的订单 | ${BRAND.name}` },
  },
  {
    path: '/orders/:orderNo',
    name: 'order-detail',
    component: OrderDetailPage,
    meta: { title: `订单详情 | ${BRAND.name}` },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundPage,
    meta: { title: `页面未找到 | ${BRAND.name}` },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) {
      const narrow = typeof window !== 'undefined' && window.innerWidth <= 960
      const offset = narrow ? 132 : 94
      return new Promise((resolve) => {
        window.setTimeout(() => {
          resolve({ el: to.hash, top: offset, behavior: 'smooth' })
        }, 280)
      })
    }
    return { top: 0 }
  },
})

router.afterEach((to) => {
  const metaTitle = to.meta.title
  document.title =
    typeof metaTitle === 'string' && metaTitle.includes(BRAND.name)
      ? metaTitle
      : `${BRAND.name} | ${BRAND.slogan}`
})

export default router
