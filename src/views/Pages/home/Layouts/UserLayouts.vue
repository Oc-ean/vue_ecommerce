<script setup lang="ts">
import { onMounted } from 'vue';
import { initFlowbite } from 'flowbite'
import Header from './Header.vue';
import Footer from './Footer.vue';
onMounted(() => {
    initFlowbite();
})


</script>
<template>
    <div class="antialiased  min-h-screen bg-gray-50 dark:bg-gray-900">
        <!-- heaader -->
<Header></Header>

        <!-- header end -->

        <!-- main content -->
            <main class="p-2 pt-1">

    <slot/>
    </main>
        <!-- main content end -->

        <!-- footer -->

<Footer></Footer>
        <!-- end footer -->

    </div>



</template>