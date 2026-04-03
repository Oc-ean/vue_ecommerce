<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.ts'
import GuestLayout from '@/components/GuestLayout.vue';
import InputError from '@/components/InputError.vue';
import InputLabel from '@/components/InputLabel.vue';
import PrimaryButton from '@/components/PrimaryButton.vue';
import Swal from 'sweetalert2';
import TextInput from '@/components/TextInput.vue';

const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  name: '',
  email: '',
  password: '',
  password_confirmation: ''
})

const loading = ref(false)
const status = ref('')
const errors = ref<Record<string, string>>({})

onMounted(() => {
  // If user is already authenticated, redirect to home
  if (authStore.isAuthenticated) {
    router.push('/')
  }
})

async function submit() {
  loading.value = true
  errors.value = {}
  status.value = ''
  
  const result = await authStore.registerAdmin(
    form.name,
    form.email,
    form.password,
    form.password_confirmation,
  
  )
  
  if (result.success) {
    status.value = 'Registration successful! Please check your email for verification.'
    
    // Auto login after registration
    const loginResult = await authStore.login(form.email, form.password)
    if (loginResult.success) {
      router.push('/admin/dashboard')
    }
  } else {
    errors.value = result.errors || {}
       Swal.fire({
                toast: true,
                position: 'top-end',
                title: errors.value.general,
                icon: 'error',
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
  }
  
  loading.value = false
}

async function registerWithGoogle() {
  loading.value = true
  errors.value = {}
  
  const result = await authStore.googleLogin(true)
  
  if (result.success) {
    router.push('/admin/dashboard')
  } else {
    errors.value = result.errors || {}
  }
  
  loading.value = false
}
</script>

<template>
  <GuestLayout>

    <!-- Page Title -->
    <div class="text-center mb-8">
      <h1 class="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
        Create Your Account
      </h1>
      <p class="mt-2 text-gray-600 dark:text-gray-300 text-sm">
        Fill in the form below to get started.
      </p>
    </div>

    <!-- Status Message -->
    <div v-if="status" class="mb-4 text-center text-sm text-green-600">
      {{ status }}
    </div>

    <!-- Registration Form -->
    <form @submit.prevent="submit" class="space-y-4">
      <div>
        <InputLabel for="name" value="Name" />
        <TextInput
          id="name"
          type="text"
          class="mt-1 block w-full"
          v-model="form.name"
          required
          autofocus
          autocomplete="name"
          :error="!!errors.name"
        />
        <InputError class="mt-2" :message="errors.name" />
      </div>

      <div>
        <InputLabel for="email" value="Email" />
        <TextInput
          id="email"
          type="email"
          class="mt-1 block w-full"
          v-model="form.email"
          required
          autocomplete="username"
          :error="!!errors.email"
        />
        <InputError class="mt-2" :message="errors.email" />
      </div>

      <div>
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

      <div>
        <InputLabel for="password_confirmation" value="Confirm Password" />
        <TextInput
          id="password_confirmation"
          type="password"
          class="mt-1 block w-full"
          v-model="form.password_confirmation"
          required
          autocomplete="new-password"
          :error="!!errors.password_confirmation"
        />
        <InputError class="mt-2" :message="errors.password_confirmation" />
      </div>

      <div class="flex items-center justify-between mt-4">
        <router-link
          to="/login"
          class="text-sm text-gray-600 underline hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
        >
          Already registered?
        </router-link>

        <PrimaryButton :loading="loading" :disabled="loading">
          Register
        </PrimaryButton>
      </div>
    </form>

    <!-- OR Divider -->
    <!-- <div class="flex items-center my-6">
      <div class="flex-grow border-t border-gray-300"></div>
      <span class="mx-4 text-gray-500 text-sm">Or register with</span>
      <div class="flex-grow border-t border-gray-300"></div>
    </div>

    <div>
      <button
        @click="registerWithGoogle"
        :disabled="loading"
        class="w-full flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      >
        <svg class="w-5 h-5 mr-2" viewBox="0 0 24 24">
          <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Continue with Google
      </button>
    </div> -->
  </GuestLayout>
</template>