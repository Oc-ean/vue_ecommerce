<script setup lang="ts">
    import { ref, onMounted } from 'vue'

import AdminLayout from '../components/AdminLayout.vue';
import BrandList from './components/BrandList.vue';
import { useBrandStore } from '@/stores/brand.ts'
import type { Brand } from '@/types/models'

const brandStore = useBrandStore()
const brands = ref<Brand[]>([])

onMounted(async () => {
  await brandStore.fetchAllBrands()
  brands.value = brandStore.allBrands
})

</script>

<template>
<AdminLayout>   
    <BrandList :brands="brands"></BrandList>
</AdminLayout>
</template>