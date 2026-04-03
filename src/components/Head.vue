<script setup lang="ts">
import { onMounted, watch } from 'vue'

const { title = '' } = defineProps<{
  title?: string
}>()

onMounted(() => {
  if (title) document.title = title
})

watch(
  () => title,
  (newTitle) => {
    if (newTitle) document.title = newTitle
  }
)
</script>

<template>
  <h2 class="text-2xl md:text-2xl font-bold text-gray-900 dark:text-white mb-5 text-center">
    {{ title }}
  </h2>
</template>
