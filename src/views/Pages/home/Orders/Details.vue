<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import UserLayouts from '../Layouts/UserLayouts.vue'
import { useOrderStore } from '@/stores/order'
import { useAuthStore } from '@/stores/auth'
import { 
  ArrowLeftIcon,
  PrinterIcon,
  FolderArrowDownIcon,
  TruckIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  MapPinIcon,
  CreditCardIcon
} from '@heroicons/vue/24/outline'

const route = useRoute()
const router = useRouter()
const orderStore = useOrderStore()
const authStore = useAuthStore()

const isLoading = ref(false)

const orderId = computed(() => route.params.orderId as string)
const order = computed(() => orderStore.getOrderById(orderId.value))

const statusIcon = computed(() => {
  switch (order.value?.status) {
    case 'pending': return ClockIcon
    case 'processing': return ClockIcon
    case 'shipped': return TruckIcon
    case 'delivered': return CheckCircleIcon
    case 'cancelled': return XCircleIcon
    default: return ClockIcon
  }
})

const statusColor = computed(() => {
  switch (order.value?.status) {
    case 'pending': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-300'
    case 'processing': return 'text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300'
    case 'shipped': return 'text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300'
    case 'delivered': return 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-300'
    case 'cancelled': return 'text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-300'
    default: return 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-300'
  }
})

// Methods
const formatPrice = (price: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price)
}

const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(new Date(date))
}

const goBack = () => {
  router.go(-1)
}

const printOrder = () => {
  window.print()
}

const downloadInvoice = () => {
  Swal.fire({
    title: 'Download Invoice',
    text: 'This feature is coming soon!',
    icon: 'info',
    timer: 2000,
    showConfirmButton: false,
  })
}

const cancelOrder = async () => {
  if (!order.value) return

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
      await orderStore.cancelOrder(order.value.id)
      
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

const canCancel = computed(() => {
  return order.value && ['pending', 'processing'].includes(order.value.status)
})

onMounted(async () => {
            console.log('Fetching order with ID:', orderId.value);

  if (!order.value && orderId.value) {
            console.log('checking order');

    isLoading.value = true
    try {
        console.log('Fetching order');
      await orderStore.fetchOrderById(orderId.value)


      // await nextTick()

    
      console.log('Order fetched:');
    } catch (error) {

      console.error('Error fetching order:', error)
      Swal.fire({
        title: 'Error',
        text: 'Failed to load order details',
        icon: 'error',
      }).then(() => {
        router.push({ name: 'my-orders' })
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
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <button @click="goBack" class="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
              <ArrowLeftIcon class="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
            <div>
              <h1 class="text-3xl font-bold text-gray-900 dark:text-white">Order Details</h1>
              <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Order #{{ order?.id?.slice(-8) }}
              </p>
            </div>
          </div>
          
          <div class="flex gap-2">
            <button
              @click="printOrder"
              class="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
            >
              <PrinterIcon class="w-4 h-4" />
              Print
            </button>
            <button
              @click="downloadInvoice"
              class="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
            >
              <FolderArrowDownIcon class="w-4 h-4" />
              Invoice
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="isLoading" class="space-y-6">
        <div v-for="i in 3" :key="i" class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
          <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
          <div class="space-y-2">
            <div class="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            <div class="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
          </div>
        </div>
      </div>

      <!-- Order Not Found -->
      <div v-else-if="!order" class="text-center py-16">
        <div class="text-gray-400 dark:text-gray-600 text-6xl mb-4">📦</div>
        <h2 class="text-2xl font-semibold text-gray-900 dark:text-white">Order Not Found</h2>
        <p class="mt-2 text-gray-600 dark:text-gray-400">The order you're looking for doesn't exist or you don't have permission to view it.</p>
        <button
          @click="router.push({ name: 'my-orders' })"
          class="mt-6 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200"
        >
          View All Orders
        </button>
      </div>

      <!-- Order Content -->
      <div v-else class="space-y-6">
        <!-- Order Status Card -->
        <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-center gap-4">
              <div :class="['p-3 rounded-lg', statusColor]">
                <component :is="statusIcon" class="w-6 h-6" />
              </div>
              <div>
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
                  Order {{ order.status.charAt(0).toUpperCase() + order.status.slice(1) }}
                </h3>
                <p class="text-sm text-gray-600 dark:text-gray-400">
                  Placed on {{ formatDate(order.createdAt) }}
                </p>
              </div>
            </div>
            
            <div class="flex flex-col sm:flex-row gap-3">
              <div class="text-right">
                <p class="text-2xl font-bold text-gray-900 dark:text-white">{{ formatPrice(order.totalAmount) }}</p>
                <p class="text-sm text-gray-600 dark:text-gray-400">Total amount</p>
              </div>
              <button
                v-if="canCancel"
                @click="cancelOrder"
                :disabled="isLoading"
                class="px-4 py-2 border border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Cancel Order
              </button>
            </div>
          </div>
        </div>

        <div class="lg:grid lg:grid-cols-12 lg:gap-6">
          <!-- Order Items -->
          <div class="lg:col-span-8">
            <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div class="p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Order Items</h2>
              </div>
              
              <div class="divide-y divide-gray-200 dark:divide-gray-700">
                <div v-for="item in order.items" :key="item.id" class="p-6">
                  <div class="flex gap-4">
                    <!-- Product Image -->
                    <div class="flex-shrink-0">
                      <img
                        :src="item.product?.productImages?.[0]?.url || 'https://www.merchakroofgarden.intoweb.me/imgs/no_image.png'"
                        :alt="item.product?.title"
                        class="w-20 h-20 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
                      />
                    </div>
                    
                    <!-- Product Details -->
                    <div class="flex-1">
                      <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div>
                          <h3 class="font-semibold text-gray-900 dark:text-white">{{ item.product?.title }}</h3>
                          <p class="text-sm text-gray-600 dark:text-gray-400">{{ item.product?.brand?.name }}</p>
                        </div>
                        <p class="text-lg font-bold text-gray-900 dark:text-white">{{ formatPrice(item.price) }}</p>
                      </div>
                      
                      <div class="mt-4 flex items-center justify-between">
                        <div>
                          <p class="text-sm text-gray-600 dark:text-gray-400">Quantity: {{ item.quantity }}</p>
                          <p class="text-sm text-gray-600 dark:text-gray-400">SKU: {{ item.productId.slice(-8) }}</p>
                        </div>
                        <p class="text-lg font-semibold text-gray-900 dark:text-white">
                          {{ formatPrice(item.price * item.quantity) }}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <!-- Order Summary -->
              <div class="p-6 border-t border-gray-200 dark:border-gray-700">
                <div class="space-y-3">
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600 dark:text-gray-400">Subtotal</span>
                    <span class="font-medium text-gray-900 dark:text-white">
                      {{ formatPrice(order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)) }}
                    </span>
                  </div>
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600 dark:text-gray-400">Tax (10%)</span>
                    <span class="font-medium text-gray-900 dark:text-white">
                      {{ formatPrice(order.totalAmount * 0.1) }}
                    </span>
                  </div>
                  <div class="flex justify-between text-sm">
                    <span class="text-gray-600 dark:text-gray-400">Shipping</span>
                    <span class="font-medium text-gray-900 dark:text-white">
                      {{ formatPrice(order.totalAmount * 0.9 - order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)) }}
                    </span>
                  </div>
                  
                  <div class="pt-3 border-t border-gray-200 dark:border-gray-700">
                    <div class="flex justify-between">
                      <span class="text-base font-semibold text-gray-900 dark:text-white">Total</span>
                      <span class="text-xl font-bold text-gray-900 dark:text-white">{{ formatPrice(order.totalAmount) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Order Information -->
          <div class="mt-6 lg:mt-0 lg:col-span-4">
            <div class="space-y-6">
              <!-- Shipping Address -->
              <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <div class="flex items-center gap-3 mb-4">
                  <MapPinIcon class="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <h3 class="font-semibold text-gray-900 dark:text-white">Shipping Address</h3>
                </div>
                <div class="text-sm text-gray-600 dark:text-gray-400">
                  <p class="font-medium text-gray-900 dark:text-white">{{ order.shippingAddress?.address1 }}</p>
                  <p>{{ order.shippingAddress?.address2 }}</p>
                  <p>{{ order.shippingAddress?.city }}, {{ order.shippingAddress?.state }} {{ order.shippingAddress?.zipcode }}</p>
                  <p>{{ order.shippingAddress?.countryCode }}</p>
                </div>
              </div>

              <!-- Billing Address -->
              <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <div class="flex items-center gap-3 mb-4">
                  <CreditCardIcon class="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <h3 class="font-semibold text-gray-900 dark:text-white">Billing Address</h3>
                </div>
                <div class="text-sm text-gray-600 dark:text-gray-400">
                  <p class="font-medium text-gray-900 dark:text-white">{{ order.billingAddress?.address1 }}</p>
                  <p>{{ order.billingAddress?.address2 }}</p>
                  <p>{{ order.billingAddress?.city }}, {{ order.billingAddress?.state }} {{ order.billingAddress?.zipcode }}</p>
                  <p>{{ order.billingAddress?.countryCode }}</p>
                </div>
              </div>

              <!-- Order Timeline -->
              <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 class="font-semibold text-gray-900 dark:text-white mb-4">Order Timeline</h3>
                <div class="space-y-4">
                  <div class="flex gap-3">
                    <div class="flex-shrink-0">
                      <div class="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <CheckCircleIcon class="w-4 h-4 text-green-600 dark:text-green-400" />
                      </div>
                    </div>
                    <div>
                      <p class="font-medium text-gray-900 dark:text-white">Order Placed</p>
                      <p class="text-sm text-gray-600 dark:text-gray-400">{{ formatDate(order.createdAt) }}</p>
                    </div>
                  </div>
                  
                  <div v-if="order.status === 'cancelled'" class="flex gap-3">
                    <div class="flex-shrink-0">
                      <div class="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                        <XCircleIcon class="w-4 h-4 text-red-600 dark:text-red-400" />
                      </div>
                    </div>
                    <div>
                      <p class="font-medium text-gray-900 dark:text-white">Order Cancelled</p>
                      <p class="text-sm text-gray-600 dark:text-gray-400">{{ formatDate(order.updatedAt) }}</p>
                    </div>
                  </div>
                  
                  <div v-if="['delivered', 'shipped'].includes(order.status)" class="flex gap-3">
                    <div class="flex-shrink-0">
                      <div class="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <TruckIcon class="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      </div>
                    </div>
                    <div>
                      <p class="font-medium text-gray-900 dark:text-white">
                        {{ order.status === 'shipped' ? 'Shipped' : 'Delivered' }}
                      </p>
                      <p class="text-sm text-gray-600 dark:text-gray-400">
                        {{ formatDate(order.updatedAt) }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Need Help Section -->
        <div class="bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 p-6">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 class="font-semibold text-blue-900 dark:text-blue-300">Need help with your order?</h3>
              <p class="text-sm text-blue-800 dark:text-blue-400 mt-1">
                Our customer support team is here to help you.
              </p>
            </div>
            <div class="flex gap-3">
              <button
                @click="router.push({ name: 'contact' })"
                class="px-4 py-2 border border-blue-600 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:border-blue-500 dark:hover:bg-blue-900/30 font-medium rounded-lg transition-colors"
              >
                Contact Support
              </button>
              <button
                @click="router.push({ name: 'faq' })"
                class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                View FAQs
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </UserLayouts>
</template>