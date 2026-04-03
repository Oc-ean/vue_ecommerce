<script setup lang="ts"> 
import { useAuthStore } from '@/stores/auth.ts'
import { useRouter } from 'vue-router'
import { onMounted, nextTick, watch } from 'vue'
import { initFlowbite } from 'flowbite'
import Navbar  from './NavBar.vue'
import Sidebar from './Sidebar.vue'
import Footer from './Footer.vue'


const authStore = useAuthStore()
const router = useRouter()

onMounted(async () => {
  initFlowbite()
})


</script>

<template>
<div class="antialiased min-h-screen  bg-gray-50 dark:bg-gray-900">

<!-- Navbar  start-->
<Navbar></Navbar>
<!-- Navbar end-->

    <!-- Sidebar -->
<Sidebar></Sidebar>
 <!-- Sidebar end-->
    <main class="p-2 md:ml-64 h-auto pt-12">

 <slot/>

     </main>

<Footer></Footer>
  </div>
  </template>