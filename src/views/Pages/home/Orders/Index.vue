<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import UserLayouts from '../Layouts/UserLayouts.vue'
import { useOrderStore } from '@/stores/order'
import { useAuthStore } from '@/stores/auth'
import { 
  ShoppingBagIcon, 
  ClockIcon,
  CheckCircleIcon,
  TruckIcon,
  XCircleIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon 
} from '@heroicons/vue/24/outline'

const router = useRouter()
const orderStore = useOrderStore()
const authStore = useAuthStore()

// State
const isLoading = ref(false)
const activeTab = ref<'all' | 'pending' | 'processing' | 'completed' | 'cancelled'>('all')
const searchTerm = ref('')
const currentPage = ref(1)
const pageSize = 10

type OrderTab = 'all' | 'pending' | 'processing' | 'completed' | 'cancelled'




const tabs = computed(() => [
  { id: 'all' as OrderTab, label: 'All', count: userOrders.value.length },
  { id: 'pending' as OrderTab, label: 'Pending', count: userOrders.value.filter(o => o.status === 'pending').length },
  { id: 'processing' as OrderTab, label: 'Processing', count: userOrders.value.filter(o => o.status === 'processing').length },
  { id: 'completed' as OrderTab, label: 'Completed', count: userOrders.value.filter(o => ['shipped', 'delivered'].includes(o.status)).length },
  { id: 'cancelled' as OrderTab, label: 'Cancelled', count: userOrders.value.filter(o => o.status === 'cancelled').length },
])


// Computed
const userOrders = computed(() => {
  const orders = orderStore.allOrders.filter(order => order.userId === authStore.user?.id)
  
  switch (activeTab.value) {
    case 'pending':
      return orders.filter(order => order.status === 'pending')
    case 'processing':
      return orders.filter(order => order.status === 'processing')
    case 'completed':
      return orders.filter(order => ['shipped', 'delivered'].includes(order.status))
    case 'cancelled':
      return orders.filter(order => order.status === 'cancelled')
    default:
      return orders
  }
})

const filteredOrders = computed(() => {
  if (!searchTerm.value.trim()) return userOrders.value
  
  const term = searchTerm.value.toLowerCase()
  return userOrders.value.filter(order => 
    order.id.toLowerCase().includes(term) ||
    order.status.toLowerCase().includes(term) ||
    formatPrice(order.totalAmount).toLowerCase().includes(term)
  )
})

const paginatedOrders = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return filteredOrders.value.slice(start, end)
})

const totalPages = computed(() => 
  Math.ceil(filteredOrders.value.length / pageSize)
)

const hasOrders = computed(() => userOrders.value.length > 0)

// Status helpers
const getStatusIcon = (status: string) => {
  switch (status) {
    case 'pending': return ClockIcon
    case 'processing': return ClockIcon
    case 'shipped': return TruckIcon
    case 'delivered': return CheckCircleIcon
    case 'cancelled': return XCircleIcon
    default: return ShoppingBagIcon
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    case 'processing': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
    case 'shipped': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
    case 'delivered': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
  }
}

// Methods
const formatPrice = (price: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price)
}

const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date))
}

const viewOrderDetails = (orderId: string) => {
router.push({ name: 'order-details', params: { orderId: orderId } })}

const cancelOrder = async (orderId: string) => {
  const result = await Swal.fire({
    title: 'Cancel Order?',
    text: 'Are you sure you want to cancel this order? This action cannot be undone.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#EF4444',
    cancelButtonColor: '#6B7280',
    confirmButtonText: 'Yes, cancel order',
    cancelButtonText: 'Keep order',
  })

  if (result.isConfirmed) {
    try {
      isLoading.value = true
      await orderStore.cancelOrder(orderId)
      
      Swal.fire({
        toast: true,
        position: 'top-end',
        title: 'Cancelled!',
        text: 'Your order has been cancelled',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
      })
    } catch (error) {
      console.error('Error cancelling order:', error)
      Swal.fire({
        title: 'Error',
        text: 'Failed to cancel order',
        icon: 'error',
      })
    } finally {
      isLoading.value = false
    }
  }
}

const canCancelOrder = (order: any) => {
  return ['pending', 'processing'].includes(order.status)
}

const getTotalItems = (order: any) => {
  return order.items.reduce((sum: number, item: any) => sum + item.quantity, 0)
}

const searchOrders = async () => {
  if (!authStore.user) return
  if (searchTerm.value.trim()) {
    await orderStore.searchOrders(authStore.user.id, searchTerm.value, 20)
  }
}

const clearSearch = () => {
  searchTerm.value = ''
}

const changePage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    document.getElementById('orders-list')?.scrollIntoView({ behavior: 'smooth' })
  }
}

onMounted(async () => {
  if (authStore.isAuthenticated && authStore.user) {
    isLoading.value = true
    try {
      await orderStore.fetchUserOrders(authStore.user.id)
    } catch (error) {
      console.error('Error fetching orders:', error)
      Swal.fire({
        title: 'Error',
        text: 'Failed to load your orders',
        icon: 'error',
      })
    } finally {
      isLoading.value = false
    }
  }
})
</script>

<template>
  <UserLayouts>
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 mb-10">
      <!-- Header -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white">My Orders</h1>
        <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Track and manage your orders
        </p>
      </div>

      <!-- Search and Filter -->
      <div class="mb-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
        <div class="flex flex-col sm:flex-row gap-4">
          <!-- Search -->
          <div class="flex-1">
            <div class="relative">
              <MagnifyingGlassIcon class="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                v-model="searchTerm"
                @keyup.enter="searchOrders"
                type="text"
                placeholder="Search by order ID or status..."
                class="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                v-if="searchTerm"
                @click="clearSearch"
                class="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                ✕
              </button>
            </div>
          </div>
          
          <!-- Status Tabs -->
          <div class="flex gap-2 overflow-x-auto pb-2">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              @click="activeTab = tab.id; currentPage = 1"
              :class="[
                'px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors',
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              ]"
            >
              {{ tab.label }}
              <span class="ml-2 text-xs opacity-75">{{ tab.count }}</span>
            </button>

          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="!isLoading && !hasOrders" class="text-center py-16">
        <ShoppingBagIcon class="mx-auto h-24 w-24 text-gray-400" />
        <h2 class="mt-4 text-2xl font-semibold text-gray-900 dark:text-white">No orders yet</h2>
        <p class="mt-2 text-gray-600 dark:text-gray-400">Start shopping to see your orders here</p>
        <button
          @click="router.push({ name: 'products' })"
          class="mt-6 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200"
        >
          Start Shopping
        </button>
      </div>

      <!-- Loading State -->
      <div v-else-if="isLoading" id="orders-list" class="space-y-4">
        <div v-for="i in 3" :key="i" class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
          <div class="flex justify-between items-start">
            <div class="space-y-2">
              <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
              <div class="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
            </div>
            <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
          </div>
          <div class="mt-4 space-y-3">
            <div class="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            <div class="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
          </div>
        </div>
      </div>

      <!-- Orders List -->
      <div v-else id="orders-list" class="space-y-4">
        <div v-for="order in paginatedOrders" :key="order.id" class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow duration-200">
          <!-- Order Header -->
          <div class="p-6 border-b border-gray-200 dark:border-gray-700">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div class="flex-1">
                <div class="flex items-center gap-3">
                  <component :is="getStatusIcon(order.status)" class="w-5 h-5" />
                  <div>
                    <h3 class="font-semibold text-gray-900 dark:text-white">Order #{{ order.id.slice(-8) }}</h3>
                    <p class="text-sm text-gray-600 dark:text-gray-400">Placed on {{ formatDate(order.createdAt) }}</p>
                  </div>
                </div>
              </div>
              
              <div class="flex items-center gap-4">
                <span :class="['px-3 py-1 rounded-full text-xs font-medium', getStatusColor(order.status)]">
                  {{ order.status.charAt(0).toUpperCase() + order.status.slice(1) }}
                </span>
                <button
                  @click="viewOrderDetails(order.id)"
                  class="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  Details
                  <ChevronRightIcon class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <!-- Order Items Preview -->
          <div class="p-6">
            <div class="flex flex-col lg:flex-row lg:items-center gap-6">
              <!-- Items Preview -->
              <div class="flex-1">
                <div class="flex items-center gap-4">
                  <div class="flex -space-x-2">
                    <div
                      v-for="(item, index) in order.items.slice(0, 3)"
                      :key="index"
                      class="w-12 h-12 rounded-lg border-2 border-white dark:border-gray-800 bg-gray-100 dark:bg-gray-700 flex items-center justify-center"
                    >
                      <span class="text-xs font-medium text-gray-600 dark:text-gray-300">{{ item.quantity }}×</span>
                    </div>
                    <div
                      v-if="order.items.length > 3"
                      class="w-12 h-12 rounded-lg border-2 border-white dark:border-gray-800 bg-gray-100 dark:bg-gray-700 flex items-center justify-center"
                    >
                      <span class="text-xs font-medium text-gray-600 dark:text-gray-300">+{{ order.items.length - 3 }}</span>
                    </div>
                  </div>
                  <div>
                    <p class="font-medium text-gray-900 dark:text-white">{{ getTotalItems(order) }} item{{ getTotalItems(order) === 1 ? '' : 's' }}</p>
                    <p class="text-sm text-gray-600 dark:text-gray-400">{{ order.items.length }} product{{ order.items.length === 1 ? '' : 's' }}</p>
                  </div>
                </div>
              </div>

              <!-- Order Summary -->
              <div class="flex flex-col sm:flex-row sm:items-center gap-4">
                <div class="text-right">
                  <p class="text-lg font-bold text-gray-900 dark:text-white">{{ formatPrice(order.totalAmount) }}</p>
                  <p class="text-sm text-gray-600 dark:text-gray-400">Total amount</p>
                </div>
                
                <!-- Actions -->
                <div class="flex gap-2">
                  <button
                    @click="viewOrderDetails(order.id)"
                    class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                  >
                    View Details
                  </button>
                  <button
                    v-if="canCancelOrder(order)"
                    @click="cancelOrder(order.id)"
                    :disabled="isLoading"
                    class="px-4 py-2 border border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="flex items-center justify-between mt-6">
          <div class="text-sm text-gray-600 dark:text-gray-400">
            Showing {{ ((currentPage - 1) * pageSize) + 1 }} to {{ Math.min(currentPage * pageSize, filteredOrders.length) }} of {{ filteredOrders.length }} orders
          </div>
          <div class="flex gap-2">
            <button
              @click="changePage(currentPage - 1)"
              :disabled="currentPage === 1"
              class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <div class="flex gap-1">
              <button
                v-for="page in totalPages"
                :key="page"
                @click="changePage(page)"
                :class="[
                  'px-3 py-2 rounded-lg font-medium transition-colors',
                  currentPage === page
                    ? 'bg-blue-600 text-white'
                    : 'border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                ]"
              >
                {{ page }}
              </button>
            </div>
            <button
              @click="changePage(currentPage + 1)"
              :disabled="currentPage === totalPages"
              class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  </UserLayouts>
</template>