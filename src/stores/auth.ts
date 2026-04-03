// Update src/stores/authStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { AuthService } from '@/services/authService'
import type { User } from '@/types/models'
import { useCartStore } from '@/stores/cart.ts'

import { supabase } from '@/config/supabase.ts'


export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const loading = ref(false)
  const errors = ref<Record<string, string>>({})
  const status = ref<string>('')

  const authService = new AuthService()
  const cartStore = useCartStore()

  // supabase.auth.onAuthStateChange(async (event, session) => {
  //   loading.value = true

  //   if (session?.user) {
  //     const profile = await authService.getUserById(session.user.id)
  //     user.value = profile
  //   } else {
  //     user.value = null
  //   }

  //   loading.value = false
  // })

  // Getters
  const isAuthenticated = computed(() => !!user.value)
  const isAdmin = computed(() => user.value?.isAdmin || false)
  const hasErrors = computed(() => Object.keys(errors.value).length > 0)

  async function login(email: string, password: string, remember: boolean = false) {
    loading.value = true
    errors.value = {}
    status.value = ''


    console.log('email', email)
    console.log('password', password)

    try {
      await authService.loginWithEmail(email, password)


      await fetchCurrentUser()

      if (remember) {
        localStorage.setItem('rememberMe', 'true')
      }

      if (user.value) {
        await cartStore.mergeGuestCart(user.value.id)
 cartStore.clearGuestCart()
      }

      return { success: true }
    } catch (error: any) {
      handleAuthError(error)
      return { success: false, errors: errors.value }
    } finally {
      loading.value = false
    }
  }

  async function register(name: string, email: string, password: string, passwordConfirmation: string,) {
    loading.value = true
    errors.value = {}
    status.value = ''

    try {

      if (password !== passwordConfirmation) {
        errors.value = { password_confirmation: 'Passwords do not match' }
        return { success: false, errors: errors.value }
      }

      const newUser = await authService.registerWithEmail(name, email, password,)
      user.value = newUser

      status.value = 'Registration successful! You can now login.'
      return { success: true }

    } catch (error: any) {
      handleAuthError(error)
      return { success: false, errors: errors.value }
    } finally {
      loading.value = false
    }
  }

  async function registerAdmin(name: string, email: string, password: string, passwordConfirmation: string) {
    loading.value = true
    errors.value = {}
    status.value = ''

    try {
      if (password !== passwordConfirmation) {
        errors.value = { password_confirmation: 'Passwords do not match' }
        return { success: false, errors: errors.value }
      }

      const newUser = await authService.registerAdminWithEmail(name, email, password,)
      user.value = newUser

      status.value = 'Registration successful! You can now login.'
      return { success: true }
    } catch (error: any) {
      handleAuthError(error)
      return { success: false, errors: errors.value }
    } finally {
      loading.value = false
    }
  }

  async function googleLogin(isAdmin?: boolean) {
    loading.value = true
    errors.value = {}

    try {
      await authService.loginWithGoogle(isAdmin)
      await fetchCurrentUser()
      if (user.value) {
        await cartStore.mergeGuestCart(user.value.id)
      }
      return { success: true }
    } catch (error: any) {
      handleAuthError(error)
      return { success: false, errors: errors.value }
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    await authService.logout()
    user.value = null
    errors.value = {}
    status.value = ''

    // Clear remember me
    localStorage.removeItem('rememberMe')
    localStorage.clear()

  }

  async function fetchCurrentUser() {
    const { data: sessionData } = await supabase.auth.getSession()

    console.log('Fetch here')
    if (!sessionData.session) {
      user.value = null
      return
    }

    const userRow = await authService.getUserById(
      sessionData.session.user.id
    )

    console.log('User row data' , userRow)

    user.value = userRow
  }


  // async function fetchCurrentUser() {
  //   try {
  //     user.value = await authService.getCurrentUser()
  //   } catch (error) {
  //     console.error('Failed to fetch current user:', error)
  //     user.value = null
  //   }
  // }

  // Password reset methods
  async function requestPasswordReset(email: string) {
    loading.value = true
    errors.value = {}
    status.value = ''

    try {
      // Note: Firebase handles password reset differently
      // We need to use Firebase Auth's sendPasswordResetEmail
      await authService.requestPasswordReset(email)
      status.value = 'Password reset link has been sent to your email.'
      return { success: true }
    } catch (error: any) {
      handleAuthError(error)
      return { success: false, errors: errors.value }
    } finally {
      loading.value = false
    }
  }

  async function resetPassword(password: string) {
    loading.value = true
    errors.value = {}

    try {
      await authService.resetPassword(password,)
      status.value = 'Password has been reset successfully.'
      return { success: true }
    } catch (error: any) {
      handleAuthError(error)
      return { success: false, errors: errors.value }
    } finally {
      loading.value = false
    }
  }

  function clearErrors() {
    errors.value = {}
  }

  function clearStatus() {
    status.value = ''
  }
  function handleAuthError(error: any) {
    console.error('Auth error:', error)

    const message = error?.message || 'Authentication failed'

    if (message.includes('Invalid login credentials')) {
      errors.value = { general: 'Invalid email or password.' }
    } else if (message.includes('Email not confirmed')) {
      errors.value = { general: 'Please confirm your email before logging in.' }
    } else {
      errors.value = { general: message }
    }
  }


  return {
    user,
    loading,
    errors,
    status,
    isAuthenticated,
    isAdmin,
    hasErrors,
    login,
    register,
    registerAdmin,
    googleLogin,
    logout,
    fetchCurrentUser,
    requestPasswordReset,
    resetPassword,
    clearErrors,
    clearStatus
  }
}, {
  persist: true
})