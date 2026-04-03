<script setup lang="ts">
import ApplicationLogo from './ApplicationLogo.vue'

const { logoLink = '/' } = defineProps<{
  logoLink?: string
}>()
</script>

<template>
  <div
    class="flex min-h-screen flex-col items-center bg-gray-50 dark:bg-gray-900 pt-6 sm:justify-center sm:pt-0"
  >
    <div>
      <a :href="logoLink">
        <ApplicationLogo
          class="h-20 w-20 fill-current text-gray-500"
        />
      </a>
    </div>

    <div
      class="mt-6 w-full overflow-hidden bg-white dark:bg-gray-800 px-6 py-4 shadow-md sm:max-w-md sm:rounded-lg"
    >
      <slot />
    </div>
  </div>
</template>
