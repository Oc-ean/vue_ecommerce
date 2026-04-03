<script setup lang="ts">
import { watch, onMounted, onUnmounted } from 'vue'

interface Props {
  modelValue: boolean
  title?: string
  width?: string
  maxWidth?: string
  showClose?: boolean
  closeOnClickOutside?: boolean
  closeOnEscape?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  width: 'auto',
  maxWidth: '500px',
  showClose: true,
  closeOnClickOutside: true,
  closeOnEscape: true
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'close': []
}>()

const closeDialog = () => {
  emit('update:modelValue', false)
  emit('close')
}

const handleOutsideClick = (event: MouseEvent) => {
  if (props.closeOnClickOutside && (event.target as HTMLElement).classList.contains('dialog-overlay')) {
    closeDialog()
  }
}

const handleEscape = (event: KeyboardEvent) => {
  if (props.closeOnEscape && event.key === 'Escape' && props.modelValue) {
    closeDialog()
  }
}

// Prevent body scroll when dialog is open
watch(() => props.modelValue, (isOpen) => {
  if (isOpen) {
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = ''
  }
})

onMounted(() => {
  document.addEventListener('keydown', handleEscape)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleEscape)
  document.body.style.overflow = ''
})
</script>

<template>
  <!-- Overlay -->
  <Transition name="dialog-fade">
    <div
      v-if="modelValue"
      class="dialog-overlay fixed inset-0 z-40 flex items-center justify-center p-4 bg-gray-900 bg-opacity-50 dark:bg-opacity-70"
      @click="handleOutsideClick"
    >
      <!-- Dialog Container -->
      <Transition name="dialog-slide">
        <div
          v-if="modelValue"
          :style="{ width: width, maxWidth: maxWidth }"
          class="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl max-h-[70vh] overflow-hidden flex flex-col"
          @click.stop
        >
          <!-- Header -->
          <div
            v-if="title || showClose || $slots.header"
            class="flex items-center justify-between px-6 py-4  dark:border-gray-700"
          >
            <slot name="header">
              <h3 class="text-lg font-semibold text-gray-900 dark:text-gray-50">
                {{ title }}
              </h3>
            </slot>

            <button
              v-if="showClose"
              @click="closeDialog"
              class="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-1"
              aria-label="Close dialog"
            >
              <svg
                class="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <!-- Body -->
          <div class="px-6 py-2 overflow-y-auto flex-1">
            <slot></slot>
          </div>

          <!-- Footer -->
          <div
            v-if="$slots.footer"
            class="px-6 py-4  dark:border-gray-700 mt-2"
          >
            <slot name="footer"></slot>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<style scoped>
/* Fade transition for overlay */
.dialog-fade-enter-active,
.dialog-fade-leave-active {
  transition: opacity 0.3s ease;
}

.dialog-fade-enter-from,
.dialog-fade-leave-to {
  opacity: 0;
}

/* Slide transition for dialog */
.dialog-slide-enter-active,
.dialog-slide-leave-active {
  transition: all 0.3s ease;
}

.dialog-slide-enter-from {
  opacity: 0;
  transform: scale(0.9) translateY(-20px);
}

.dialog-slide-leave-to {
  opacity: 0;
  transform: scale(0.9);
}
</style>