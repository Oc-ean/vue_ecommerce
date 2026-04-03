<script setup lang="ts">
import type router from '@/router';

</script>

<template>
   <footer class="fixed bottom-0 left-0 w-full z-20 
  border-t border-gray-200 shadow-sm
  dark:border-gray-700 bg-white dark:bg-gray-900
  py-2 px-4 md:p-6
  flex flex-col md:flex-row md:items-center md:justify-between
  text-center sm:text-center md:text-left">

  <span class="text-sm text-gray-700 dark:text-gray-300 
               mb-1 md:mb-0">
    © 2023
    <a href="#" class="hover:underline text-blue-600 dark:text-blue-400">
      SwiftShop™
    </a>. All Rights Reserved.
  </span>

  <ul class="flex flex-wrap justify-center md:justify-end 
             items-center gap-1 md:gap-6
             text-sm font-medium 
             text-gray-700 dark:text-gray-300">
                <li>
                <router-link to="/about" :class="[
                    'block py-2 pl-3 pr-4 rounded md:p-0',
                    $route.path.startsWith('/about')
                        ? 'text-blue-700 md:text-blue-700 md:dark:text-blue-500'
                        : 'text-gray-900  md:hover:text-blue-700 dark:text-white'
                ]">
                    About
                </router-link>
            </li>

            <li>
                <router-link to="/privacy-policy" :class="[
                    'block py-2 pl-3 pr-4 rounded md:p-0',
                    $route.path.startsWith('/privacy-policy')
                        ? 'text-blue-700 md:text-blue-700 md:dark:text-blue-500'
                        : 'text-gray-900  md:hover:text-blue-700 dark:text-white'
                ]">
                    Privacy Policy
                </router-link>
            </li>

            <li>
                <a href="#" class="hover:text-blue-600 dark:hover:text-blue-400">
                    Licensing
                </a>
            </li>

            <li>
                <router-link to="/contact" :class="[
                    'block py-2 pl-3 pr-4 rounded md:p-0',
                    $route.path.startsWith('/contact')
                        ? 'text-blue-700 md:text-blue-700 md:dark:text-blue-500'
                        : 'text-gray-900  md:hover:text-blue-700 dark:text-white'
                ]">
                    Contact
                </router-link>
            </li>
  </ul>
</footer>

</template>