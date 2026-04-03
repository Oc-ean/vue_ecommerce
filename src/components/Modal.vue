<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

interface Props {
  show?: boolean
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  closeable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  show: false,
  maxWidth: '2xl',
  closeable: true
})

const emit = defineEmits<{ (e: 'close'): void }>()

const dialog = ref<HTMLDialogElement | null>(null)
const showSlot = ref(props.show)

// Watch for `show` prop changes
watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      document.body.style.overflow = 'hidden'
      showSlot.value = true
      dialog.value?.showModal()
    } else {
      document.body.style.overflow = ''
      setTimeout(() => {
        dialog.value?.close()
        showSlot.value = false
      }, 200)
    }
  }
)

// Close modal
const close = () => {
  if (props.closeable) emit('close')
}

// Close on Escape key
const closeOnEscape = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    if (props.show) close()
  }
}

// Add/remove Escape listener
onMounted(() => document.addEventListener('keydown', closeOnEscape))
onUnmounted(() => {
  document.removeEventListener('keydown', closeOnEscape)
  document.body.style.overflow = ''
})

// Compute max width class
const maxWidthClass = computed(() => {
  return {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-xl',
    '2xl': 'sm:max-w-2xl'
  }[props.maxWidth]
})
</script>

<template>
  <dialog
    class="z-50 m-0 min-h-full min-w-full overflow-y-auto bg-white dark:bg-gray-900 backdrop:bg-transparent"
    ref="dialog"
  >
    <div class="fixed inset-0 z-50 overflow-y-auto px-4 py-6 sm:px-0" scroll-region>
      <Transition
        enter-active-class="ease-out duration-300"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="ease-in duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-show="show" class="fixed inset-0 transform transition-all" @click="close">
          <div class="absolute inset-0 bg-gray-500 opacity-75" />
        </div>
      </Transition>

      <Transition
        enter-active-class="ease-out duration-300"
        enter-from-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
        enter-to-class="opacity-100 translate-y-0 sm:scale-100"
        leave-active-class="ease-in duration-200"
        leave-from-class="opacity-100 translate-y-0 sm:scale-100"
        leave-to-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
      >
        <div
          v-show="show"
          class="mb-6 transform overflow-hidden rounded-lg bg-white dark:bg-gray-900 shadow-xl transition-all sm:mx-auto sm:w-full"
          :class="maxWidthClass"
        >
          <slot v-if="showSlot" />
        </div>
      </Transition>
    </div>
  </dialog>
</template>
