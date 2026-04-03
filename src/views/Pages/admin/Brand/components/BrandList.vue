<script setup lang="ts">
import { useBrandStore } from '@/stores/brand.ts'
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import type { Brand } from '@/types/models'
import CustomDialog from '@/components/CustomDialog.vue'
import Swal from 'sweetalert2'
import { initDropdowns } from 'flowbite'




interface Props {
    brands?: Brand[]
}

const props = defineProps<Props>()

const brandStore = useBrandStore()
const search = ref<string>('')
const dialogVisible = ref<boolean>(false)
const isEditMode = ref<boolean>(false)
const currentBrand = ref<Partial<Brand>>({})
const loading = computed(() => brandStore.loading)

// Use props brands or fallback to store
const displayBrands = computed(() => {
    return brandStore.allBrands
})

const filteredBrands = computed(() => {
    if (!search.value.trim()) return displayBrands.value

    return displayBrands.value.filter(brand =>
        brand.name.toLowerCase().includes(search.value.toLowerCase())
    )
})

onMounted(async () => {
    window.addEventListener('resize', handleResize);

    await brandStore.fetchAllBrands()
    await nextTick(() => {
        // 3. Tell Flowbite to find and initialize the new dropdowns
        initDropdowns();
    });
})

const openAddModal = () => {
    isEditMode.value = false
    currentBrand.value = { name: '' }
    dialogVisible.value = true
}

const openEditModal = (brand: Brand) => {
    isEditMode.value = true
    currentBrand.value = { ...brand }
    dialogVisible.value = true
}

const handleSubmit = async () => {
    if (!currentBrand.value.name?.trim()) {
        Swal.fire({
            title: 'Brand name is required', icon: 'error', position: "top-end",
            showConfirmButton: false, timer: 2000,
            timerProgressBar: true,
        })
        return
    }



    try {

        if (isEditMode.value && currentBrand.value.id) {
            await brandStore.updateBrand(currentBrand.value.id, {
                name: currentBrand.value.name
            })
        } else {
            await brandStore.createBrand({
                name: currentBrand.value.name!,
                slug: currentBrand.value.name!.toLowerCase().replace(/\s+/g, '-')
            })

        }

        dialogVisible.value = false
        resetForm()

        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Brand ${isEditMode.value ? 'updated' : 'created'} successfully!`,
            timer: 2000,
            timerProgressBar: true,
        });
    } catch (error) {
        Swal.fire({
            toast: true,
            icon: "error",
            position: "top-end",
            showConfirmButton: false,
            title: error || 'Error adding brand',
            timer: 2000,
            timerProgressBar: true,
        });
    }
};



const resetForm = () => {
    currentBrand.value = {}
    isEditMode.value = false

};





const deleteBrand = async (brand: Brand) => {

    await Swal.fire({
        title: 'Are you sure?',
        text: "You won't be able to revert this!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, delete!',
        timer: 2000,
        timerProgressBar: true,
    }).then(async (result) => {
        if (result.isConfirmed) {

            try {
                await brandStore.deleteBrand(brand.id)

            } catch (error) {
                console.error("Error deleting brand:", error);
            }

        }
    });
}

const handleClose = (done: () => void) => {
    resetForm()
    done()
}

const windowWidth = ref(window.innerWidth);

const handleResize = () => {
    windowWidth.value = window.innerWidth;
};


onUnmounted(() => {
    window.removeEventListener('resize', handleResize);
});

// 3. Computed property to determine the dialog width based on the breakpoint
const dialogWidth = computed(() => {
    const SM_BREAKPOINT = 640;

    // If the window width is 640px or greater (large screen), return fixed size.
    if (windowWidth.value >= SM_BREAKPOINT) {
        return '500px';
    } else {
        // If the window width is less than 640px (small screen), return 80%.
        return '80%';
    }
});

</script>

<style scoped>
::v-deep(.my-dialog),
::v-deep(.my-dialog .el-dialog__header),
::v-deep(.my-dialog .el-dialog__body),
::v-deep(.my-dialog .el-dialog__footer) {
    background-color: #1f2937;
    /* Tailwind gray-800 */
    color: white;
}

/* Optional: make the outer wrapper transparent so the modal overlay shows properly */
::v-deep(.my-dialog .el-dialog__wrapper) {
    background-color: transparent;
}
</style>

<template>
    <section class="bg-green-100 dark:bg-gray-900 p-3 sm:p-5">
        <!-- Add Dailog -->

          <CustomDialog
      v-model="dialogVisible"
      :title="isEditMode ? 'Edit Brand' : 'Add Brand'"
      :width="dialogWidth"
      :max-width="dialogWidth"
      :show-close="true"
      :close-on-click-outside="true"
      :close-on-escape="true"
      @close="resetForm"
    >
      <!-- Body content (default slot) -->
                  <form @submit.prevent="handleSubmit" class="max-w-md mx-auto space-y-5">

                <!-- Name -->
                <div class="relative w-full group">
                    <input v-model="currentBrand.name" type="text" id="floating_name" placeholder="Name" required class="block w-full text-sm px-0 py-2.5
             bg-gray-50 dark:bg-gray-800
             border-0 border-b-2 border-gray-300 dark:border-gray-600
             focus:outline-none focus:ring-0 focus:border-blue-500
             text-gray-900 dark:text-gray-100 peer" />
                    <label for="floating_name"
                        class="peer-focus:font-medium absolute text-sm text-gray-500 dark:text-gray-400 duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:left-0 peer-focus:text-blue-600 peer-focus:dark:text-blue-500 peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6">
                        Brand Name
                    </label>
                </div>

            </form>

      <!-- Footer slot -->
      <template #footer>
        <div class="flex items-center justify-end gap-4">
          <button
            type="button"
            @click="dialogVisible = false"
            class="px-6 py-2 rounded-lg bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          
          <button
            type="submit"
            @click="handleSubmit"
            :disabled="loading"
            class="text-white bg-blue-700 rounded-lg px-4 py-2 hover:bg-blue-800 focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ loading ? 'Saving...' : isEditMode ? 'Update' : 'Create' }}
          </button>
        </div>
      </template>
    </CustomDialog>

        <!-- <el-dialog v-model="dialogVisible" :width="dialogWidth" :before-close="handleClose" class="my-dialog"
            :show-close="false">

            <template #title>
                <div class="flex justify-between items-center">
                    <span class="text-gray-900 dark:text-gray-50 font-semibold text-lg">
                        {{ isEditMode ? 'Edit Brand' : 'Add Brand' }}
                    </span>
                    <button @click="dialogVisible = false"
                        class="text-gray-700 dark:text-gray-200 hover:text-gray-900 dark:hover:text-white focus:outline-none">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd"
                                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                                clip-rule="evenodd" />
                        </svg>
                    </button>
                </div>
            </template>




        </el-dialog> -->
        <!-- End Add Dailog -->




        <div class="mx-auto max-w-screen-xl px-4 lg:px-12">
            <!-- Start coding here -->
            <div class="bg-white dark:bg-gray-800 relative shadow-md sm:rounded-lg overflow-hidden">
                <div
                    class="flex flex-col md:flex-row items-center justify-between space-y-3 md:space-y-0 md:space-x-4 p-4">
                    <div class="w-full md:w-1/2">
                        <label for="simple-search" class="sr-only">Search</label>
                        <div class="relative w-full">
                            <div class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                                <svg aria-hidden="true" class="w-5 h-5 text-gray-500 dark:text-gray-400"
                                    fill="currentColor" viewbox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                    <path fill-rule="evenodd"
                                        d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                                        clip-rule="evenodd" />
                                </svg>
                            </div>
                            <input v-model="search" type="text" @clear="search = ''" id="simple-search"
                                class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full pl-10 p-2 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-primary-500 dark:focus:border-primary-500"
                                placeholder="Search" />
                        </div>

                    </div>
                    <div
                        class="w-full md:w-auto flex flex-col md:flex-row space-y-2 md:space-y-0 items-stretch md:items-center justify-end md:space-x-3 flex-shrink-0">
                        <button type="button" @click="openAddModal"
                            class="flex items-center justify-center text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-4 py-2 dark:bg-blue-600 dark:hover:bg-blue-700 focus:outline-none dark:focus:ring-blue-800">
                            <svg class="h-3.5 w-3.5 mr-2" fill="currentColor" viewbox="0 0 20 20"
                                xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                <path clip-rule="evenodd" fill-rule="evenodd"
                                    d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" />
                            </svg>
                            Add brand
                        </button>

                    </div>
                </div>


                <div v-if="loading && filteredBrands.length === 0" class="p-8 text-center">
                    <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p class="mt-2 text-gray-600 dark:text-gray-400">Loading brands...</p>
                </div>

                <div v-else-if="brandStore.error" class="p-4">
                    <div class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {{ brandStore.error }}
                        <button @click="brandStore.clearError()" class="float-right font-bold">&times;</button>
                    </div>
                </div>

                <div v-else class="overflow-x-auto">
                    <table class="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                        <thead class="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                            <tr>
                                <th scope="col" class="px-4 py-3">No :</th>
                                <th scope="col" class="px-4 py-3">Name</th>
                                <th scope="col" class="px-4 py-3">
                                    <span class="sr-only">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(brand, index) in filteredBrands" :key="brand.id"
                                class="border-b dark:border-gray-700">
                                <td class="px-4 py-3">
                                    {{ index + 1 }}
                                </td>

                                <td class="px-4 py-3 font-medium text-gray-900 whitespace-nowrap dark:text-white">
                                    {{ brand.name }}
                                </td>

                                <td class="px-4 py-3 flex items-center justify-end">
                                    <button :id="`dropdownButton-${brand.id}`"
                                        :data-dropdown-toggle="`dropdown-${brand.id}`"
                                        class="inline-flex items-center p-0.5 text-sm font-medium text-center text-gray-500 hover:text-gray-800 rounded-lg focus:outline-none dark:text-gray-400 dark:hover:text-gray-100"
                                        type="button">
                                        <svg class="w-5 h-5" fill="currentColor" aria-hidden="true" viewBox="0 0 20 20">
                                            <path
                                                d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                                        </svg>
                                    </button>

                                    <div :id="`dropdown-${brand.id}`"
                                        class="hidden z-10 w-44 bg-white rounded divide-y divide-gray-100 shadow dark:bg-gray-700 dark:divide-gray-600">
                                        <ul class="py-1 text-sm text-gray-700 dark:text-gray-200">
                                            <li>
                                                <a href="#"
                                                    class="block py-2 px-4 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white">Show</a>
                                            </li>
                                            <li>
                                                <button @click="openEditModal(brand)"
                                                    class="block w-full text-left py-2 px-4 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white">
                                                    Edit
                                                </button>
                                            </li>
                                        </ul>
                                        <div class="py-1">
                                            <a href="#" @click="deleteBrand(brand)"
                                                class="block py-2 px-4 text-sm text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 dark:text-gray-200 dark:hover:text-white">Delete</a>
                                        </div>
                                    </div>
                                </td>

                            </tr>

                            <tr v-if="filteredBrands.length === 0">
                                <td colspan="3" class="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                    No brands found
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <nav class="flex flex-col md:flex-row justify-between items-start md:items-center space-y-3 md:space-y-0 p-4"
                    aria-label="Table navigation">
                    <span class="text-sm font-normal text-gray-500 dark:text-gray-400">
                        Showing
                        <span class="font-semibold text-gray-900 dark:text-white">1-10</span>
                        of
                        <span class="font-semibold text-gray-900 dark:text-white">1000</span>
                    </span>
                    <ul class="inline-flex items-stretch -space-x-px">
                        <li>
                            <a href="#"
                                class="flex items-center justify-center h-full py-1.5 px-3 ml-0 text-gray-500 bg-white rounded-l-lg border border-gray-300 hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white">
                                <span class="sr-only">Previous</span>
                                <svg class="w-5 h-5" aria-hidden="true" fill="currentColor" viewbox="0 0 20 20"
                                    xmlns="http://www.w3.org/2000/svg">
                                    <path fill-rule="evenodd"
                                        d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                                        clip-rule="evenodd" />
                                </svg>
                            </a>
                        </li>
                        <li>
                            <a href="#"
                                class="flex items-center justify-center text-sm py-2 px-3 leading-tight text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white">1</a>
                        </li>
                        <li>
                            <a href="#"
                                class="flex items-center justify-center text-sm py-2 px-3 leading-tight text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white">2</a>
                        </li>
                        <li>
                            <a href="#" aria-current="page"
                                class="flex items-center justify-center text-sm z-10 py-2 px-3 leading-tight text-primary-600 bg-primary-50 border border-primary-300 hover:bg-primary-100 hover:text-primary-700 dark:border-gray-700 dark:bg-gray-700 dark:text-white">3</a>
                        </li>
                        <li>
                            <a href="#"
                                class="flex items-center justify-center text-sm py-2 px-3 leading-tight text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white">...</a>
                        </li>
                        <li>
                            <a href="#"
                                class="flex items-center justify-center text-sm py-2 px-3 leading-tight text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white">100</a>
                        </li>
                        <li>
                            <a href="#"
                                class="flex items-center justify-center h-full py-1.5 px-3 leading-tight text-gray-500 bg-white rounded-r-lg border border-gray-300 hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white">
                                <span class="sr-only">Next</span>
                                <svg class="w-5 h-5" aria-hidden="true" fill="currentColor" viewbox="0 0 20 20"
                                    xmlns="http://www.w3.org/2000/svg">
                                    <path fill-rule="evenodd"
                                        d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                                        clip-rule="evenodd" />
                                </svg>
                            </a>
                        </li>
                    </ul>
                </nav>
            </div>
        </div>
    </section>
</template>
