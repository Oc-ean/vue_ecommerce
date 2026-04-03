<script setup lang="ts">
    import { onMounted, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useProductStore } from '@/stores/product.ts'
import { useBrandStore } from '@/stores/brand.ts'
import { useCategoryStore } from '@/stores/category.ts'
import { initFlowbite } from 'flowbite'
import UserLayout from './Layouts/UserLayouts.vue';
import HeroSection from './Layouts/HeroSection.vue';
import ProductListTile from '@/components/ProductListTile.vue';


const router = useRouter()
const productStore = useProductStore()
const brandStore = useBrandStore()
const categoryStore = useCategoryStore()

const loading = ref(true)

// Fetch all data on component mount
onMounted(async () => {
  try {
    // Fetch featured products, brands, and categories
    await Promise.all([
      productStore.fetchFeaturedProducts(8),
      brandStore.fetchAllBrands(),
      categoryStore.fetchAllCategories()
    ])
  } catch (error) {
    console.error('Error fetching data:', error)
  } finally {
    loading.value = false
  }
})

// Get featured products
const featuredProducts = computed(() => productStore.featuredProducts)

// Check if products are loading
const isLoading = computed(() => loading.value || productStore.isLoading)
</script>
<template>
    <UserLayout>
        <!-- hero section -->
<HeroSection></HeroSection>
        <!-- hero section end-->
        <div class="mx-auto my-5 max-w-7xl px-4 sm:px-6 sm:py-24 pb-20 lg:pb-10">

            <h2 class="text-2xl font-bold text-gray-900 dark:text-white mt-2 
           text-center sm:text-left">Latest products list</h2>

            <div v-if="isLoading" class="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div v-for="i in 8" :key="i" class="animate-pulse">
          <div class="bg-gray-200 dark:bg-gray-700 h-64 rounded-md mb-4"></div>
          <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
          <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
          <div class="h-10 bg-gray-200 dark:bg-gray-700 rounded mt-4"></div>
        </div>
      </div>

      <!-- Error State -->
      <div v-else-if="productStore.hasError" class="mt-8 text-center">
        <div class="text-red-500 mb-4">
          <svg class="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p class="text-lg text-gray-600 dark:text-gray-400">Failed to load products. Please try again.</p>
        <button
          @click="productStore.fetchFeaturedProducts(8)"
          class="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Retry
        </button>
      </div>
<ProductListTile :products="featuredProducts"></ProductListTile>

         
                <div class="flex justify-center mt-2">
                    <router-link to="/products" class="text-white bg-blue-600 box-border border border-transparent hover:bg-blue-800 focus:ring-4 focus:ring-bg-blue-500 shadow-xs font-medium leading-5 rounded-md text-sm px-4 py-2.5 focus:outline-none mb-10">View All Products</router-link>
                </div>

            </div>
        
    </UserLayout>

</template>