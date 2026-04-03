<script setup lang="ts">
import { ref, inject } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart.ts'
import { useAuthStore } from '@/stores/auth.ts'
import type { Product } from '@/types/models'
import  Swal from 'sweetalert2';


interface Props {
    products: Product[]
}


defineProps<Props>()

const router = useRouter()
const cartStore = useCartStore()
const authStore = useAuthStore()

const addingToCart = ref<string | null>(null)




const addToCart = async (product: Product) => {
    console.log("Added to cart");
    addingToCart.value = product.id
    try {
        if (authStore.isAuthenticated && authStore.user) {
            // Authenticated user
            await cartStore.addToCart(product.id, 1, authStore.user.id)
        } else {
            // Guest user
            await cartStore.addToCart(product.id, 1)
        }

        await Swal.fire({
            toast: true,
            position: 'top-end',
            title: 'Success!',
            text: 'Product added to cart successfully',
            icon: 'success',
            timer: 2000,
            timerProgressBar: true,
            showConfirmButton: false,
        })
    } catch (error: any) {
        console.error('Error adding to cart:', error)

       await Swal.fire({
            title: 'Error',
            text: error.message || 'Failed to add product to cart',
            icon: 'error',
            confirmButtonText: 'OK'
        })
    } finally {
        addingToCart.value = null
    }
}


const viewProduct = (product: Product) => {
    router.push(`/products/${product.slug || product.id}`)
}


// Format price
const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(price)
}

// Get main image URL
const getMainImage = (product: Product) => {
    const mainImage = product.productImages?.[0]?.url
    return mainImage || 'https://www.merchakroofgarden.intoweb.me/imgs/no_image.png'
}


</script>
<template>
    <div class="mt-6 mb-10 grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div v-for="product in products" 
             :key="product.id" 
             class="group relative border rounded-lg overflow-hidden
                    border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900
                    flex flex-col shadow-sm hover:shadow-md transition-shadow duration-200">

            <!-- Image Container -->
            <div class="relative aspect-[4/3] w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                <a href="#" 
                   @click.prevent="viewProduct(product)" 
                   class="block w-full h-full">
                    <img class="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105" 
                         :src="getMainImage(product)" 
                         :alt="product.title"
                         loading="lazy" />
                </a>
                
                <!-- Hover Overlay -->
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 
                            flex items-center justify-center transition-opacity duration-300 cursor-pointer"
                     @click="viewProduct(product)">
                    <div class="bg-blue-600 hover:bg-blue-700 p-2.5 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" 
                             fill="none" 
                             viewBox="0 0 24 24" 
                             stroke-width="2" 
                             stroke="currentColor" 
                             class="w-5 h-5 text-white">
                            <path stroke-linecap="round" 
                                  stroke-linejoin="round"
                                  d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                            <path stroke-linecap="round" 
                                  stroke-linejoin="round"
                                  d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                        </svg>
                    </div>
                </div>

                <!-- Stock Badge -->
                <div class="absolute top-2 right-2 z-10">
                    <div v-if="product.quantity <= 0"
                         class="px-2 py-0.5 text-xs font-semibold text-white bg-red-600 rounded shadow-sm">
                        Out of Stock
                    </div>
                    <div v-else-if="product.quantity < 10"
                         class="px-2 py-0.5 text-xs font-semibold text-gray-900 bg-yellow-400 rounded shadow-sm">
                        Low Stock
                    </div>
                </div>
            </div>

            <!-- Content Section -->
            <div class="flex flex-col flex-1 p-3">
                
                <!-- Brand + Category -->
                <div class="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                    <span class="truncate">{{ product.brand?.name || 'N/A' }}</span>
                    <span>•</span>
                    <span class="truncate">{{ product.category?.name || 'N/A' }}</span>
                </div>

                <!-- Title -->
                <h5 class="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 
                           line-clamp-2 mb-2">
                    {{ product.title }}
                </h5>

                <!-- Rating + Price Row -->
                <div class="flex items-center justify-between mb-2.5">
                    <div class="flex items-center gap-1.5">
                        <div class="flex items-center gap-0.5">
                            <svg v-for="i in 5" 
                                 :key="i" 
                                 class="w-3 h-3 text-yellow-400" 
                                 fill="currentColor"
                                 viewBox="0 0 24 24">
                                <path d="M13.849 4.22c-.684-1.626-3.014-1.626-3.698 0L8.397 8.387l-4.552.361c-1.775.14-2.495 2.331-1.142 3.477l3.468 2.937-1.06 4.392c-.413 1.713 1.472 3.067 2.992 2.149L12 19.35l3.897 2.354c1.52.918 3.405-.436 2.992-2.15l-1.06-4.39 3.468-2.938c1.353-1.146.633-3.336-1.142-3.477l-4.552-.36-1.754-4.17Z" />
                            </svg>
                        </div>
                        <span class="text-xs text-gray-600 dark:text-gray-400">4.8</span>
                    </div>
                    
                    <span class="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                        {{ formatPrice(product.price) }}
                    </span>
                </div>

                <!-- Add to Cart Button -->
                <button @click="addToCart(product)" 
                        class="w-full inline-flex items-center justify-center
                               text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800
                               disabled:bg-gray-400 disabled:cursor-not-allowed
                               rounded-lg px-3 py-2 text-sm font-medium
                               transition-colors duration-200"
                        :disabled="addingToCart === product.id || product.quantity <= 0">
                    
                    <!-- Loading Spinner -->
                    <svg v-if="addingToCart === product.id" 
                         class="animate-spin w-4 h-4 mr-1.5" 
                         xmlns="http://www.w3.org/2000/svg" 
                         fill="none" 
                         viewBox="0 0 24 24">
                        <circle class="opacity-25" 
                                cx="12" 
                                cy="12" 
                                r="10" 
                                stroke="currentColor" 
                                stroke-width="4"></circle>
                        <path class="opacity-75" 
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    
                    <!-- Cart Icon -->
                    <svg v-else-if="product.quantity > 0"
                         class="w-4 h-4 mr-1.5" 
                         fill="none" 
                         stroke="currentColor" 
                         viewBox="0 0 24 24">
                        <path stroke-width="2" 
                              stroke-linecap="round" 
                              stroke-linejoin="round"
                              d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
                    </svg>

                    <!-- Button Text -->
                    <span class="truncate">
                        {{ addingToCart === product.id ? 'Adding...' : 
                           product.quantity <= 0 ? 'Out of Stock' : 
                           'Add to Cart' }}
                    </span>
                </button>
            </div>
        </div>
    </div>
</template>