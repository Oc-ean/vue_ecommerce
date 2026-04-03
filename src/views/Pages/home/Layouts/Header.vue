<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.ts'
import { useCartStore } from '@/stores/cart.ts'



const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()


authStore.isAuthenticated

// console.log('user', authStore.user)
onMounted(() => {
    if (authStore.isAuthenticated && authStore.user) {
        cartStore.fetchCart(authStore.user.id)
    }

})

async function logout() {
    await authStore.logout()
    router.push('/')
}

</script>

<template>
    <nav class="fixed w-full z-20 top-0 start-0 border-b border-gray-200 shadow-sm
           dark:border-gray-700 bg-white dark:bg-gray-900">
        <div class="max-w-screen-xl mx-auto">
            <!-- Main navbar row - stays on one line -->
            <div class="flex items-center justify-between p-4 mx-auto ">
                <router-link to="/" class="flex items-center space-x-3 rtl:space-x-reverse flex-shrink-0 mr-3">
                    <img src="https://cdn-icons-png.flaticon.com/512/2331/2331970.png" class="h-7"
                        alt="Flowbite Logo" />
                    <span
                        class="self-center text-xl text-black dark:text-white text-heading font-semibold whitespace-nowrap">SwiftShop</span>
                </router-link>

                <!-- Desktop navigation - visible on md and up -->
                <div class="hidden md:flex md:order-1">
                    <ul class="font-medium flex flex-row space-x-8 rtl:space-x-reverse">
                        <li>
                            <router-link to="/" :class="[
                                'block py-2 px-3 rounded md:p-0',
                                $route.path === '/'
                                    ? 'text-blue-700 md:text-blue-700 md:dark:text-blue-500'
                                    : 'text-gray-900 md:hover:text-blue-700 dark:text-white'
                            ]">
                                Home
                            </router-link>
                        </li>
                        <li>
                            <router-link to="/products" :class="[
                                'block py-2 px-3 rounded md:p-0',
                                $route.path.startsWith('/products')
                                    ? 'text-blue-700 md:text-blue-700 md:dark:text-blue-500'
                                    : 'text-gray-900 md:hover:text-blue-700 dark:text-white'
                            ]">
                                Products
                            </router-link>
                        </li>
                        <li>
                            <a href="#"
                                class="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:hover:text-blue-700 md:p-0 dark:text-white md:dark:hover:text-blue-500 dark:hover:bg-gray-700 dark:hover:text-white md:dark:hover:bg-transparent">Categories</a>
                        </li>
                        <li>
                            <router-link to="/about" :class="[
                                'block py-2 px-3 rounded md:p-0',
                                $route.path.startsWith('/about')
                                    ? 'text-blue-700 md:text-blue-700 md:dark:text-blue-500'
                                    : 'text-gray-900 md:hover:text-blue-700 dark:text-white'
                            ]">
                                About
                            </router-link>
                        </li>
                    </ul>
                </div>

                <div class="flex items-center md:order-2 space-x-2 md:space-x-3 rtl:space-x-reverse">
                    <!-- Cart -->
                    <div>
                        <router-link to="/cart"
                            class="relative inline-flex items-center p-2 text-sm font-medium text-center text-white bg-blue-700 rounded-lg hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.2"
                                stroke="white" class="w-4 h-4">
                                <path stroke-linecap="round" stroke-linejoin="round"
                                    d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
                            </svg>
                            <span class="sr-only">cart</span>
                            <div
                                class="absolute inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold text-white bg-red-500 border-2 border-white rounded-full -top-2 -right-2">
                                {{ cartStore.itemCount }}
                            </div>
                        </router-link>
                    </div>

                    <!-- User Menu / Auth Buttons -->
                    <div class="flex items-center space-x-2 md:space-x-3">
                        <!-- If authenticated -->
                        <button v-if="authStore.isAuthenticated" type="button"
                            class="flex text-sm bg-gray-800 rounded-full md:mr-0 focus:ring-4 focus:ring-gray-300 dark:focus:ring-gray-600"
                            id="user-menu-button" aria-expanded="false" data-dropdown-toggle="user-dropdown"
                            data-dropdown-placement="bottom">
                            <span class="sr-only">Open user menu</span>
                            <img class="w-8 h-8 rounded-full bg-black dark:bg-white"
                                src="https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png"
                                alt="user photo">
                        </button>

                        <!-- If not authenticated -->
                        <div v-else class="flex items-center space-x-2">
                            <router-link to="/login" type="button"
                                class="inline-block text-white bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-md text-xs sm:text-sm px-3 py-1.5 text-center leading-5 whitespace-nowrap">
                                Login
                            </router-link>
                            <router-link to="/register" type="button"
                                class="inline-block text-white bg-green-600 hover:bg-green-700 focus:ring-4 focus:outline-none focus:ring-green-300 dark:focus:ring-green-800 font-medium rounded-md text-xs sm:text-sm px-3 py-1.5 text-center leading-5 whitespace-nowrap">
                                Register
                            </router-link>
                        </div>

                        <!-- Mobile menu button -->
                        <button data-collapse-toggle="navbar-user" type="button"
                            class="inline-flex items-center p-2 w-10 h-10 justify-center text-sm text-body text-black dark:text-white rounded-md md:hidden hover:bg-neutral-secondary-soft hover:text-heading focus:outline-none focus:ring-2 focus:ring-neutral-tertiary"
                            aria-controls="navbar-user" aria-expanded="false">
                            <span class="sr-only">Open main menu</span>
                            <svg class="w-6 h-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24"
                                height="24" fill="none" viewBox="0 0 24 24">
                                <path stroke="currentColor" stroke-linecap="round" stroke-width="2"
                                    d="M5 7h14M5 12h14M5 17h14" />
                            </svg>
                        </button>
                    </div>

                    <!-- Dropdown menu for authenticated user -->
                    <div v-if="authStore.isAuthenticated" id="user-dropdown"
                        class="z-50 hidden absolute right-4 top-16 w-44 rounded-lg shadow-lg border bg-white border-gray-200 dark:bg-gray-900 dark:border-gray-700">
                        <div class="px-4 py-3 text-sm border-b border-gray-200 dark:border-gray-700">
                            <span class="block font-medium text-gray-900 dark:text-gray-100">{{ authStore.user?.name
                                }}</span>
                            <span class="block text-gray-500 dark:text-gray-400 truncate">{{ authStore.user?.email
                                }}</span>
                        </div>
                        <ul class="p-2 text-sm font-medium text-gray-700 dark:text-gray-200">
                            <li>
                                <router-link to="/profile"
                                    class="flex items-center py-2 px-1 text-sm hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white">
                                    <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    Profile
                                </router-link>
                            </li>
                            <li>
                                <router-link to="/orders"
                                    class="flex items-center py-2 px-1 text-sm hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white">
                           <svg
  class="w-4 h-4 mr-2"
  fill="none"
  stroke="currentColor"
  viewBox="0 0 24 24"
  stroke-width="2"
  xmlns="http://www.w3.org/2000/svg"
>
  <!-- Document outline -->
  <path
    stroke-linecap="round"
    stroke-linejoin="round"
    d="M9 3h6l4 4v13a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z"
  />

  <!-- Text lines -->
  <path stroke-linecap="round" d="M9 11h6" />
  <path stroke-linecap="round" d="M9 15h6" />
</svg>



                                    Orders
                                </router-link>
                            </li>
                            <li>
                                <router-link to="#" @click.prevent="logout"
                                    class="flex items-center py-2 px-1 text-sm hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white">
                                    <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                    </svg>
                                    Sign out
                                </router-link>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            <!-- Mobile dropdown menu - BELOW the main row, full width -->
            <div class="hidden w-full border-t border-gray-200 dark:border-gray-700 md:hidden" id="navbar-user">
                <ul class="font-medium flex flex-col p-4 space-y-2 bg-white dark:bg-gray-900">
                    <li>
                        <router-link to="/" :class="[
                            'block py-2 px-3 rounded',
                            $route.path === '/'
                                ? 'text-blue-700 bg-blue-50 dark:bg-blue-900 dark:text-white'
                                : 'text-gray-900 hover:bg-gray-100 dark:text-white dark:hover:bg-gray-700'
                        ]">
                            Home
                        </router-link>
                    </li>
                    <li>
                        <router-link to="/products" :class="[
                            'block py-2 px-3 rounded',
                            $route.path.startsWith('/products')
                                ? 'text-blue-700 bg-blue-50 dark:bg-blue-900 dark:text-white'
                                : 'text-gray-900 hover:bg-gray-100 dark:text-white dark:hover:bg-gray-700'
                        ]">
                            Products
                        </router-link>
                    </li>
                    <li>
                        <a href="#"
                            class="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 dark:text-white dark:hover:bg-gray-700">Categories</a>
                    </li>
                    <li>
                        <router-link to="/about" :class="[
                            'block py-2 px-3 rounded',
                            $route.path.startsWith('/about')
                                ? 'text-blue-700 bg-blue-50 dark:bg-blue-900 dark:text-white'
                                : 'text-gray-900 hover:bg-gray-100 dark:text-white dark:hover:bg-gray-700'
                        ]">
                            About
                        </router-link>
                    </li>
                </ul>
            </div>
        </div>
    </nav>
</template>