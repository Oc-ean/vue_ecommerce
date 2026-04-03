<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useAuthStore } from '@/stores/auth'
import UserLayout from '../home/Layouts/UserLayouts.vue'
import CustomDialog from '@/components/CustomDialog.vue'
import Swal from 'sweetalert2'
import type { UserAddress } from '@/types/models'
import AdminLayout from '../admin/components/AdminLayout.vue'

const userStore = useUserStore()
const authStore = useAuthStore()

// State
const activeTab = ref<'profile' | 'addresses'>('profile')
const editProfileDialog = ref(false)
const addressDialog = ref(false)
const isEditingAddress = ref(false)
const currentAddressId = ref<string>('')

// Profile form
const profileForm = ref({
  name: '',
  email: '',
})

// Address form
const addressForm = ref<Partial<UserAddress>>({
  type: 'shipping',
  address1: '',
  address2: '',
  city: '',
  state: '',
  zipcode: '',
  countryCode: 'US',
  isMain: false
})

// Computed
const currentUser = computed(() => authStore.user)
const userAddresses = computed(() => 
  currentUser.value ? userStore.getUserAddresses(currentUser.value.id) : []
)
const loading = computed(() => userStore.loading)

// Load data
onMounted(async () => {
  if (currentUser.value) {
    await userStore.fetchUserAddresses(currentUser.value.id)
    
    // Populate profile form
    profileForm.value = {
      name: currentUser.value.name || '',
      email: currentUser.value.email || '',
    }
  }
})

// Profile actions
const openEditProfile = () => {
  editProfileDialog.value = true
}

const updateProfile = async () => {
  if (!currentUser.value) return
  
  try {
    await userStore.updateUserProfile(currentUser.value.id, profileForm.value)
    editProfileDialog.value = false
    
    Swal.fire({
      toast: true,
      icon: 'success',
      position: 'top-end',
      showConfirmButton: false,
      title: 'Profile updated successfully!',
      timer: 2000,
      timerProgressBar: true
    })
  } catch (error) {
    Swal.fire({
      toast: true,
      icon: 'error',
      position: 'top-end',
      showConfirmButton: false,
      title: 'Failed to update profile',
      timer: 2000,
      timerProgressBar: true
    })
  }
}

// Address actions
const openAddAddress = () => {
  isEditingAddress.value = false
  addressForm.value = {
    type: 'shipping',
    address1: '',
    address2: '',
    city: '',
    state: '',
    zipcode: '',
    countryCode: 'US',
    isMain: false
  }
  addressDialog.value = true
}

const openEditAddress = (address: UserAddress) => {
  isEditingAddress.value = true
  currentAddressId.value = address.id
  addressForm.value = { ...address }
  addressDialog.value = true
}

const saveAddress = async () => {
  if (!currentUser.value) return
  
  try {
    if (isEditingAddress.value && currentAddressId.value) {
      await userStore.updateUserAddress(currentAddressId.value, addressForm.value)
    } else {
      await userStore.addUserAddress(currentUser.value.id, addressForm.value as Omit<UserAddress, 'id' | 'userId'>)
    }
    
    addressDialog.value = false
    await userStore.fetchUserAddresses(currentUser.value.id)
    
    Swal.fire({
      toast: true,
      icon: 'success',
      position: 'top-end',
      showConfirmButton: false,
      title: `Address ${isEditingAddress.value ? 'updated' : 'added'} successfully!`,
      timer: 2000,
      timerProgressBar: true
    })
  } catch (error) {
    Swal.fire({
      toast: true,
      icon: 'error',
      position: 'top-end',
      showConfirmButton: false,
      title: 'Failed to save address',
      timer: 2000,
      timerProgressBar: true
    })
  }
}

const setAsMain = async (addressId: string) => {
  if (!currentUser.value) return
  
  try {
    await userStore.setMainAddress(currentUser.value.id, addressId)
    await userStore.fetchUserAddresses(currentUser.value.id)
    
    Swal.fire({
      toast: true,
      icon: 'success',
      position: 'top-end',
      showConfirmButton: false,
      title: 'Main address updated!',
      timer: 2000,
      timerProgressBar: true
    })
  } catch (error) {
    Swal.fire({
      toast: true,
      icon: 'error',
      position: 'top-end',
      showConfirmButton: false,
      title: 'Failed to update main address',
      timer: 2000,
      timerProgressBar: true
    })
  }
}

const deleteAddress = async (addressId: string) => {
  const result = await Swal.fire({
    title: 'Delete Address?',
    text: "This action cannot be undone!",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Yes, delete it!'
  })
  
  if (result.isConfirmed) {
    try {
      await userStore.deleteUserAddress(addressId)
      if (currentUser.value) {
        await userStore.fetchUserAddresses(currentUser.value.id)
      }
      
      Swal.fire({
        toast: true,
        icon: 'success',
        position: 'top-end',
        showConfirmButton: false,
        title: 'Address deleted successfully!',
        timer: 2000,
        timerProgressBar: true
      })
    } catch (error) {
      Swal.fire({
        toast: true,
        icon: 'error',
        position: 'top-end',
        showConfirmButton: false,
        title: 'Failed to delete address',
        timer: 2000,
        timerProgressBar: true
      })
    }
  }
}
</script>

<template>
  <UserLayout v-if="!authStore.user?.isAdmin">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Page Header -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white">My Profile</h1>
        <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Manage your account settings and addresses
        </p>
      </div>

      <!-- Tabs -->
      <div class="border-b border-gray-200 dark:border-gray-700 mb-8">
        <nav class="flex space-x-8">
          <button
            @click="activeTab = 'profile'"
            :class="[
              'pb-4 px-1 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'profile'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            ]"
          >
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Profile Information
          </button>
          
          <button
            @click="activeTab = 'addresses'"
            :class="[
              'pb-4 px-1 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'addresses'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            ]"
          >
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Addresses
          </button>
        </nav>
      </div>

      <!-- Profile Tab -->
      <div v-if="activeTab === 'profile'" class="space-y-6">
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div class="flex items-center justify-between mb-6">
            <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Personal Information</h2>
            <button
              @click="openEditProfile"
              class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Edit Profile
            </button>
          </div>

          <div class="space-y-4">
            <div class="flex items-start">
              <div class="w-32 text-sm font-medium text-gray-500 dark:text-gray-400">Name</div>
              <div class="flex-1 text-gray-900 dark:text-white">{{ currentUser?.name || 'Not set' }}</div>
            </div>
            
            <div class="flex items-start">
              <div class="w-32 text-sm font-medium text-gray-500 dark:text-gray-400">Email</div>
              <div class="flex-1 text-gray-900 dark:text-white">{{ currentUser?.email || 'Not set' }}</div>
            </div>
            
    
          </div>
        </div>
      </div>

      <!-- Addresses Tab -->
      <div v-if="activeTab === 'addresses'">
        <div class="mb-6 flex justify-end">
          <button
            @click="openAddAddress"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Add New Address
          </button>
        </div>

        <!-- Addresses Grid -->
        <div v-if="userAddresses.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            v-for="address in userAddresses"
            :key="address.id"
            class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border-2 transition-all"
            :class="address.isMain ? 'border-blue-500' : 'border-gray-200 dark:border-gray-700'"
          >
            <div class="p-6">
              <!-- Header -->
              <div class="flex items-start justify-between mb-4">
                <div class="flex items-center gap-2">
                  <span
                    class="px-3 py-1 rounded-full text-xs font-medium"
                    :class="address.type === 'shipping' 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'"
                  >
                    {{ address.type }}
                  </span>
                  <span
                    v-if="address.isMain"
                    class="px-3 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded-full text-xs font-medium"
                  >
                    Main
                  </span>
                </div>
                
                <!-- Actions Dropdown -->
                <div class="flex gap-2">
                  <button
                    @click="openEditAddress(address)"
                    class="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    title="Edit"
                  >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  
                  <button
                    v-if="!address.isMain"
                    @click="deleteAddress(address.id)"
                    class="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    title="Delete"
                  >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>

              <!-- Address Details -->
              <div class="space-y-1 text-gray-600 dark:text-gray-300 text-sm mb-4">
                <p>{{ address.address1 }}</p>
                <p v-if="address.address2">{{ address.address2 }}</p>
                <p>{{ address.city }}, {{ address.state }} {{ address.zipcode }}</p>
                <p>{{ address.countryCode }}</p>
              </div>

              <!-- Set as Main Button -->
              <button
                v-if="!address.isMain"
                @click="setAsMain(address.id)"
                class="w-full py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Set as Main Address
              </button>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="text-center py-12">
          <svg class="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">No addresses yet</h3>
          <p class="text-gray-500 dark:text-gray-400 mb-4">Add your first address to get started</p>
          <button
            @click="openAddAddress"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Add Address
          </button>
        </div>
      </div>
    </div>

    <!-- Edit Profile Dialog -->
    <CustomDialog
      v-model="editProfileDialog"
      title="Edit Profile"
      max-width="500px"
    >
      <form @submit.prevent="updateProfile" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Name
          </label>
          <input
            v-model="profileForm.name"
            type="text"
            required
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Email
          </label>
          <input
            v-model="profileForm.email"
            type="email"
            required
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

      </form>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <button
            @click="editProfileDialog = false"
            class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
          <button
            @click="updateProfile"
            :disabled="loading"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            {{ loading ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </template>
    </CustomDialog>

    <!-- Add/Edit Address Dialog -->
    <CustomDialog
      v-model="addressDialog"
      :title="isEditingAddress ? 'Edit Address' : 'Add New Address'"
      max-width="600px"
    >
      <form @submit.prevent="saveAddress" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Address Type
          </label>
          <select
            v-model="addressForm.type"
            required
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="shipping">Shipping</option>
            <option value="billing">Billing</option>
          </select>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Address Line 1
          </label>
          <input
            v-model="addressForm.address1"
            type="text"
            required
            placeholder="Street address, P.O. box"
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Address Line 2 (Optional)
          </label>
          <input
            v-model="addressForm.address2"
            type="text"
            placeholder="Apartment, suite, unit, building, floor, etc."
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              City
            </label>
            <input
              v-model="addressForm.city"
              type="text"
              required
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              State/Province
            </label>
            <input
              v-model="addressForm.state"
              type="text"
              required
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              ZIP/Postal Code
            </label>
            <input
              v-model="addressForm.zipcode"
              type="text"
              required
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Country Code
            </label>
            <input
              v-model="addressForm.countryCode"
              type="text"
              required
              placeholder="US"
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div class="flex items-center">
          <input
            v-model="addressForm.isMain"
            type="checkbox"
            id="isMain"
            class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
          />
          <label for="isMain" class="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Set as main address
          </label>
        </div>
      </form>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <button
            @click="addressDialog = false"
            class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
          <button
            @click="saveAddress"
            :disabled="loading"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            {{ loading ? 'Saving...' : isEditingAddress ? 'Update Address' : 'Add Address' }}
          </button>
        </div>
      </template>
    </CustomDialog>
  </UserLayout>
  <AdminLayout v-else>
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Page Header -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white">My Profile</h1>
        <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Manage your account settings and addresses
        </p>
      </div>

      <!-- Tabs -->
      <div class="border-b border-gray-200 dark:border-gray-700 mb-8">
        <nav class="flex space-x-8">
          <button
            @click="activeTab = 'profile'"
            :class="[
              'pb-4 px-1 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'profile'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            ]"
          >
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Profile Information
          </button>
          
          <button
            @click="activeTab = 'addresses'"
            :class="[
              'pb-4 px-1 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'addresses'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            ]"
          >
            <svg class="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Addresses
          </button>
        </nav>
      </div>

      <!-- Profile Tab -->
      <div v-if="activeTab === 'profile'" class="space-y-6">
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div class="flex items-center justify-between mb-6">
            <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Personal Information</h2>
            <button
              @click="openEditProfile"
              class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Edit Profile
            </button>
          </div>

          <div class="space-y-4">
            <div class="flex items-start">
              <div class="w-32 text-sm font-medium text-gray-500 dark:text-gray-400">Name</div>
              <div class="flex-1 text-gray-900 dark:text-white">{{ currentUser?.name || 'Not set' }}</div>
            </div>
            
            <div class="flex items-start">
              <div class="w-32 text-sm font-medium text-gray-500 dark:text-gray-400">Email</div>
              <div class="flex-1 text-gray-900 dark:text-white">{{ currentUser?.email || 'Not set' }}</div>
            </div>
            
    
          </div>
        </div>
      </div>

      <!-- Addresses Tab -->
      <div v-if="activeTab === 'addresses'">
        <div class="mb-6 flex justify-end">
          <button
            @click="openAddAddress"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Add New Address
          </button>
        </div>

        <!-- Addresses Grid -->
        <div v-if="userAddresses.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            v-for="address in userAddresses"
            :key="address.id"
            class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border-2 transition-all"
            :class="address.isMain ? 'border-blue-500' : 'border-gray-200 dark:border-gray-700'"
          >
            <div class="p-6">
              <!-- Header -->
              <div class="flex items-start justify-between mb-4">
                <div class="flex items-center gap-2">
                  <span
                    class="px-3 py-1 rounded-full text-xs font-medium"
                    :class="address.type === 'shipping' 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'"
                  >
                    {{ address.type }}
                  </span>
                  <span
                    v-if="address.isMain"
                    class="px-3 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded-full text-xs font-medium"
                  >
                    Main
                  </span>
                </div>
                
                <!-- Actions Dropdown -->
                <div class="flex gap-2">
                  <button
                    @click="openEditAddress(address)"
                    class="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    title="Edit"
                  >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  
                  <button
                    v-if="!address.isMain"
                    @click="deleteAddress(address.id)"
                    class="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    title="Delete"
                  >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>

              <!-- Address Details -->
              <div class="space-y-1 text-gray-600 dark:text-gray-300 text-sm mb-4">
                <p>{{ address.address1 }}</p>
                <p v-if="address.address2">{{ address.address2 }}</p>
                <p>{{ address.city }}, {{ address.state }} {{ address.zipcode }}</p>
                <p>{{ address.countryCode }}</p>
              </div>

              <!-- Set as Main Button -->
              <button
                v-if="!address.isMain"
                @click="setAsMain(address.id)"
                class="w-full py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Set as Main Address
              </button>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="text-center py-12">
          <svg class="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">No addresses yet</h3>
          <p class="text-gray-500 dark:text-gray-400 mb-4">Add your first address to get started</p>
          <button
            @click="openAddAddress"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Add Address
          </button>
        </div>
      </div>
    </div>

    <!-- Edit Profile Dialog -->
    <CustomDialog
      v-model="editProfileDialog"
      title="Edit Profile"
      max-width="500px"
      width="500px"
    >
      <form @submit.prevent="updateProfile" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Name
          </label>
          <input
            v-model="profileForm.name"
            type="text"
            required
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Email
          </label>
          <input
            v-model="profileForm.email"
            type="email"
            required
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

      </form>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <button
            @click="editProfileDialog = false"
            class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
          <button
            @click="updateProfile"
            :disabled="loading"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            {{ loading ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </template>
    </CustomDialog>

    <!-- Add/Edit Address Dialog -->
    <CustomDialog
      v-model="addressDialog"
      :title="isEditingAddress ? 'Edit Address' : 'Add New Address'"
      max-width="600px"
    >
      <form @submit.prevent="saveAddress" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Address Type
          </label>
          <select
            v-model="addressForm.type"
            required
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="shipping">Shipping</option>
            <option value="billing">Billing</option>
          </select>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Address Line 1
          </label>
          <input
            v-model="addressForm.address1"
            type="text"
            required
            placeholder="Street address, P.O. box"
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Address Line 2 (Optional)
          </label>
          <input
            v-model="addressForm.address2"
            type="text"
            placeholder="Apartment, suite, unit, building, floor, etc."
            class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              City
            </label>
            <input
              v-model="addressForm.city"
              type="text"
              required
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              State/Province
            </label>
            <input
              v-model="addressForm.state"
              type="text"
              required
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              ZIP/Postal Code
            </label>
            <input
              v-model="addressForm.zipcode"
              type="text"
              required
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Country Code
            </label>
            <input
              v-model="addressForm.countryCode"
              type="text"
              required
              placeholder="US"
              class="w-full px-4 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div class="flex items-center">
          <input
            v-model="addressForm.isMain"
            type="checkbox"
            id="isMain"
            class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
          />
          <label for="isMain" class="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Set as main address
          </label>
        </div>
      </form>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <button
            @click="addressDialog = false"
            class="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
          <button
            @click="saveAddress"
            :disabled="loading"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            {{ loading ? 'Saving...' : isEditingAddress ? 'Update Address' : 'Add Address' }}
          </button>
        </div>
      </template>
    </CustomDialog>
  </AdminLayout>
</template>