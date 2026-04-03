<script setup lang="ts">
interface Props {
  id?: string
  modelValue?: boolean
  class?: string
}

const { modelValue = false, class: className = '', id } = defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

function onChange(e: Event) {
  const target = e.target as HTMLInputElement
  emit('update:modelValue', target.checked)
}
</script>

<template>
  <input
    :id="id"
    type="checkbox"
    :checked="modelValue"
    @change="onChange"
    :class="className"
  />
</template>
