<script setup lang="ts"> 
import { onMounted, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.ts'
import { useProductStore } from '@/stores/product.ts'
import { useUserStore } from '@/stores/user.ts'
import { useCategoryStore } from '@/stores/category.ts'
import { useBrandStore } from '@/stores/brand.ts'
import { initFlowbite } from 'flowbite'
import AdminLayout from './components/AdminLayout.vue';

import { Chart, registerables } from 'chart.js'

// Register Chart.js components
Chart.register(...registerables)

const router = useRouter()
const authStore = useAuthStore()
const productStore = useProductStore()
const userStore = useUserStore()
const categoryStore = useCategoryStore()
const brandStore = useBrandStore()

const loading = ref(true)
const chartRef = ref<HTMLCanvasElement | null>(null)
let salesChart: Chart | null = null

// Statistics
const stats = ref({
  totalProducts: 0,
  totalCategories: 0,
  totalBrands: 0,
  totalUsers: 0,
  totalOrders: 0,
  totalRevenue: 0,
  lowStockProducts: 0,
  outOfStockProducts: 0,
})


// Recent activities
const recentActivities = ref([
  { id: 1, type: 'order', message: 'New order #1234 placed', time: '5 minutes ago', user: 'John Doe' },
  { id: 2, type: 'product', message: 'Product "iPhone 14" updated', time: '1 hour ago', user: 'Admin' },
  { id: 3, type: 'user', message: 'New user registered', time: '2 hours ago', user: 'Jane Smith' },
  { id: 4, type: 'category', message: 'Category "Electronics" added', time: '3 hours ago', user: 'Admin' },
  { id: 5, type: 'order', message: 'Order #1233 shipped', time: '4 hours ago', user: 'Admin' },
])

onMounted(async () => {
    initFlowbite();

    try {
    await Promise.all([
      productStore.fetchAllProducts(),
      userStore.fetchAllUsers(),
      categoryStore.fetchAllCategories(),
      brandStore.fetchAllBrands(),
    ])
    
    // Calculate statistics
    updateStatistics()
    
    // Initialize chart
    setTimeout(initializeChart, 100)
    
  } catch (error) {
    console.error('Error fetching dashboard data:', error)
  } finally {
    loading.value = false
  }
})



const updateStatistics = () => {
  const products = productStore.allProducts
  const users = userStore.allUsers
  
  stats.value = {
    totalProducts: products.length,
    totalCategories: categoryStore.allCategories.length,
    totalBrands: brandStore.allBrands.length,
    totalUsers: users.length,
    totalOrders: 0, // You would fetch from orders store
    totalRevenue: 0, // You would calculate from orders
    lowStockProducts: products.filter(p => p.quantity < 10 && p.quantity > 0).length,
    outOfStockProducts: products.filter(p => p.quantity <= 0).length,
  }
}

// Initialize sales chart
const initializeChart = () => {
  if (!chartRef.value) return
  
  const ctx = chartRef.value.getContext('2d')
  if (!ctx) return
  
  // Destroy previous chart if exists
  if (salesChart) {
    salesChart.destroy()
  }
  
  // Sample data - replace with actual data from your backend
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const data = {
    labels,
    datasets: [
      {
        label: 'Sales',
        data: [65, 59, 80, 81, 56, 55, 40, 45, 60, 75, 90, 85],
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
      },
      {
        label: 'Orders',
        data: [28, 48, 40, 19, 86, 27, 90, 35, 42, 68, 52, 78],
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        borderColor: 'rgb(16, 185, 129)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
      }
    ]
  }
  
  salesChart = new Chart(ctx, {
    type: 'line',
    data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {

        legend: {
          position: 'top',
        },

        tooltip: {
          mode: 'index',
          intersect: false,
        }

      },

      scales: {

        y: {
          beginAtZero: true,
          grid: {
            drawOnChartArea: false,
          }
        },

        x: {
          grid: {
            display: false,
          }
        }
      }
    }
  })
}

// Format numbers
const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US').format(num)
}

// Format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
}

// Get activity icon
const getActivityIcon = (type: string) => {
  switch (type) {
    case 'order':
      return 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2'
    case 'product':
      return 'M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z'
    case 'user':
      return 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'
    case 'category':
      return 'M7 4a4 4 0 016.292 3.291 5.5 5.5 0 01.768 9.368A4 4 0 0112 20H4a4 4 0 01-4-4 8 8 0 018-8z'
    default:
      return 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
  }
}

// Get activity color
const getActivityColor = (type: string) => {
  switch (type) {
    case 'order':
      return 'text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900'
    case 'product':
      return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900'
    case 'user':
      return 'text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900'
    case 'category':
      return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900'
    default:
      return 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-900'
  }
}

</script>

<template>
   <AdminLayout>
    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center h-96">
      <div class="text-center">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p class="mt-4 text-gray-600 dark:text-gray-400">Loading dashboard...</p>
      </div>
    </div>

    <!-- Dashboard Content -->
    <div v-else class="space-y-6  mb-20">
    
      <!-- Stats Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <!-- Total Products -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-l-4 border-blue-500">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">Total Products</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ formatNumber(stats.totalProducts) }}</p>
            </div>
            <div class="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <svg class="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
          </div>
          <div class="mt-4">
            <router-link to="/admin/products" class="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
              View all products →
            </router-link>
          </div>
        </div>

        <!-- Total Users -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-l-4 border-green-500">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">Total Users</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ formatNumber(stats.totalUsers) }}</p>
            </div>
            <div class="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <svg class="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13 0a4 4 0 01-4 4m4-4a4 4 0 00-4-4m4 4h1m-1 0a4 4 0 01-4 4m4 4h1" />
              </svg>
            </div>
          </div>
          <div class="mt-4">
            <router-link to="/admin/users" class="text-sm text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300">
              View all users →
            </router-link>
          </div>
        </div>

        <!-- Stock Status -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-l-4 border-yellow-500">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">Low Stock</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ formatNumber(stats.lowStockProducts) }}</p>
            </div>
            <div class="p-3 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
              <svg class="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.346 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>
          <div class="mt-2">
            <p class="text-sm text-gray-500 dark:text-gray-400">
              {{ stats.outOfStockProducts }} out of stock
            </p>
          </div>
        </div>

        <!-- Categories & Brands -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-l-4 border-purple-500">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">Categories</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ formatNumber(stats.totalCategories) }}</p>
              <router-link to="/admin/categories" class="text-sm text-purple-600 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300">
                Manage →
              </router-link>
            </div>
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">Brands</p>
              <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ formatNumber(stats.totalBrands) }}</p>
              <router-link to="/admin/brands" class="text-sm text-purple-600 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300">
                Manage →
              </router-link>
            </div>
          </div>
        </div>
      </div>

      <!-- Charts and Recent Activities -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Sales Chart -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div class="flex items-center justify-between mb-6">
            <h3 class="text-lg font-bold text-gray-900 dark:text-white">Sales Overview</h3>
            <select class="text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
              <option>Last 7 days</option>
              <option>Last 30 days</option>
              <option>Last 3 months</option>
              <option selected>Last 12 months</option>
            </select>
          </div>
          <div class="h-64">
            <canvas ref="chartRef"></canvas>
          </div>
        </div>

        <!-- Recent Activities -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div class="flex items-center justify-between mb-6">
            <h3 class="text-lg font-bold text-gray-900 dark:text-white">Recent Activities</h3>
            <router-link to="/admin/activities" class="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
              View all →
            </router-link>
          </div>
          <div class="space-y-4">
            <div v-for="activity in recentActivities" :key="activity.id" class="flex items-start space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
              <div :class="['p-2 rounded-lg', getActivityColor(activity.type)]">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="getActivityIcon(activity.type)" />
                </svg>
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-gray-900 dark:text-white">{{ activity.message }}</p>
                <div class="flex items-center mt-1">
                  <p class="text-xs text-gray-500 dark:text-gray-400">{{ activity.user }}</p>
                  <span class="mx-2 text-gray-400">•</span>
                  <p class="text-xs text-gray-500 dark:text-gray-400">{{ activity.time }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </AdminLayout>
  </template>