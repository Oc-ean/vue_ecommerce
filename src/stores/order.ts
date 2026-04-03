import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { OrderService } from '@/services/orderService'
import type { 
  Order, 
  OrderItem 
} from '@/types/models'

// Type for CreateOrderPayload to match service
interface CreateOrderPayload {
  userId: string
  shippingAddressId?: string
  billingAddressId?: string
  items: Array<{
    productId: string
    quantity: number
    price: number
  }>
}

export const useOrderStore = defineStore('order', () => {
  const orders = ref<Map<string, Order>>(new Map())
  const searchedOrders = ref<Order[] | null>(null)
  const currentOrder = ref<Order | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const orderService = new OrderService()

  // Computed
  const allOrders = computed(() => Array.from(orders.value.values()))
  const visibleOrders = computed(() => 
    searchedOrders.value ?? allOrders.value
  )
  
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => error.value !== null)
  
  const pendingOrders = computed(() => 
    allOrders.value.filter(order => order.status === 'pending')
  )
  
  const processingOrders = computed(() => 
    allOrders.value.filter(order => order.status === 'processing')
  )
  
  const completedOrders = computed(() => 
    allOrders.value.filter(order => 
      ['shipped', 'delivered'].includes(order.status)
    )
  )

  const cancelledOrders = computed(() => 
    allOrders.value.filter(order => order.status === 'cancelled')
  )

  const totalSpent = computed(() => 
    allOrders.value.reduce((sum, order) => sum + order.totalAmount, 0)
  )

  const getOrderById = computed(() => (id: string) => orders.value.get(id))

  // Actions
  async function fetchUserOrders(userId: string, status?: Order['status'] | Order['status'][]) {
    loading.value = true
    error.value = null
    try {

      const fetchedOrders = await orderService.getOrdersByUser(userId, status)
      
      fetchedOrders.forEach(order => {
        orders.value.set(order.id, order)
      })
      
      return fetchedOrders
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch orders'
      console.error('Error fetching orders:', err)
      throw err
    } finally {
      loading.value = false
    }
  }


  async function fetchOrderById(id: string) {
    loading.value = true
    error.value = null
    try {

    console.log('Fetching orderby ID:', id)
      const order = await orderService.getOrderWithRelations(id)
              console.log('Fetched order:', order)

      if (order) {
        orders.value.set(id, order)
        currentOrder.value = order

        console.log('Fetched order:', order)
      }
      return order
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch order'
      console.error('Error fetching order:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createOrder(orderData: CreateOrderPayload) {
    loading.value = true
    error.value = null
    try {
      const order = await orderService.createOrder(orderData)
      
      orders.value.set(order.id, order)
      currentOrder.value = order
      
      return order
    } catch (err: any) {
      error.value = err.message || 'Failed to create order'
      console.error('Error creating order:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateOrderStatus(orderId: string, status: Order['status']) {
    loading.value = true
    error.value = null
    try {
      const updatedOrder = await orderService.updateOrderStatus(orderId, status)
      
      orders.value.set(orderId, updatedOrder)
      
      if (currentOrder.value?.id === orderId) {
        currentOrder.value = updatedOrder
      }
      
      return updatedOrder
    } catch (err: any) {
      error.value = err.message || 'Failed to update order status'
      console.error('Error updating order status:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function cancelOrder(orderId: string) {
    loading.value = true
    error.value = null
    try {
      const cancelledOrder = await orderService.cancelOrder(orderId)
      
      // Update local state
      orders.value.set(orderId, cancelledOrder)
      
      if (currentOrder.value?.id === orderId) {
        currentOrder.value = cancelledOrder
      }
      
      return cancelledOrder
    } catch (err: any) {
      error.value = err.message || 'Failed to cancel order'
      console.error('Error cancelling order:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchOrderSummary(userId: string) {
    loading.value = true
    error.value = null
    try {
      return await orderService.getOrderSummary(userId)
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch order summary'
      console.error('Error fetching order summary:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function searchOrders(userId: string, searchTerm: string, limit: number = 20) {
    loading.value = true
    error.value = null
    try {
      const trimmedTerm = searchTerm.trim()
      
      if (!trimmedTerm) {
        searchedOrders.value = null
        return []
      }
      
      const results = await orderService.searchOrders(userId, searchTerm, limit)
      
      if (results.length === 0) {
        searchedOrders.value = []
        return []
      }
      
      searchedOrders.value = results
      return results
    } catch (err: any) {
      error.value = err.message || 'Failed to search orders'
      console.error('Error searching orders:', err)
      searchedOrders.value = []
      return []
    } finally {
      loading.value = false
    }
  }

  function getOrderItems(orderId: string): OrderItem[] {
    const order = orders.value.get(orderId)
    return order?.items || []
  }

  function clearCurrentOrder() {
    currentOrder.value = null
  }

  function clearError() {
    error.value = null
  }

  function clearSearch() {
    searchedOrders.value = null
  }

  function clearOrders() {
    orders.value.clear()
    currentOrder.value = null
  }

  // Helper to create order payload from cart items
  function createOrderPayloadFromCart(
    userId: string,
    shippingAddressId: string,
    billingAddressId?: string,
    cartItems?: Array<{ productId: string; quantity: number; price: number }>
  ): CreateOrderPayload {
    return {
      userId,
      shippingAddressId,
      billingAddressId,
      items: cartItems || []
    }
  }

  return {
    // State
    orders,
    currentOrder,
    searchedOrders,
    loading,
    error,

    // Computed
    allOrders,
    visibleOrders,
    isLoading,
    hasError,
    pendingOrders,
    processingOrders,
    completedOrders,
    cancelledOrders,
    totalSpent,
    getOrderById,

    // Actions
    fetchUserOrders,
    fetchOrderById,
    createOrder,
    updateOrderStatus,
    cancelOrder,
    fetchOrderSummary,
    searchOrders,
    getOrderItems,
    clearCurrentOrder,
    clearError,
    clearSearch,
    clearOrders,
    createOrderPayloadFromCart
  }
}, {
  persist: {
    key: 'order-store',
    paths: ['orders', 'currentOrder'],
    storage: localStorage,
    serializer: {
      deserialize: (state: string): any => {
        const parsed = JSON.parse(state) as any

        // Convert Maps from serialized objects
        if (parsed.orders && !(parsed.orders instanceof Map)) {
          parsed.orders = new Map(Object.entries(parsed.orders))
        }

        // Convert date strings back to Date objects
        if (parsed.currentOrder) {
          parsed.currentOrder.createdAt = new Date(parsed.currentOrder.createdAt)
          parsed.currentOrder.updatedAt = new Date(parsed.currentOrder.updatedAt)
          
          // Convert order items dates
          if (parsed.currentOrder.items) {
            parsed.currentOrder.items = parsed.currentOrder.items.map((item: any) => ({
              ...item,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt)
            }))
          }
          
          // Convert address dates
          if (parsed.currentOrder.shippingAddress) {
            parsed.currentOrder.shippingAddress.createdAt = new Date(parsed.currentOrder.shippingAddress.createdAt)
            parsed.currentOrder.shippingAddress.updatedAt = new Date(parsed.currentOrder.shippingAddress.updatedAt)
          }
          
          if (parsed.currentOrder.billingAddress) {
            parsed.currentOrder.billingAddress.createdAt = new Date(parsed.currentOrder.billingAddress.createdAt)
            parsed.currentOrder.billingAddress.updatedAt = new Date(parsed.currentOrder.billingAddress.updatedAt)
          }
        }

        return parsed
      },
      serialize: (state: any) => JSON.stringify(state),
    },
  },
} as any)