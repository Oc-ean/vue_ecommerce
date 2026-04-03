<script setup lang="ts">
    import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.ts'
import GuestLayout from '@/components/GuestLayout.vue';
import InputError from '@/components/InputError.vue';
import InputLabel from '@/components/InputLabel.vue';
import PrimaryButton from '@/components/PrimaryButton.vue';
import TextInput from '@/components/TextInput.vue';
import Head from '@/components/Head.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  token: '',
  email: '',
  password: '',
  password_confirmation: ''
})

const loading = ref(false)
const status = ref('')
const errors = ref<Record<string, string>>({})

onMounted(() => {
  // Get token and email from URL query parameters
  const token = route.query.token as string
  const email = route.query.email as string
  
  if (token && email) {
    form.token = token
    form.email = email
  } else {
    // Redirect to forgot password if no token/email
    router.push('/forgot-password')
  }
})

async function submit() {
  loading.value = true
  errors.value = {}
  status.value = ''
  
  // Validate passwords match
  if (form.password !== form.password_confirmation) {
    errors.value.password_confirmation = 'Passwords do not match'
    loading.value = false
    return
  }
  
  const result = await authStore.resetPassword(
    form.password,
  )
  
  if (result.success) {
    status.value =  'Password has been reset successfully.'
    
    // Redirect to login after successful reset
    setTimeout(() => {
      router.push('/login')
    }, 3000)
  } else {
    errors.value = result.errors || {}
  }
  
  loading.value = false
}
</script>

<template>
  <GuestLayout>
    <Head>
      <title>Reset Password</title>
    </Head>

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

      <div class="mt-4">
        <InputLabel for="password" value="Password" />
        <TextInput
          id="password"
          type="password"
          class="mt-1 block w-full"
          v-model="form.password"
          required
          autocomplete="new-password"
          :error="!!errors.password"
        />
        <InputError class="mt-2" :message="errors.password" />
      </div>

      <div class="mt-4">
        <InputLabel
          for="password_confirmation"
          value="Confirm Password"
        />
        <TextInput
          id="password_confirmation"
          type="password"
          class="mt-1 block w-full"
          v-model="form.password_confirmation"
          required
          autocomplete="new-password"
          :error="!!errors.password_confirmation"
        />
        <InputError
          class="mt-2"
          :message="errors.password_confirmation"
        />
      </div>

      <div class="mt-4 flex items-center justify-end">
        <PrimaryButton
          :loading="loading"
          :disabled="loading"
        >
          Reset Password
        </PrimaryButton>
      </div>
    </form>

    <!-- Status message -->
    <div v-if="status" class="mt-4 text-sm text-green-600">
      {{ status }}
    </div>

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
