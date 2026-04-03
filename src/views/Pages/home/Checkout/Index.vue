<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import Swal from 'sweetalert2'
import UserLayouts from '../Layouts/UserLayouts.vue'
import { useCartStore } from '@/stores/cart'
import { useOrderStore } from '@/stores/order'
import { useAuthStore } from '@/stores/auth'
import { useUserStore } from '@/stores/user'
import { useProductStore } from '@/stores/product'
import type { UserAddress } from '@/types/models'

import {
  CreditCardIcon,
  MapPinIcon,
  TruckIcon,
  ShieldCheckIcon,
  ChevronRightIcon,
  PlusIcon,
  CheckCircleIcon
} from '@heroicons/vue/24/outline'

const router = useRouter()
const cartStore = useCartStore()
const orderStore = useOrderStore()
const authStore = useAuthStore()
const addressStore = useUserStore()
const userStore = useUserStore()
const productStore = useProductStore()

const isLoading = ref(false)
const activeStep = ref(1)
const selectedShippingAddressId = ref<string>('')
const selectedBillingAddressId = ref<string>('')
const useShippingForBilling = ref(true)
const shippingMethod = ref<'standard' | 'express'>('standard')
const paymentMethod = ref<'card' | 'paypal' | 'applepay'>('card')
const cardDetails = ref({ number: '', name: '', expiry: '', cvv: '' })
const orderNotes = ref('')
const showAddressForm = ref(false)
const newAddress = ref({
  type: 'shipping' as 'shipping' | 'billing',
  address1: '',
  address2: '',
  city: '',
  state: '',
  zipcode: '',
  countryCode: 'US',
  isMain: false
})

const addresses = ref<UserAddress[]>([])

const paymentMethods = [
  { id: 'card', label: 'Credit Card', icon: CreditCardIcon },
  { id: 'paypal', label: 'PayPal', icon: CreditCardIcon },
  { id: 'applepay', label: 'Apple Pay', icon: CreditCardIcon },
] as const
type PaymentMethod = typeof paymentMethods[number]['id']

// ─── Computed ─────────────────────────────────────────────────────────────────
const cartItems = computed(() => cartStore.groupedItems)

const subtotal = computed(() =>
  cartItems.value.reduce((sum, item) => {
    const price = productStore.getProductById(item.productId)?.price ?? 0
    return sum + price * item.quantity
  }, 0)
)

const tax = computed(() => subtotal.value * 0.1)
const shippingCost = computed(() =>
  shippingMethod.value === 'express' ? 9.99 : subtotal.value > 50 ? 0 : 5.99
)
const total = computed(() => subtotal.value + tax.value + shippingCost.value)

const userId = computed(() => authStore.user?.id ?? '')

// Keep local addresses in sync with the store
watch(
  () => userId.value ? userStore.getUserAddresses(userId.value) : [],
  (newAddresses) => { addresses.value = newAddresses },
  { immediate: true }
)

// FIX: A shipping address can have type 'shipping' OR null (per your DB schema).
// We show all addresses in shipping step and all in billing step — let the user
// decide. Filter only when a type is explicitly set to avoid hiding addresses.
const shippingAddresses = computed(() =>
  addresses.value.filter(a => !a.type || a.type === 'shipping')
)
const billingAddresses = computed(() =>
  addresses.value.filter(a => !a.type || a.type === 'billing')
)

const selectedShippingAddress = computed(() =>
  addresses.value.find(a => a.id === selectedShippingAddressId.value)
)

const selectedBillingAddress = computed(() =>
  useShippingForBilling.value
    ? selectedShippingAddress.value
    : addresses.value.find(a => a.id === selectedBillingAddressId.value)
)

const canProceedToNextStep = computed(() => {
  switch (activeStep.value) {
    case 1: return !!selectedShippingAddressId.value
    case 2: return useShippingForBilling.value || !!selectedBillingAddressId.value
    case 3: return validatePaymentDetails()
    default: return true
  }
})

const shippingMethods = computed(() => [
  {
    id: 'standard' as const,
    name: 'Standard Shipping',
    price: subtotal.value > 50 ? 'FREE' : '$5.99',
    delivery: '5-7 business days',
    selected: shippingMethod.value === 'standard',
  },
  {
    id: 'express' as const,
    name: 'Express Shipping',
    price: '$9.99',
    delivery: '2-3 business days',
    selected: shippingMethod.value === 'express',
  },
])

// ─── Methods ──────────────────────────────────────────────────────────────────
const formatPrice = (price: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price)

const formatAddress = (address: UserAddress | undefined) => {
  if (!address) return ''
  return [
    address.address1,
    address.address2,
    address.city,
    address.state,
    address.zipcode,
  ]
    .filter(Boolean)
    .join(', ')
}

const validatePaymentDetails = () => {
  if (paymentMethod.value !== 'card') return true
  return (
    cardDetails.value.number.replace(/\s/g, '').length === 16 &&
    cardDetails.value.name.trim().length > 0 &&
    cardDetails.value.expiry.length === 5 &&
    cardDetails.value.cvv.length === 3
  )
}

const nextStep = () => { if (canProceedToNextStep.value && activeStep.value < 4) activeStep.value++ }
const prevStep = () => { if (activeStep.value > 1) activeStep.value-- }

const selectShippingAddress = (addressId: string) => {
  selectedShippingAddressId.value = addressId
}

const addNewAddress = async () => {
  if (!authStore.user) return
  try {
    isLoading.value = true
    const added = await userStore.addUserAddress(authStore.user.id, newAddress.value)

    showAddressForm.value = false
    resetNewAddressForm()

    if (added.type === 'shipping' || !added.type) {
      selectedShippingAddressId.value = added.id
    } else if (added.type === 'billing') {
      selectedBillingAddressId.value = added.id
    }

    Swal.fire({ toast: true, position: 'top-end', title: 'Address Added!', icon: 'success', timer: 2000, showConfirmButton: false })
  } catch (error) {
    console.error('Error adding address:', error)
    Swal.fire({ title: 'Error', text: 'Failed to add address', icon: 'error' })
  } finally {
    isLoading.value = false
  }
}

const resetNewAddressForm = () => {
  newAddress.value = { type: 'shipping', address1: '', address2: '', city: '', state: '', zipcode: '', countryCode: 'US', isMain: false }
}

const placeOrder = async () => {
  if (!authStore.user) {
    Swal.fire({ title: 'Error', text: 'You must be logged in to place an order', icon: 'error' })
    return
  }

  if (!selectedShippingAddressId.value) {
    Swal.fire({ title: 'Error', text: 'Please select a shipping address', icon: 'error' })
    return
  }

  if (!useShippingForBilling.value && !selectedBillingAddressId.value) {
    Swal.fire({ title: 'Error', text: 'Please select a billing address', icon: 'error' })
    return
  }

  if (cartItems.value.length === 0) {
    Swal.fire({ title: 'Error', text: 'Your cart is empty', icon: 'error' })
    return
  }

  try {
    isLoading.value = true

    const orderItems = cartItems.value.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      // FIX: Use the actual product price, not 0 as fallback for a real order
      price: productStore.getProductById(item.productId)?.price ?? 0,
    }))

    // FIX: When useShippingForBilling is true, pass the SAME shippingAddressId
    // as billingAddressId. Both FK columns accept any user_address id regardless
    // of address type — the type field is just a label.
    const billingAddressId = useShippingForBilling.value
      ? selectedShippingAddressId.value   // reuse shipping address as billing
      : selectedBillingAddressId.value

    console.log('[Checkout] Creating order with:', {
      userId: authStore.user.id,
      shippingAddressId: selectedShippingAddressId.value,
      billingAddressId,
      itemCount: orderItems.length,
    })

    const order = await orderStore.createOrder({
      userId: authStore.user.id,
      shippingAddressId: selectedShippingAddressId.value,
      billingAddressId,
      items: orderItems,
    })

    // Clear cart after successful order
    await cartStore.clearCart(authStore.user.id)

    Swal.fire({
      title: 'Order Placed!',
      text: 'Your order has been placed successfully',
      icon: 'success',
      confirmButtonText: 'View Order',
      timer: 3000,
      timerProgressBar: true,
    })

    router.push({ name: 'order-details', params: { orderId: order.id } })
  } catch (error: any) {
    console.error('[Checkout] Error placing order:', error)
    Swal.fire({
      title: 'Order Failed',
      text: error?.message || 'There was an error placing your order. Please try again.',
      icon: 'error',
    })
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  if (!authStore.isAuthenticated) {
    router.push({ name: 'login' })
    return
  }

  isLoading.value = true
  try {
    const uid = authStore.user!.id

    await Promise.all([
      cartStore.fetchCart(uid),
      addressStore.fetchUserAddresses(uid),
      productStore.fetchProductsWithRelations(),
    ])

    await nextTick()

    const defaultShipping = shippingAddresses.value.find(a => a.isMain) ?? shippingAddresses.value[0]
    if (defaultShipping) selectedShippingAddressId.value = defaultShipping.id

    const defaultBilling = billingAddresses.value.find(a => a.isMain) ?? billingAddresses.value[0]
    if (defaultBilling) selectedBillingAddressId.value = defaultBilling.id

  } catch (error) {
    console.error('Error loading checkout data:', error)
    Swal.fire({ title: 'Error', text: 'Failed to load checkout data. Please refresh.', icon: 'error' })
  } finally {
    isLoading.value = false
  }
})

watch(() => cartStore.isEmpty, (isEmpty) => {
  if (isEmpty) {
    Swal.fire({ title: 'Cart Empty', text: 'Your cart is empty. Redirecting to products...', icon: 'info', timer: 2000, showConfirmButton: false })
      .then(() => router.push({ name: 'products' }))
  }
})
</script>

<template>
  <UserLayouts>
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 mb-10">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white">Checkout</h1>
        <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Complete your purchase
        </p>
      </div>

      <div class="mb-8">
        <div class="flex items-center justify-between">
          <div v-for="step in [
            { number: 1, label: 'Shipping', icon: TruckIcon },
            { number: 2, label: 'Billing', icon: MapPinIcon },
            { number: 3, label: 'Payment', icon: CreditCardIcon },
            { number: 4, label: 'Review', icon: CheckCircleIcon }
          ]" :key="step.number" class="flex items-center flex-1">
            <div class="flex items-center">
              <div :class="[
                'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                step.number < activeStep
                  ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-300'
                  : step.number === activeStep
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
              ]">
                <component :is="step.number < activeStep ? CheckCircleIcon : step.icon" class="w-5 h-5" />
              </div>
              <div class="ml-3 hidden sm:block">
                <p class="text-xs text-gray-500 dark:text-gray-400">Step {{ step.number }}</p>
                <p class="text-sm font-medium text-gray-900 dark:text-white">{{ step.label }}</p>
              </div>
            </div>
            <div v-if="step.number < 4" class="flex-1 h-0.5 mx-4"
              :class="step.number < activeStep ? 'bg-green-600' : 'bg-gray-200 dark:bg-gray-700'"></div>
          </div>
        </div>
      </div>

      <div class="lg:grid lg:grid-cols-12 lg:gap-8">
        <!-- Checkout Form -->
        <div class="lg:col-span-8">
          <div class="space-y-8">
            <!-- Step 1: Shipping Address -->
            <div v-if="activeStep === 1"
              class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div class="flex items-center gap-3 mb-6">
                <TruckIcon class="w-6 h-6 text-blue-600" />
                <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Shipping Address</h2>
              </div>

              <!-- Address Selection -->
              <div class="space-y-4">
                <div v-for="address in shippingAddresses" :key="address.id" @click="selectShippingAddress(address.id)"
                  :class="[
                    'p-4 border rounded-lg cursor-pointer transition-colors',
                    selectedShippingAddressId === address.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  ]">
                  <div class="flex items-start justify-between">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="font-medium text-gray-900 dark:text-white">{{ address.address1 }}</span>
                        <span v-if="address.isMain"
                          class="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 text-xs rounded">
                          Default
                        </span>
                      </div>
                      <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">{{ formatAddress(address) }}</p>
                    </div>
                    <div v-if="selectedShippingAddressId === address.id" class="text-blue-600">
                      <CheckCircleIcon class="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Add New Address -->
              <button @click="showAddressForm = !showAddressForm"
                class="mt-4 w-full py-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 transition-colors flex items-center justify-center gap-2">
                <PlusIcon class="w-5 h-5" />
                Add New Address
              </button>

              <!-- New Address Form -->
              <div v-if="showAddressForm"
                class="mt-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900">
                <h3 class="font-medium text-gray-900 dark:text-white mb-4">Add New Address</h3>
                <div class="space-y-4">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address Line 1
                        *</label>
                      <input v-model="newAddress.address1" type="text"
                        class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                    <div>
                      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address Line
                        2</label>
                      <input v-model="newAddress.address2" type="text"
                        class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">City *</label>
                      <input v-model="newAddress.city" type="text"
                        class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                    <div>
                      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">State *</label>
                      <input v-model="newAddress.state" type="text"
                        class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                    <div>
                      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ZIP Code *</label>
                      <input v-model="newAddress.zipcode" type="text"
                        class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                  </div>
                  <div class="flex items-center gap-4">
                    <button @click="addNewAddress"
                      :disabled="isLoading || !newAddress.address1 || !newAddress.city || !newAddress.state || !newAddress.zipcode"
                      class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                      {{ isLoading ? 'Adding...' : 'Add Address' }}
                    </button>
                    <button @click="showAddressForm = false"
                      class="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="mt-8 flex justify-end">
                <button @click="nextStep" :disabled="!selectedShippingAddressId"
                  class="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                  Continue to Billing
                  <ChevronRightIcon class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Step 2: Billing Address -->
            <div v-if="activeStep === 2"
              class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div class="flex items-center gap-3 mb-6">
                <MapPinIcon class="w-6 h-6 text-blue-600" />
                <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Billing Address</h2>
              </div>

              <!-- Use Shipping Address Option -->
              <div class="mb-6">
                <label class="flex items-center cursor-pointer">
                  <input v-model="useShippingForBilling" type="checkbox"
                    class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500" />
                  <span class="ml-2 text-gray-900 dark:text-white">Use shipping address as billing address</span>
                </label>
              </div>

              <!-- Billing Address Selection (only if not using shipping address) -->
              <div v-if="!useShippingForBilling" class="space-y-4">
                <div v-for="address in billingAddresses" :key="address.id"
                  @click="selectedBillingAddressId = address.id" :class="[
                    'p-4 border rounded-lg cursor-pointer transition-colors',
                    selectedBillingAddressId === address.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  ]">
                  <div class="flex items-start justify-between">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="font-medium text-gray-900 dark:text-white">{{ address.address1 }}</span>
                        <span v-if="address.isMain"
                          class="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 text-xs rounded">
                          Default
                        </span>
                      </div>
                      <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">{{ formatAddress(address) }}</p>
                    </div>
                    <div v-if="selectedBillingAddressId === address.id" class="text-blue-600">
                      <CheckCircleIcon class="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Selected Address Preview -->
              <div v-if="selectedBillingAddress" class="mt-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <h3 class="font-medium text-gray-900 dark:text-white mb-2">Selected Billing Address</h3>
                <p class="text-gray-600 dark:text-gray-400">{{ formatAddress(selectedBillingAddress) }}</p>
              </div>

              <!-- Action Buttons -->
              <div class="mt-8 flex flex-wrap gap-3 sm:justify-between">
                <button @click="prevStep"
                  class=" w-full sm:w-auto px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Back
                </button>
                <button @click="nextStep" :disabled="!canProceedToNextStep"
                  class="w-full sm:w-auto px-6 py-3  bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                  Continue to Payment
                  <ChevronRightIcon class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Step 3: Payment -->
            <div v-if="activeStep === 3"
              class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div class="flex items-center gap-3 mb-6">
                <CreditCardIcon class="w-6 h-6 text-blue-600" />
                <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Payment Method</h2>
              </div>

              <!-- Payment Method Selection -->
              <div class="mb-6">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div v-for="method in paymentMethods" :key="method.id" @click="paymentMethod = method.id" :class="[
                    'p-4 border rounded-lg cursor-pointer transition-colors text-center',
                    paymentMethod === method.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  ]">
                    <div v-if="method.id === 'paypal'" class="text-blue-600 font-bold text-lg">PayPal</div>
                    <div v-else-if="method.id === 'applepay'" class="text-gray-900 dark:text-white font-bold text-lg">
                      Apple Pay</div>
                    <component v-else :is="method.icon" class="w-8 h-8 mx-auto text-gray-600 dark:text-gray-400" />
                    <span class="mt-2 block text-sm font-medium text-gray-900 dark:text-white">{{ method.label }}</span>
                  </div>
                </div>
              </div>

              <!-- Card Details Form -->
              <div v-if="paymentMethod === 'card'" class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Card Number *</label>
                  <input v-model="cardDetails.number" type="text" placeholder="1234 5678 9012 3456" maxlength="19"
                    @input="cardDetails.number = cardDetails.number.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim()"
                    class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cardholder Name
                    *</label>
                  <input v-model="cardDetails.name" type="text" placeholder="John Doe"
                    class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expiry Date *</label>
                    <input v-model="cardDetails.expiry" type="text" placeholder="MM/YY" maxlength="5"
                      @input="cardDetails.expiry = cardDetails.expiry.replace(/\D/g, '').replace(/(\d{2})(\d{0,2})/, '$1/$2').trim()"
                      class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">CVV *</label>
                    <input v-model="cardDetails.cvv" type="text" placeholder="123" maxlength="3"
                      class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>
                </div>
              </div>

              <!-- Secure Payment Notice -->
              <div class="mt-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div class="flex items-center gap-3">
                  <ShieldCheckIcon class="w-5 h-5 text-green-600 dark:text-green-400" />
                  <p class="text-sm text-green-800 dark:text-green-300">
                    Your payment information is secured with 256-bit SSL encryption
                  </p>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="mt-8 flex flex-wrap gap-3 sm:justify-between">
                <button @click="prevStep"
                  class="w-full sm:w-auto px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Back
                </button>
                <button @click="nextStep" :disabled="!canProceedToNextStep"
                  class="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                  Review Order
                  <ChevronRightIcon class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Step 4: Review -->
            <div v-if="activeStep === 4"
              class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div class="flex items-center gap-3 mb-6">
                <CheckCircleIcon class="w-6 h-6 text-blue-600" />
                <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Review Your Order</h2>
              </div>

              <!-- Shipping Information -->
              <div class="mb-6">
                <h3 class="font-medium text-gray-900 dark:text-white mb-3">Shipping Information</h3>
                <div class="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p class="font-medium text-gray-900 dark:text-white">{{ selectedShippingAddress?.address1 }}</p>
                  <p class="text-gray-600 dark:text-gray-400">{{ formatAddress(selectedShippingAddress) }}</p>
                  <div class="mt-2 text-sm">
                    <span class="text-gray-500 dark:text-gray-400">Method:</span>
                    <span class="ml-2 text-gray-900 dark:text-white">
                      {{ shippingMethod === 'express' ? 'Express Shipping (2-3 days)' : 'Standard Shipping (5-7 days)'
                      }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Billing Information -->
              <div class="mb-6">
                <h3 class="font-medium text-gray-900 dark:text-white mb-3">Billing Information</h3>
                <div class="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p class="font-medium text-gray-900 dark:text-white">{{ selectedBillingAddress?.address1 }}</p>
                  <p class="text-gray-600 dark:text-gray-400">{{ formatAddress(selectedBillingAddress) }}</p>
                  <div class="mt-2 text-sm">
                    <span class="text-gray-500 dark:text-gray-400">Payment:</span>
                    <span class="ml-2 text-gray-900 dark:text-white">
                      {{ paymentMethod === 'card' ? 'Credit Card' : paymentMethod === 'paypal' ? 'PayPal' : 'Apple Pay'
                      }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Order Notes -->
              <div class="mb-6">
                <h3 class="font-medium text-gray-900 dark:text-white mb-3">Order Notes (Optional)</h3>
                <textarea v-model="orderNotes" rows="3" placeholder="Add any special instructions for your order..."
                  class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"></textarea>
              </div>

              <!-- Terms and Conditions -->
              <div class="mb-6">
                <label class="flex items-start">
                  <input type="checkbox" class="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-blue-500" required />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    I agree to the <a href="#" class="text-blue-600 hover:underline">Terms of Service</a> and <a
                      href="#" class="text-blue-600 hover:underline">Privacy Policy</a>
                  </span>
                </label>
              </div>

              <!-- Action Buttons -->
              <div class="flex justify-between">
                <button @click="prevStep"
                  class="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Back
                </button>
                <button @click="placeOrder" :disabled="isLoading"
                  class="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                  {{ isLoading ? 'Placing Order...' : 'Place Order' }}
                  <CheckCircleIcon v-if="!isLoading" class="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Order Summary Sidebar -->
        <div class="mt-8 lg:mt-0 lg:col-span-4">
          <div
            class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 sticky top-24">
            <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Order Summary</h2>

            <!-- Items List -->
            <div class="space-y-4 mb-6">
              <div v-for="item in cartItems" :key="item.id" class="flex items-center gap-3">
                <img
                  :src="productStore.getProductById(item.productId)?.productImages?.[0]?.url || 'https://www.merchakroofgarden.intoweb.me/imgs/no_image.png'"
                  :alt="productStore.getProductById(item.productId)?.title"
                  class="w-12 h-12 object-cover rounded-lg border border-gray-200 dark:border-gray-700" />
                <div class="flex-1">
                  <p class="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">
                    {{ productStore.getProductById(item.productId)?.title }}
                  </p>
                  <p class="text-xs text-gray-600 dark:text-gray-400">Qty: {{ item.quantity }}</p>
                </div>
                <p class="text-sm font-semibold text-gray-900 dark:text-white">
                  {{ formatPrice(productStore.getProductById(item.productId)?.price || 0) }}
                </p>
              </div>
            </div>

            <!-- Shipping Method -->
            <div class="mb-4">
              <h3 class="font-medium text-gray-900 dark:text-white mb-2">Shipping Method</h3>
              <div class="space-y-2">
                <div v-for="method in shippingMethods" :key="method.id" @click="shippingMethod = method.id" :class="[
                  'p-3 border rounded-lg cursor-pointer transition-colors',
                  method.selected
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                ]">
                  <div class="flex justify-between items-center">
                    <div>
                      <p class="font-medium text-gray-900 dark:text-white">{{ method.name }}</p>
                      <p class="text-sm text-gray-600 dark:text-gray-400">{{ method.delivery }}</p>
                    </div>
                    <p class="font-semibold text-gray-900 dark:text-white">{{ method.price }}</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Price Breakdown -->
            <div class="space-y-3 mb-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div class="flex justify-between text-sm">
                <span class="text-gray-600 dark:text-gray-400">Subtotal</span>
                <span class="font-medium text-gray-900 dark:text-white">{{ formatPrice(subtotal) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-600 dark:text-gray-400">Tax (10%)</span>
                <span class="font-medium text-gray-900 dark:text-white">{{ formatPrice(tax) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-600 dark:text-gray-400">Shipping</span>
                <span class="font-medium text-gray-900 dark:text-white">
                  {{ shippingCost === 0 ? 'FREE' : formatPrice(shippingCost) }}
                </span>
              </div>

              <div v-if="subtotal < 50 && shippingCost > 0" class="text-xs text-green-600 dark:text-green-400">
                Add {{ formatPrice(50 - subtotal) }} more for free shipping!
              </div>

              <div class="pt-3 border-t border-gray-200 dark:border-gray-700">
                <div class="flex justify-between">
                  <span class="text-base font-semibold text-gray-900 dark:text-white">Total</span>
                  <span class="text-xl font-bold text-gray-900 dark:text-white">{{ formatPrice(total) }}</span>
                </div>
              </div>
            </div>

            <!-- Secure Checkout Badge -->
            <div class="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
              <div class="flex items-center gap-2">
                <ShieldCheckIcon class="w-5 h-5 text-green-600 dark:text-green-400" />
                <p class="text-xs text-gray-600 dark:text-gray-400">
                  <span class="font-medium text-gray-900 dark:text-white">Secure checkout</span> · Encrypted & safe
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </UserLayouts>
</template>