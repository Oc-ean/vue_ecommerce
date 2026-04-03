import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth.ts'
const routes: RouteRecordRaw[] = [

  {
    path: '/',
    name: 'home',
    component: () => import('@/views/Pages/home/HomeView.vue'),
    meta: { title: 'Home' }
  },

  {
    path: '/products',
    name: 'products',
    component: () => import('@/views/Pages/home/Product/ProductList.vue'),
    meta: { title: 'Products' }
  },
  {
    path: '/products/:slug',
    name: 'product-detail',
    component: () => import('@/views/Pages/home/Product/ProductDetails.vue'),
    meta: { title: 'Product Details' }
  },
  {
    path: '/cart',
    name: 'cart',
    component: () => import('@/views/Pages/home/Cart/CartList.vue'),
    meta: { title: 'Cart' }
  },

      {
    path: '/login',
    name: 'login',
    component: () => import('@/views/Pages/auth/Login.vue'),
    meta: { title: 'Login', guestOnly: true }
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/Pages/auth/Register.vue'),
    meta: { title: 'Register', guestOnly: true }
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/views/Pages/auth/ForgotPassword.vue'),
    meta: { title: 'Forgot Password', guestOnly: true }
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/views/Pages/auth/ResetPassword.vue'),
    meta: {
      title: 'Reset Password',
      guestOnly: true
    }
  },

  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/views/Pages/admin/auth/Login.vue'),
    meta: { title: 'Admin Login', guestOnly: true }
  },
  {
    path: '/admin/register',
    name: 'admin-register',
    component: () => import('@/views/Pages/admin/auth/Register.vue'),
    meta: { title: 'Admin Registration', guestOnly: true }
  },

  {
    path: '/about',
    name: 'about',
    component: () => import('@/views/Pages/home/About.vue'),
    meta: {title: 'About'}
  },
  {
    path: '/privacy-policy',
    name: 'privacy-policy',
    component: () => import('@/views/Pages/home/PrivacyPolicy.vue'),
    meta: {title: 'PrivacyPolicy'}
  },
  {
    path: '/contact',
    name: 'contact',
 
    component: () => import('@/views/Pages/home/Contact.vue'),
    meta: {title: 'Contact'}
  },
  {
    path: '/profile',
    name: 'profile',
 
    component: () => import('@/views/Pages/profile/Index.vue'),
    meta: {title: 'Profile'}
  },
  {
    path: '/orders',
    name: 'orders',
 
    component: () => import('@/views/Pages/home/Orders/Index.vue'),
    meta: {title: 'Orders'}
  },
  {
    path: '/order-details/:orderId',
    name: 'order-details',
 
    component: () => import('@/views/Pages/home/Orders/Details.vue'),
    meta: {title: 'OrdersDetails'}
  },
  {
    path: '/checkout',
    name: 'checkout',
 
    component: () => import('@/views/Pages/home/Checkout/Index.vue'),
    meta: {title: 'Checkout'}
  },

  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/Pages/admin/AdminLayoutView.vue'),
    meta: { title: 'Admin', requiresAuth: true, requiresAdmin: true },
    redirect: { name: 'admin-dashboard' },
    children: [
      {
        path: 'dashboard',
        name: 'admin-dashboard',
        component: () => import('@/views/Pages/admin/Dashboard.vue'),
        meta: { title: 'Dashboard' }
      },
      {
        path: 'users',
        name: 'admin-users',
        component: () => import('@/views/Pages/admin/User/Index.vue'),
        meta: { title: 'Manage Users' }
      },
      {
        path: 'products',
        name: 'admin-products',
        component: () => import('@/views/Pages/admin/Product/Index.vue'),
        meta: { title: 'Manage Products' }
      },
      {
        path: 'categories',
        name: 'admin-categories',
        component: () => import('@/views/Pages/admin/Category/Index.vue'),
        meta: { title: 'Manage Categories' }
      },

      {
        path: 'brands',
        name: 'admin-brands',
        component: () => import('@/views/Pages/admin/Brand/Index.vue'),
        meta: { title: 'Manage Brands' }
      },

    ],
  }
]


const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0, behavior: 'smooth' }
    }
  }
})
// Navigation guards
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  
  if (!authStore.user && localStorage.getItem('auth-store')) {
    try {
      await authStore.fetchCurrentUser()
    } catch (error) {
      console.error('Error fetching user on route transition. Clearing local storage.', error)
      localStorage.removeItem('auth-store')
    }
  }



  const isAdminRoute = to.path.startsWith('/admin')

    if (authStore.isAuthenticated && authStore.isAdmin && !isAdminRoute && to.path !== '/profile') {
    next('/admin/dashboard')
    return
  }

  if (isAdminRoute) {
    if (to.meta.guestOnly) {
      if (authStore.isAuthenticated && authStore.isAdmin) {
        next('/admin/dashboard')
      } else {
        next()
      }
      return
    }

  
    if (!authStore.isAuthenticated || !authStore.isAdmin) {
      // Redirect to Admin Login
      const redirectUrl = encodeURIComponent(to.fullPath)
      next(`/admin/login?redirect=${redirectUrl}`)
      return
    }

  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    const redirectUrl = encodeURIComponent(to.fullPath)
    if (isAdminRoute) {
      next(`/admin/login?redirect=${redirectUrl}`)
    } else {
      next(`/login?redirect=${redirectUrl}`)
    }
    return
  }

  if (to.meta.requiresAdmin && (!authStore.isAuthenticated || !authStore.isAdmin)) {
    next('/')
    return
  }

  if (to.meta.guestOnly) {
    if (authStore.isAuthenticated) {
      const redirect = to.query.redirect as string
      if (redirect) {
        next(decodeURIComponent(redirect))
      } else {
        // If logged-in user is admin, default to admin dashboard
        if (authStore.isAdmin && !isAdminRoute) {
          next('/admin/dashboard')
        } else {
          // Otherwise, default to home page
          next('/')
        }
      }
      return
    }
  }

  // 6. Set Document Title (Optional)
  if (to.meta.title) {
    document.title = `${to.meta.title} - SwiftShop${isAdminRoute ? ' Admin' : ''}`
  }

  // Continue to the route
  next()
})

// Global afterEach hook (Unchanged - keeps UI clean)
router.afterEach((to, from) => {
  // Close any open modals or dropdowns
  const modals = document.querySelectorAll('[data-modal]')
  modals.forEach(modal => {
    modal.classList.add('hidden')
  })

  const dropdowns = document.querySelectorAll('[data-dropdown]')
  dropdowns.forEach(dropdown => {
    dropdown.classList.add('hidden')
  })

  // Reset scroll for modals
  const modalBackdrops = document.querySelectorAll('.modal-backdrop')
  modalBackdrops.forEach(backdrop => backdrop.remove())

  // Remove any active flowbite dropdowns
  const activeDropdowns = document.querySelectorAll('[data-dropdown-show]')
  activeDropdowns.forEach(dropdown => {
    dropdown.removeAttribute('data-dropdown-show')
  })
})

export default router