<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AdminLayout from '../components/AdminLayout.vue'
import ProductList from './components/ProductList.vue'
import { useProductStore } from '@/stores/product.ts'
import type { Product } from '@/types/models'

const productStore = useProductStore()
const products = ref<Product[]>([])

onMounted(async () => {
  try {
await productStore.fetchProductsWithRelations()
    products.value = productStore.allProducts

    console.log('all products')
  } catch (err) {
    console.error('Error fetching products with relations:', err)
  }
})
</script>

<template>
  <AdminLayout>
    <ProductList :products="products" />
  </AdminLayout>
</template>
