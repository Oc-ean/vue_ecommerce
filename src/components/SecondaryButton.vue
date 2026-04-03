<script setup lang="ts">
interface Props {
  type?: 'button' | 'submit' | 'reset'
}

const { type = 'button' } = defineProps<Props>()
</script>

<template>
  <button
    :type="type"
    class="inline-flex items-center rounded-md border-0 bg-blue-600 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gray-900 dark:text-white shadow-sm transition duration-150 ease-in-out hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 disabled:opacity-25"
  >
    <slot />
  </button>
</template>
