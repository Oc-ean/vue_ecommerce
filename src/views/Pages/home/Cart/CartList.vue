<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import UserLayouts from '../Layouts/UserLayouts.vue';
import { useCartStore } from '@/stores/cart';
import { useAuthStore } from '@/stores/auth';
import { useProductStore } from '@/stores/product';
import { TrashIcon, ShoppingBagIcon } from '@heroicons/vue/24/outline';

const router = useRouter();
const cartStore = useCartStore();
const authStore = useAuthStore();
const productStore = useProductStore();

// Computed
const cartItems = computed(() => cartStore.groupedItems);
const isLoading = computed(() => cartStore.isLoading || productStore.isLoading);
const subtotal = computed(() => {
    return cartItems.value.reduce((sum, item) => {
        const product = productStore.getProductById(item.productId)
        const price = product?.price ?? 0
        return sum + price * item.quantity
    }, 0)
})
const tax = computed(() => subtotal.value * 0.1);
const shipping = computed(() => subtotal.value > 50 ? 0 : 5.99);
const total = computed(() => subtotal.value + tax.value + shipping.value);

// Methods
const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(price);
};

const getProductImage = (productId: string) => {
    const product = productStore.getProductById(productId);
    if (product?.productImages && product.productImages.length > 0) {
        return product.productImages[0]?.url;
    }
    return 'https://www.merchakroofgarden.intoweb.me/imgs/no_image.png';
};

const getProductDetails = (productId: string) => {
    return productStore.getProductById(productId);
};

const incrementQuantity = async (item: any) => {
    try {
        const userId = authStore.isAuthenticated ? authStore.user?.id : undefined;
        await cartStore.incrementQuantity(item.id, userId);
    } catch (error) {
        console.error('Error updating quantity:', error);
        Swal.fire({
            title: 'Error',
            text: 'Failed to update quantity',
            icon: 'error',
        });
    }
};

const canIncrement = (item: any) => {
    const product = productStore.getProductById(item.productId)
    if (!product) return false

    // item.quantity < available stock
    return item.quantity < product.quantity
}


const decrementQuantity = async (item: any) => {
    try {
        const userId = authStore.isAuthenticated ? authStore.user?.id : undefined;
        await cartStore.decrementQuantity(item.id, userId);
    } catch (error) {
        console.error('Error updating quantity:', error);
        Swal.fire({
            title: 'Error',
            text: 'Failed to update quantity',
            icon: 'error',
        });
    }
};

const removeItem = async (item: any) => {
    const result = await Swal.fire({
        title: 'Remove Item?',
        text: 'Are you sure you want to remove this item from your cart?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#EF4444',
        cancelButtonColor: '#6B7280',
        confirmButtonText: 'Yes, remove it',
        cancelButtonText: 'Cancel',
    });

    if (result.isConfirmed) {
        try {
            const userId = authStore.isAuthenticated ? authStore.user?.id : undefined;
            await cartStore.removeFromCart(item.id, userId);
            Swal.fire({
                toast: true,
                position: 'top-end',
                title: 'Removed!',
                text: 'Item removed from cart',
                icon: 'success',
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (error) {
            console.error('Error removing item:', error);
            Swal.fire({
                title: 'Error',
                text: 'Failed to remove item',
                icon: 'error',
            });
        }
    }
};

const clearCart = async () => {
    const result = await Swal.fire({
        title: 'Clear Cart?',
        text: 'This will remove all items from your cart',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#EF4444',
        cancelButtonColor: '#6B7280',
        confirmButtonText: 'Yes, clear cart',
        cancelButtonText: 'Cancel',
    });

    if (result.isConfirmed) {
        try {
            const userId = authStore.isAuthenticated ? authStore.user?.id : undefined;
            await cartStore.clearCart(userId);
            Swal.fire({
                toast: true,
                position: 'top-end',
                title: 'Cart Cleared!',
                icon: 'success',
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (error) {
            console.error('Error clearing cart:', error);
        }
    }
};

const proceedToCheckout = () => {
    if (!authStore.isAuthenticated) {
        Swal.fire({
            title: 'Sign In Required',
            text: 'Please sign in to proceed to checkout',
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Sign In',
            cancelButtonText: 'Cancel',
        }).then((result) => {
            if (result.isConfirmed) {
                router.push({ name: 'login' });
            }
        });
    } else {
        router.push({ name: 'checkout' });
    }
};

const continueShopping = () => {
    router.push({ name: 'products' });
};

// Lifecycle
onMounted(async () => {
    if (authStore.isAuthenticated && authStore.user) {
        await cartStore.fetchCart(authStore.user.id);
    }
    await productStore.fetchProductsWithRelations();
});
</script>

<template>
    <UserLayouts>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 mb-10">
            <!-- Header -->
            <div class="mb-8">
                <h1 class="text-3xl font-bold text-gray-900 dark:text-white">Shopping Cart</h1>
                <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
                    {{ cartStore.itemCount }} {{ cartStore.itemCount === 1 ? 'item' : 'items' }} in your cart
                </p>
            </div>

            <!-- Empty Cart -->
            <div v-if="cartStore.isEmpty" class="text-center py-16">
                <ShoppingBagIcon class="mx-auto h-24 w-24 text-gray-400" />
                <h2 class="mt-4 text-2xl font-semibold text-gray-900 dark:text-white">Your cart is empty</h2>
                <p class="mt-2 text-gray-600 dark:text-gray-400">Start shopping to add items to your cart</p>
                <button @click="continueShopping"
                    class="mt-6 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200">
                    Continue Shopping
                </button>
            </div>

            <!-- Cart Content -->
            <div v-else class="lg:grid lg:grid-cols-12 lg:gap-8">

                <!-- Cart Items -->
                <div class="lg:col-span-8">
                    <div
                        class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">

                        <!-- Clear Cart Button -->
                        <div
                            class="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                            <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Cart Items</h2>
                            <button @click="clearCart" class="text-sm text-red-600 hover:text-red-700 font-medium">
                                Clear Cart
                            </button>
                        </div>

                        <!-- Items List -->
                        <div class="divide-y divide-gray-200 dark:divide-gray-700">
                            <div v-for="item in cartItems" :key="item.id"
                                class="p-4 sm:p-6 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors duration-200">
                                <div class="flex gap-4">

                                    <!-- Product Image -->
                                    <div class="flex-shrink-0">
                                        <img :src="getProductImage(item.productId)"
                                            :alt="getProductDetails(item.productId)?.title"
                                            class="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-lg border border-gray-200 dark:border-gray-700" />
                                    </div>

                                    <!-- Product Details -->
                                    <div class="flex-1 min-w-0">
                                        <div class="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                                            <div class="flex-1">
                                                <h3
                                                    class="text-base font-semibold text-gray-900 dark:text-white line-clamp-2">
                                                    {{ getProductDetails(item.productId)?.title }}
                                                </h3>
                                                <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                                    {{ getProductDetails(item.productId)?.brand?.name }}
                                                </p>
                                                <p class="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                                                    {{ formatPrice(getProductDetails(item.productId)?.price || 0) }}
                                                </p>
                                            </div>

                                            <!-- Mobile: Subtotal and Remove -->
                                            <div class="flex sm:hidden items-center justify-between">
                                                <p class="text-base font-semibold text-gray-900 dark:text-white">
                                                    {{ formatPrice(item.subtotal) }}
                                                </p>
                                                <button @click="removeItem(item)"
                                                    class="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                                                    <TrashIcon class="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>

                                        <div class="mt-4 flex items-center justify-between">
                                            <div
                                                class="flex items-center border border-gray-300 dark:border-gray-600 rounded-lg">
                                                <button @click="decrementQuantity(item)" :disabled="isLoading"
                                                    class="px-3 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                                                    −
                                                </button>
                                                <span
                                                    class="px-4 py-2 font-medium text-gray-900 dark:text-white border-x border-gray-300 dark:border-gray-600 min-w-[60px] text-center">
                                                    {{ item.quantity }}
                                                </span>
                                                <button @click="incrementQuantity(item)"
                                                    :disabled="isLoading || !canIncrement(item)" class="px-3 py-2 text-gray-600 dark:text-gray-300
         hover:bg-gray-100 dark:hover:bg-gray-700
         disabled:opacity-50 disabled:cursor-not-allowed
         disabled:hover:bg-transparent transition-colors">
                                                    +
                                                </button>
                                            </div>

                                            <!-- Desktop: Subtotal and Remove -->
                                            <div class="hidden sm:flex items-center gap-4">
                                                <p class="text-lg font-semibold text-gray-900 dark:text-white">
                                                    {{ formatPrice(item.subtotal) }}
                                                </p>
                                                <button @click="removeItem(item)"
                                                    class="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                                                    <TrashIcon class="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Continue Shopping -->
                    <button @click="continueShopping"
                        class="mt-4 text-blue-600 hover:text-blue-700 font-medium flex items-center gap-2">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                        </svg>
                        Continue Shopping
                    </button>
                </div>

                <!-- Order Summary -->
                <div class="mt-8 lg:mt-0 lg:col-span-4">
                    <div
                        class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 sticky top-24">
                        <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Order Summary</h2>

                        <!-- Summary Details -->
                        <div class="space-y-3 mb-6">
                            <div class="flex justify-between text-sm">
                                <span class="text-gray-600 dark:text-gray-400">Subtotal</span>
                                <span class="font-medium text-gray-900 dark:text-white">{{ formatPrice(subtotal)
                                    }}</span>
                            </div>
                            <div class="flex justify-between text-sm">
                                <span class="text-gray-600 dark:text-gray-400">Tax (10%)</span>
                                <span class="font-medium text-gray-900 dark:text-white">{{ formatPrice(tax) }}</span>
                            </div>
                            <div class="flex justify-between text-sm">
                                <span class="text-gray-600 dark:text-gray-400">Shipping</span>
                                <span class="font-medium text-gray-900 dark:text-white">
                                    {{ shipping === 0 ? 'FREE' : formatPrice(shipping) }}
                                </span>
                            </div>

                            <div v-if="subtotal < 50" class="text-xs text-green-600 dark:text-green-400">
                                Add {{ formatPrice(50 - subtotal) }} more for free shipping!
                            </div>

                            <div class="pt-3 border-t border-gray-200 dark:border-gray-700">
                                <div class="flex justify-between">
                                    <span class="text-base font-semibold text-gray-900 dark:text-white">Total</span>
                                    <span class="text-xl font-bold text-gray-900 dark:text-white">{{ formatPrice(total)
                                        }}</span>
                                </div>
                            </div>
                        </div>

                        <!-- Checkout Button -->
                        <button @click="proceedToCheckout" :disabled="isLoading"
                            class="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 disabled:cursor-not-allowed">
                            {{ isLoading ? 'Processing...' : 'Proceed to Checkout' }}
                        </button>

                        <!-- Guest Notice -->
                        <div v-if="!authStore.isAuthenticated"
                            class="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <p class="text-xs text-blue-800 dark:text-blue-300">
                                You'll need to sign in to complete your purchase
                            </p>
                        </div>

                        <!-- Features -->
                        <div class="mt-6 space-y-3">
                            <div class="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                                <svg class="w-5 h-5 text-green-500" fill="none" stroke="currentColor"
                                    viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                        d="M5 13l4 4L19 7" />
                                </svg>
                                <span>Secure checkout</span>
                            </div>
                            <div class="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                                <svg class="w-5 h-5 text-green-500" fill="none" stroke="currentColor"
                                    viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                        d="M5 13l4 4L19 7" />
                                </svg>
                                <span>Free returns within 30 days</span>
                            </div>
                            <div class="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                                <svg class="w-5 h-5 text-green-500" fill="none" stroke="currentColor"
                                    viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                        d="M5 13l4 4L19 7" />
                                </svg>
                                <span>Customer support 24/7</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </UserLayouts>
</template>
