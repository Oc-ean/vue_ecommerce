<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.ts'
import GuestLayout from '@/components/GuestLayout.vue';
import InputError from '@/components/InputError.vue';
import InputLabel from '@/components/InputLabel.vue';
import PrimaryButton from '@/components/PrimaryButton.vue';
import TextInput from '@/components/TextInput.vue';
import Head from '@/components/Head.vue'

const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  email: ''
})

const loading = ref(false)
const status = ref('')
const errors = ref<Record<string, string>>({})

async function submit() {
  loading.value = true
  errors.value = {}
  status.value = ''
  
  const result = await authStore.requestPasswordReset(form.email)
  
  if (result.success) {
    status.value =  'Password reset link has been sent to your email.'
    
    // Clear form
    form.email = ''
  } else {
    errors.value = result.errors || {}
  }
  
  loading.value = false
}
</script>
<template>
  <GuestLayout>
    <Head>
      <title>Forgot Password</title>
    </Head>

    <div class="mb-4 text-sm text-gray-600">
      Forgot your password? No problem. Just enter your email address and we'll email you a password reset link.
    </div>

    <div
      v-if="status"
      class="mb-4 text-sm font-medium text-green-600"
    >
      {{ status }}
    </div>

    <form @submit.prevent="submit">
      <div>
        <InputLabel for="email" value="Email" />
        <TextInput
          id="email"
          type="email"
          class="mt-1 block w-full"
          v-model="form.email"
          required
          autofocus
          autocomplete="username"
          :error="!!errors.email"
        />
        <InputError class="mt-2" :message="errors.email" />
      </div>

      <div class="mt-4 flex items-center justify-end">
        <PrimaryButton
          :loading="loading"
          :disabled="loading"
        >
          Email Password Reset Link
        </PrimaryButton>
      </div>
    </form>

    <div class="mt-6 text-center">
      <router-link
        to="/login"
        class="text-sm text-gray-600 hover:text-gray-900"
      >
        Back to login
      </router-link>
    </div>
  </GuestLayout>
</template>