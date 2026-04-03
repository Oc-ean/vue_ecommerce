<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import UserLayouts from '../Layouts/UserLayouts.vue';
import { useProductStore } from '@/stores/product';
import { useCartStore } from '@/stores/cart';
import { useAuthStore } from '@/stores/auth';
import type { Product } from '@/types/models';

const route = useRoute();
const router = useRouter();
const productStore = useProductStore();
const cartStore = useCartStore();
const authStore = useAuthStore();

// State
const selectedImageIndex = ref(0);
const quantity = ref(1);
const addingToCart = ref<string | null>(null);

// Get product from store
const product = computed(() => {
  const slug = route.params.slug as string;
  return productStore.getProductBySlug(slug);
});

const productImages = computed(() => {
  if (!product.value) return [];
  return product.value.productImages || [];
});

const mainImage = computed(() => {
  if (productImages.value.length === 0) {
    return 'https://www.merchakroofgarden.intoweb.me/imgs/no_image.png';
  }
  return productImages.value[selectedImageIndex.value]?.url || 
         productImages.value[0]?.url || 
         'https://www.merchakroofgarden.intoweb.me/imgs/no_image.png';
});

const relatedProducts = computed(() => {
  if (!product.value) return [];
  return productStore.allProducts
    .filter(p => 
      p.categoryId === product.value?.categoryId && 
      p.id !== product.value?.id
    )
    .slice(0, 4);
});

// Methods
const selectImage = (index: number) => {
  selectedImageIndex.value = index;
};

const incrementQuantity = () => {
  if (product.value && quantity.value < product.value.quantity) {
    quantity.value++;
  }
};

const decrementQuantity = () => {
  if (quantity.value > 1) {
    quantity.value--;
  }
};

const addToCart = async (productToAdd: Product, qty: number = 1) => {
  console.log("Added to cart");
  addingToCart.value = productToAdd.id;
  
  try {
    if (authStore.isAuthenticated && authStore.user) {
      // Authenticated user
      await cartStore.addToCart(productToAdd.id, qty, authStore.user.id);
    } else {
      // Guest user
      await cartStore.addToCart(productToAdd.id, qty);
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
    });
  } catch (error: any) {
    console.error('Error adding to cart:', error);

    await Swal.fire({
      title: 'Error',
      text: error.message || 'Failed to add product to cart',
      icon: 'error',
      confirmButtonText: 'OK'
    });
  } finally {
    addingToCart.value = null;
  }
};

const viewRelatedProduct = (productSlug: string) => {
  router.push({ name: 'product.show', params: { slug: productSlug } });
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Lifecycle
onMounted(async () => {
  const slug = route.params.slug as string;
  if (slug) {
    await productStore.fetchProductBySlug(slug);
  }
});

// Format price
const formatPrice = (price: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price);
};
</script>

<template>
  <UserLayouts>
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 mt-2 mb-10">
      <div v-if="product" class="lg:grid lg:grid-cols-2 lg:gap-x-12 lg:items-start mb-5">
        
        <!-- Images -->
        <div class="flex flex-col">
          <img :src="mainImage" 
               :alt="product.title" 
               class="w-full h-[400px] object-cover rounded-lg mb-4">

          <!-- Thumbnails if multiple images -->
          <div v-if="productImages.length > 1" class="flex space-x-2 overflow-x-auto py-2">
            <img 
              v-for="(img, i) in productImages" 
              :key="i" 
              :src="img.url" 
              @click="selectImage(i)" 
              class="w-20 h-20 object-cover rounded cursor-pointer border-2 transition-all duration-200 hover:scale-105 flex-shrink-0" 
              :class="selectedImageIndex === i ? 'border-blue-600 scale-105' : 'border-gray-200'"
              :alt="`Product thumbnail ${i + 1}`"
            />
          </div>
        </div>

        <!-- Product Details -->
        <div class="mt-6 lg:mt-0">
          <h2 class="text-3xl font-bold text-gray-900 dark:text-gray-100">{{ product.title }}</h2>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Brand: {{ product.brand?.name }}</p>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Category: {{ product.category?.name }}</p>

          <!-- Rating -->
          <div class="flex items-center mt-3">
            <div class="flex space-x-1">
              <svg v-for="i in 5" :key="i" class="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13.849 4.22c-.684-1.626-3.014-1.626-3.698 0L8.397 8.387l-4.552.361c-1.775.14-2.495 2.331-1.142 3.477l3.468 2.937-1.06 4.392c-.413 1.713 1.472 3.067 2.992 2.149L12 19.35l3.897 2.354c1.52.918 3.405-.436 2.992-2.15l-1.06-4.39 3.468-2.938c1.353-1.146.633-3.336-1.142-3.477l-4.552-.36-1.754-4.17Z"/>
              </svg>
            </div>
            <span class="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">4.8 out of 5</span>
          </div>

          <!-- Price -->
          <p class="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 mt-4">{{ formatPrice(product.price) }}</p>

          <!-- Stock Status -->
          <div class="mt-3">
            <div v-if="product.quantity <= 0" class="inline-block px-3 py-1 text-sm text-red-700 bg-red-100 rounded">
              Out of Stock
            </div>
            <div v-else-if="product.quantity < 10" class="inline-block px-3 py-1 text-sm text-yellow-700 bg-yellow-100 rounded">
              Only {{ product.quantity }} left in stock
            </div>
            <div v-else class="inline-block px-3 py-1 text-sm text-green-700 bg-green-100 rounded">
              In Stock ({{ product.quantity }} available)
            </div>
          </div>

          <!-- Description -->
          <p class="mt-4 text-gray-700 dark:text-gray-300">{{ product.description || 'No description available.' }}</p>

          <!-- Quantity Selector -->
          <div class="mt-6">
            <label class="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
              Quantity
            </label>
            <div class="flex items-center gap-3">
              <div class="flex items-center border border-gray-300 dark:border-gray-600 rounded-lg">
                <button @click="decrementQuantity"
                        :disabled="quantity <= 1"
                        class="px-4 py-2 text-lg font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  −
                </button>
                <span class="px-6 py-2 font-medium text-gray-900 dark:text-white border-x border-gray-300 dark:border-gray-600 min-w-[60px] text-center">
                  {{ quantity }}
                </span>
                <button @click="incrementQuantity"
                        :disabled="quantity >= product.quantity"
                        class="px-4 py-2 text-lg font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  +
                </button>
              </div>
            </div>
          </div>

          <!-- Add to Cart Button -->
          <div class="mt-6 flex justify-center sm:justify-start">
            <button @click="addToCart(product, quantity)" 
                    :disabled="product.quantity <= 0 || addingToCart === product.id"
                    class="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-lg px-6 py-3 flex items-center space-x-2 transition-colors duration-200">
              <svg v-if="addingToCart === product.id" class="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
              </svg>
              <span>{{ addingToCart === product.id ? 'Adding...' : 'Add to Cart' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Related Products Section -->
      <div v-if="relatedProducts.length" class="mt-16">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          You can also check this out
        </h3>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <div v-for="related in relatedProducts" 
               :key="related.id" 
               @click="viewRelatedProduct(related.slug)"
               class="border rounded-lg bg-white dark:bg-gray-900 overflow-hidden hover:shadow-lg transition-shadow duration-200 cursor-pointer">
            <img :src="related.productImages?.[0]?.url || 'https://www.merchakroofgarden.intoweb.me/imgs/no_image.png'" 
                 class="w-full h-40 object-cover" 
                 :alt="related.title" />
            <div class="p-3">
              <h4 class="text-gray-900 dark:text-white font-medium text-sm line-clamp-2 mb-1">{{ related.title }}</h4>
              <p class="text-gray-500 dark:text-gray-400 text-xs mb-2">{{ related.brand?.name }}</p>
              <p class="text-gray-900 dark:text-white font-semibold">{{ formatPrice(related.price) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </UserLayouts>
</template>