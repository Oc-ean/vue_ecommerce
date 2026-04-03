<script setup lang="ts">
    import { ref, onMounted } from 'vue'
import AdminLayout from '../components/AdminLayout.vue';
import CategoryList from './components/CategoryList.vue';
import { useCategoryStore } from '@/stores/category.ts'
import type { Category } from '@/types/models'

const categoryStore = useCategoryStore()
const categories = ref<Category[]>([])

onMounted(async () => {
  await categoryStore.fetchAllCategories()
  categories.value = categoryStore.allCategories
})
</script>

<template>
<AdminLayout>   
    <CategoryList :categories="categories"></CategoryList>
</AdminLayout>
</template>