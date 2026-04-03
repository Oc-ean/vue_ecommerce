import { defineStore, type StateTree, } from 'pinia'
import { ref, computed, watch } from 'vue'
import { CartService } from '@/services/cartService'
import type { CartItem } from '@/types/models'
import { pa } from 'element-plus/es/locales.mjs'

export const useCartStore = defineStore('cart', () => {
  const cartItems = ref<Map<string, CartItem>>(new Map())
  const guestCartItems = ref<Map<string, CartItem>>(new Map())
  const loading = ref(false)
  const error = ref<string | null>(null)

  const cartService = new CartService()



  const ensureMap = (value: any): Map<string, CartItem> => {
    if (value instanceof Map) {
      return value
    }
    if (value && typeof value === 'object') {
      return new Map(Object.entries(value))
    }
    return new Map()
  }

  const items = computed(() => {
     const authItems = cartItems.value instanceof Map 
      ? Array.from(cartItems.value.values()) 
      : []
    const guestItems = guestCartItems.value instanceof Map 
      ? Array.from(guestCartItems.value.values()) 
      : []
    
    return authItems.length > 0 ? authItems : guestItems
  })

    const itemCount = computed(() =>
    items.value.reduce((total, item) => total + item.quantity, 0)
  )

 const isEmpty = computed(() => {
    const authSize = cartItems.value instanceof Map ? cartItems.value.size : 0
    const guestSize = guestCartItems.value instanceof Map ? guestCartItems.value.size : 0
    return authSize === 0 && guestSize === 0
  })

     const isLoading = computed(() => loading.value)
  const hasError = computed(() => error.value !== null)

  const isGuestCart = computed(() => {
    const authSize = cartItems.value instanceof Map ? cartItems.value.size : 0
    const guestSize = guestCartItems.value instanceof Map ? guestCartItems.value.size : 0
    return authSize === 0 && guestSize > 0
  })



  // Group items by product for display
  const groupedItems = computed(() => {
    const grouped = new Map<string, CartItem & { subtotal: number, isGuestItem?: boolean }>()

      const guestMap = ensureMap(guestCartItems.value)

    items.value.forEach(item => {
      const key = item.productId
      const isGuestItem = guestMap.has(item.id)

      if (grouped.has(key)) {
        const existing = grouped.get(key)!
        existing.quantity += item.quantity
        existing.subtotal = existing.quantity * (item.product?.price || 0)
      } else {
        grouped.set(key, {
          ...item,
          subtotal: item.quantity * (item.product?.price || 0),
          isGuestItem
        })
      }
    })

    return Array.from(grouped.values())
  })

  async function fetchCart(userId: string) {
    loading.value = true
    error.value = null
    try {
      const items = await cartService.getUserCart(userId)
      cartItems.value = new Map(items.map(item => [item.id, item]))
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch cart'
      console.error('Error fetching cart:', err)
    } finally {
      loading.value = false
    }
  }

  async function addToCart(productId: string, quantity: number = 1, userId?: string) {
    loading.value = true
    error.value = null
    try {
      if (userId) {
        // Authenticated user - save to Firebase
        const cartItem = await cartService.addToCart(userId, productId, quantity)
        if (cartItem) {
          cartItems.value.set(cartItem.id, cartItem)
        }
        return cartItem
      } else {
       // Check if product already exists in guest cart
               console.log('=== Adding to Guest Cart ===')

        // Ensure guestCartItems is a Map
        guestCartItems.value = ensureMap(guestCartItems.value)
        const existingItem = Array.from(guestCartItems.value.values())
          .find(item => item.productId === productId)
        
        if (existingItem) {
          // Update existing item quantity
          const updatedItem: CartItem = {
            ...existingItem,
            quantity: existingItem.quantity + quantity,
            updatedAt: new Date(),
          }
          guestCartItems.value.set(existingItem.id, updatedItem)
          return updatedItem
        } else {
          // Create new guest cart item
          const guestItemId = `guest_${productId}_${Date.now()}`
          const guestItem: CartItem = {
            id: guestItemId,
            productId,
            quantity,
            userId: '',
            createdAt: new Date(),
            updatedAt: new Date(),
          }
          
          guestCartItems.value.set(guestItemId, guestItem)
          console.log('Guest cart items:', Array.from(guestCartItems.value.values()))
        return guestItem
      }
    }
    
    } catch (err: any) {
      error.value = err.message || 'Failed to add item to cart'
      console.error('Error adding item to cart:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateQuantity(cartItemId: string, quantity: number, userId?: string) {
    loading.value = true
    error.value = null
    try {
      if (userId && !cartItemId.startsWith('guest_')) {
        // Authenticated user - update in Firebase
        const updatedItem = await cartService.updateQuantity(cartItemId, quantity)

        if (updatedItem) {
          cartItems.value.set(updatedItem.id, updatedItem)
        } else {
          // Item was deleted (quantity <= 0)
          cartItems.value.delete(cartItemId)
        }

        return updatedItem
      } else {
                guestCartItems.value = ensureMap(guestCartItems.value)

        if (guestCartItems.value.has(cartItemId)) {
          if (quantity <= 0) {
            guestCartItems.value.delete(cartItemId)
            return null
          } else {
            const existingItem = guestCartItems.value.get(cartItemId)!
            const updatedItem = {
              ...existingItem,
              quantity,
              updatedAt: new Date(),
            }
            guestCartItems.value.set(cartItemId, updatedItem)
            return updatedItem
          }
        }
        return null
      }
    } catch (err: any) {
      error.value = err.message || 'Failed to update quantity'
      console.error('Error updating quantity:', err)
      throw err
    } finally {
      loading.value = false
    }
  }
  async function incrementQuantity(cartItemId: string, userId?: string) {
    const item = cartItems.value.get(cartItemId) || guestCartItems.value.get(cartItemId)
    if (item) {
      return updateQuantity(cartItemId, item.quantity + 1, userId)
    }
  }

  async function decrementQuantity(cartItemId: string, userId?: string) {
    const item = cartItems.value.get(cartItemId) || guestCartItems.value.get(cartItemId)
    if (item && item.quantity > 1) {
      return updateQuantity(cartItemId, item.quantity - 1, userId)
    } else if (item && item.quantity === 1) {
      return removeFromCart(cartItemId, userId)
    }
  }

  async function removeFromCart(cartItemId: string, userId?: string) {
    loading.value = true
    error.value = null

    try {
      if (userId && !cartItemId.startsWith('guest_')) {
        // Authenticated user - delete from Firebase
        await cartService.delete(cartItemId)
        cartItems.value.delete(cartItemId)
      } else {
        // Guest user - delete from local state
                guestCartItems.value = ensureMap(guestCartItems.value)

        guestCartItems.value.delete(cartItemId)
      }
    } catch (err: any) {
      error.value = err.message || 'Failed to remove item from cart'
      console.error('Error removing item from cart:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function clearCart(userId?: string) {
    loading.value = true
    error.value = null

    try {
      if (userId) {
        // Authenticated user - clear from Firebase
        await cartService.clearUserCart(userId)
        cartItems.value.clear()
      } else {
        // Guest user - clear local state
        guestCartItems.value.clear()
      }
    } catch (err: any) {
      error.value = err.message || 'Failed to clear cart'
      console.error('Error clearing cart:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function mergeGuestCart(userId: string) {
    loading.value = true
    error.value = null

    try {
            guestCartItems.value = ensureMap(guestCartItems.value)

      const guestItems = Array.from(guestCartItems.value.values())

      if (guestItems.length === 0) {
        return
      }

      const userCart = await cartService.getUserCart(userId)
      const userCartMap = new Map(userCart.map(item => [item.productId, item]))

      // Merge guest items into user cart
      const mergePromises = guestItems.map(async (guestItem) => {
        const existingUserItem = userCartMap.get(guestItem.productId)

        if (existingUserItem) {
          // Update existing item quantity
          const totalQuantity = existingUserItem.quantity + guestItem.quantity
          return cartService.updateQuantity(existingUserItem.id, totalQuantity)
        } else {
          // Add new item to user cart
          return cartService.addToCart(userId, guestItem.productId, guestItem.quantity)
        }
      })

      await Promise.all(mergePromises)

      // Clear guest cart
      guestCartItems.value.clear()

      // Refresh user cart
      await fetchCart(userId)

    } catch (err: any) {
      error.value = err.message || 'Failed to merge guest cart'
      console.error('Error merging guest cart:', err)
      throw err
    } finally {
      loading.value = false
    }
  }


  async function syncCart(localCartItems: CartItem[], userId: string) {
    loading.value = true
    error.value = null
    try {
      // Merge local cart items with server cart
      const serverCart = await cartService.getUserCart(userId)
      const serverCartMap = new Map(serverCart.map(item => [item.productId, item]))

      const syncPromises = localCartItems.map(async (localItem) => {
        const serverItem = serverCartMap.get(localItem.productId)

        if (serverItem) {
          // Update server quantity
          const totalQuantity = serverItem.quantity + localItem.quantity
          return cartService.updateQuantity(serverItem.id, totalQuantity)
        } else {
          // Add to server
          return cartService.addToCart(userId, localItem.productId, localItem.quantity)
        }
      })

      await Promise.all(syncPromises)

      // Refresh cart from server
      await fetchCart(userId)
    } catch (err: any) {
      error.value = err.message || 'Failed to sync cart'
      console.error('Error syncing cart:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  function getItemByProductId(productId: string) {
    return items.value.find(item => item.productId === productId)
  }

  function clearError() {
    error.value = null
  }

  function clearGuestCart() {
    guestCartItems.value.clear()
  }

  function clearCartLocal() {
    cartItems.value.clear()
  }


  // Initialize from localStorage
  function initFromStorage() {
    const savedGuestCart = localStorage.getItem('guest_cart')
    if (savedGuestCart) {
      try {
        const parsed = JSON.parse(savedGuestCart)
        guestCartItems.value = ensureMap(parsed)
      } catch (err) {
        console.error('Error loading guest cart from localStorage:', err)
                guestCartItems.value = new Map()

      }
    }
  }

  // Save guest cart to localStorage whenever it changes
 watch(
    () => guestCartItems.value instanceof Map ? Array.from(guestCartItems.value.entries()) : [],
    (guestItems) => {
      if (guestItems.length > 0) {
        const serialized = Object.fromEntries(guestItems)
        localStorage.setItem('guest_cart', JSON.stringify(serialized))
      } else {
        localStorage.removeItem('guest_cart')
      }
    },
    { deep: true }
  )
  initFromStorage()


  return {
    // State
    cartItems,
    guestCartItems,
    loading,
    error,

    // Getters
    items,
    itemCount,
    
    isEmpty,
    isLoading,
    hasError,
    isGuestCart,
    groupedItems,

    // Actions
    fetchCart,
    addToCart,
    updateQuantity,
    incrementQuantity,
    decrementQuantity,
    removeFromCart,
    clearCart,
    syncCart,
    mergeGuestCart,
    getItemByProductId,
    clearError,
    clearCartLocal,
    clearGuestCart,
    initFromStorage
    ,
  }
}, {
  persist: {
    key: 'cart-store',
    paths: ['cartItems'],
    storage: localStorage,
    serializer: {
      // Called when loading the store from storage
      deserialize: (state: string): any => { 
        const parsed = JSON.parse(state) as any

        if (parsed.cartItems && !(parsed.cartItems instanceof Map)) {
          // This conversion is the heart of the fix:
          parsed.cartItems = new Map(Object.entries(parsed.cartItems));
        }

        return parsed; 
      },
      serialize: (state: any) => JSON.stringify(state),
    },


  },
} as any)