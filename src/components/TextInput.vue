<script setup lang="ts">
import { onMounted, ref } from 'vue'

interface Props {
  modelValue: string
}

const { modelValue = '' } = defineProps<Props>()


const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const input = ref<HTMLInputElement | null>(null)

onMounted(() => {
  if (input.value?.hasAttribute('autofocus')) {
    input.value.focus()
  }
})

function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  if (target) {
    emit('update:modelValue', target.value)
  }
}


defineExpose({
  focus: () => input.value?.focus()
})
</script>

<template>
  <input
    class="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 dark:focus:border-indigo-500 dark:focus:ring-indigo-500 placeholder-gray-400 dark:placeholder-gray-500 sm:text-sm"
    :value="modelValue"
    @input="onInput"
    ref="input"
  />
</template>
