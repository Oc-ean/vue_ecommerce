<script setup lang="ts">
import { ref } from 'vue'
import Swal from 'sweetalert2'
import UserLayouts from './Layouts/UserLayouts.vue'

const name = ref('')
const email = ref('')
const message = ref('')
const loading = ref(false)

const submitForm = async () => {
  if (!name.value || !email.value || !message.value) {
    Swal.fire('Error', 'All fields are required', 'error')
    return
  }

  loading.value = true

  try {
    // 🔧 Replace this with API call later
    await new Promise(resolve => setTimeout(resolve, 1000))

    Swal.fire('Success', 'Your message has been sent!', 'success')

    name.value = ''
    email.value = ''
    message.value = ''
  } catch (error) {
    Swal.fire('Error', 'Failed to send message', 'error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UserLayouts>
    <div class="max-w-3xl mx-auto px-4 py-24">
      <h1 class="text-3xl font-bold text-gray-900 mb-6">Contact Us</h1>

      <p class="text-gray-600 mb-6">
        Have questions or need support? Send us a message and we’ll get back to you as soon as possible.
      </p>

      <form @submit.prevent="submitForm" class="space-y-5">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
          <input
            v-model="name"
            type="text"
            class="w-full border  border-gray-900  dark:border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 bg-transparent"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            v-model="email"
            type="email"
            class="w-full border border-gray-900  dark:border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 bg-transparent"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Message</label>
          <textarea
            v-model="message"
            rows="5"
            class="w-full border border-gray-900  dark:border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 bg-transparent"
          ></textarea>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
        >
          {{ loading ? 'Sending...' : 'Send Message' }}
        </button>
      </form>
    </div>
  </UserLayouts>
</template>
