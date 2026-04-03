<template>
  <p 
    v-if="message" 
    class="mt-1 text-sm text-red-600 dark:text-red-400"
  >
    {{ message }}
  </p>
</template>

<script setup lang="ts">
interface Props {
  message?: string
}

defineProps<Props>()
</script>