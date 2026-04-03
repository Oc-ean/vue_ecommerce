<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted, nextTick } from 'vue'
import { useProductStore } from '@/stores/product.ts'
import { useCategoryStore } from '@/stores/category.ts'
import { useAuthStore } from '@/stores/auth'
import { useBrandStore } from '@/stores/brand.ts'
import { Plus } from '@element-plus/icons-vue'
import type { UploadFile, UploadFiles, UploadUserFile } from 'element-plus'
import Swal from 'sweetalert2'
import { initDropdowns } from 'flowbite'
import CustomDialog from '@/components/CustomDialog.vue'

import type { Product, ProductImage } from '@/types/models'


interface Props {
    products?: Product[]
}

const props = defineProps<Props>()

// Pinia stores
const productStore = useProductStore()
const categoryStore = useCategoryStore()
const brandStore = useBrandStore()
const authStore = useAuthStore()

// State
const search = ref<string>('')
const dialogVisible = ref<boolean>(false)
const isEditMode = ref<boolean>(false)
const selectedBrands = ref<string[]>([])
const productImages = ref<UploadFile[]>([])
const dialogImageUrl = ref("");
const imagePreviewDialogVisible = ref<boolean>(false);
const currentProduct = ref<Partial<Product>>({
    title: '',
    price: 0,
    quantity: 0,
    description: '',
    published: true,
    categoryId: '',
    brandId: '',
})

// Form state
const existingImages = ref<ProductImage[]>([])

// Computed
const loading = computed(() => productStore.loading)
const displayProducts = computed(() => {
    return productStore.allProducts
})

const filteredProducts = computed(() => {
    let filtered = displayProducts.value

    if (search.value.trim()) {
        filtered = filtered.filter(product =>
            product.title.toLowerCase().includes(search.value.toLowerCase())
        )
    }

    if (selectedBrands.value.length > 0) {
        filtered = filtered.filter(product =>
            selectedBrands.value.includes(product.brandId)
        )
    }

    return filtered
})

// Load initial data
onMounted(async () => {
    window.addEventListener('resize', handleResize);

    await productStore.fetchProductsWithRelations()

    await categoryStore.fetchAllCategories()
    await brandStore.fetchAllBrands()

    await nextTick(() => {
        initDropdowns();
    });
})

// Modal handler

const openAddModal = () => {
    isEditMode.value = false
    currentProduct.value = {
        title: '',
        price: 0,
        quantity: 0,
        description: '',
        published: true,
        categoryId: '',
        brandId: '',
        inStock: true
    }
    productImages.value = []
    existingImages.value = []
    dialogVisible.value = true
}

const openEditModal = async (product: Product) => {
    isEditMode.value = true
    currentProduct.value = { ...product }

    // Load product images
    if (product.id) {
        const images = await productStore.fetchProductImages(product.id)
        existingImages.value = images
    }

    productImages.value = []
    dialogVisible.value = true
}

// File upload handlers
const handleFileChange = (file: any) => {
    productImages.value.push = file;

    console.log('Current Files:', productImages.value.map(f => f.name));

}

const handlePictureCardPreview = (file: any) => {
    // Create a new window or modal to show the image
    dialogImageUrl.value = file.url
    imagePreviewDialogVisible.value = true

}

const handleRemove = (file: any) => {

    // productImages.value = fileList ;
    const index = productImages.value.findIndex(f => f.uid === file.uid)
    if (index !== -1) {
        productImages.value.splice(index, 1)
        console.log('Removed file. Current files:', productImages.value.map(f => f.name));

    }


}

const handleSubmit = async () => {
    if (!validateForm()) return

    try {
        const wasEditMode = isEditMode.value

        const productData = {
            title: currentProduct.value.title!,
            slug: generateSlug(currentProduct.value.title!),
            description: currentProduct.value.description || '',
            price: Number(currentProduct.value.price) || 0,
            quantity: Number(currentProduct.value.quantity) || 0,
            brandId: currentProduct.value.brandId!,
            categoryId: currentProduct.value.categoryId!,
            published: Boolean(currentProduct.value.published),
            createdById: authStore.user?.id, 
            updatedById: authStore.user?.id
        }

        const files = productImages.value
            .filter(file => file.raw)
            .map(file => file.raw!) as File[]

        if (isEditMode.value && currentProduct.value.id) {
            await productStore.updateProduct(currentProduct.value.id, productData, files)

            // Upload new images if any
            if (files.length > 0) {
                console.log('New images to upload:', files)
            }
        } else {
            await productStore.createProduct(productData as Omit<Product, 'id'>, files)

        }

        dialogVisible.value = false
        resetForm()
        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Product ${wasEditMode ? 'updated' : 'created'} successfully!`,
            timer: 2000,
            timerProgressBar: true,
        });

    } catch (error) {
        console.error("Error adding product:", error);
    }
};

///delete image 
const deleteImage = async (productId: string, imageId: string, index: number) => {
    try {



        await productStore.deleteProductImage(productId, imageId)

        existingImages.value.splice(index, 1)


        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Product image deleted successfully!`,
            timer: 2000,
            timerProgressBar: true,
        });


    } catch (error) {
        console.error("Error deleting image:", error);
    }
}

const deleteProduct = async (product: Product) => {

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
                await productStore.deleteProduct(product.id)
                Swal.fire({
                    toast: true,
                    icon: "success",
                    position: "top-end",
                    showConfirmButton: false,
                    title: `Product deleted successfully!`,
                    timer: 2000,
                    timerProgressBar: true,
                });
            } catch (error: any) {
                if (error !== 'cancel') {
                    Swal.fire({
                        toast: true,
                        icon: "error",
                        position: "top-end",
                        showConfirmButton: false,
                        title: `Delete failed`,
                        timer: 2000,
                        timerProgressBar: true,
                    });
                }
                console.error("Error deleting product:", error);
            }

        }
    });
}



const validateForm = (): boolean => {
    if (!currentProduct.value.title?.trim()) {
        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Product title is required`,
            timer: 1500,
            timerProgressBar: true,
        });
        return false
    }

    if (!currentProduct.value.categoryId) {
        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Please select a category`,
            timer: 1500,
            timerProgressBar: true,
        });
        return false
    }

    if (!currentProduct.value.brandId) {
        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Please select a brand`,
            timer: 1500,
            timerProgressBar: true,
        });
        return false
    }

    const price = Number(currentProduct.value.price)
    if (isNaN(price) || price <= 0) {
        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Please enter a valid price`,
            timer: 1500,
            timerProgressBar: true,
        });
        return false
    }

    const quantity = Number(currentProduct.value.quantity)
    if (isNaN(quantity) || quantity < 0) {
        Swal.fire({
            toast: true,
            icon: "success",
            position: "top-end",
            showConfirmButton: false,
            title: `Please enter a valid quantity`,
            timer: 1500,
            timerProgressBar: true,
        }); return false
    }

    return true
}

const generateSlug = (title: string): string => {
    return title
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/--+/g, '-')
        .trim()
}

const resetForm = () => {
    currentProduct.value = {}
    productImages.value = []
    existingImages.value = []
    isEditMode.value = false
}

const handleClose = (done: () => void) => {
    resetForm()
    done()
}

const closeDialog = () => {
    dialogVisible.value = false;
}

// Search with debounce
let debounceTimeout: number


const debouncedSearch = () => {
    clearTimeout(debounceTimeout)
    debounceTimeout = setTimeout(() => {
    }, 300)
}

watch(search, () => {
    debouncedSearch()
})

watch(selectedBrands, () => {
})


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
    background-color: #1f2937 ;
    color: #111827;
}



</style>

<template>
    <section class="bg-gray-50 dark:bg-gray-900 sm:p-5">
        <!-- Add Dailog -->


                  <CustomDialog
      v-model="dialogVisible"
      :title="isEditMode ? 'Edit Category' : 'Add Category'"
      :width="dialogWidth"
      :max-width="dialogWidth"
      :show-close="true"
      :close-on-click-outside="true"
      :close-on-escape="true"
      @close="resetForm"
    >
<form @submit.prevent="handleSubmit" class="max-w-4xl mx-auto">
    <!-- Form Header -->
    <div class="mb-8">
      <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
        {{ isEditMode ? 'Update product information' : 'Fill in the details to add a new product' }}
      </p>
    </div>

    <!-- Form Grid -->
    <div class="space-y-6">
      
      <!-- Basic Information Section -->
      <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Basic Information
        </h3>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Title -->
          <div class="md:col-span-2">
            <label for="title" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Product Title <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="currentProduct.title" 
              type="text" 
              id="title" 
              required
              placeholder="Enter product title"
              class="block w-full px-4 py-2.5 rounded-lg
                     bg-gray-50 dark:bg-gray-800
                     border border-gray-300 dark:border-gray-600
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     text-gray-900 dark:text-gray-100
                     placeholder-gray-400 dark:placeholder-gray-500
                     transition-colors duration-200" />
          </div>

          <!-- Price -->
          <div>
            <label for="price" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Price ($) <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="currentProduct.price" 
              type="number" 
              id="price" 
              required
              step="0.01"
              min="0"
              placeholder="0.00"
              class="block w-full px-4 py-2.5 rounded-lg
                     bg-gray-50 dark:bg-gray-800
                     border border-gray-300 dark:border-gray-600
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     text-gray-800 dark:text-gray-100
                     placeholder-gray-400 dark:placeholder-gray-500
                     transition-colors duration-200" />
          </div>

          <!-- Quantity -->
          <div>
            <label for="quantity" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Quantity <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="currentProduct.quantity" 
              type="number" 
              id="quantity" 
              required
              min="0"
              placeholder="0"
              class="block w-full px-4 py-2.5 rounded-lg
                     bg-gray-50 dark:bg-gray-800
                     border border-gray-300 dark:border-gray-600
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     text-gray-900 dark:text-gray-100
                     placeholder-gray-400 dark:placeholder-gray-500
                     transition-colors duration-200" />
          </div>

          <!-- Category -->
          <div>
            <label for="category" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Category <span class="text-red-500">*</span>
            </label>
            <select 
              v-model="currentProduct.categoryId" 
              id="category" 
              required
              class="block w-full px-4 py-2.5 rounded-lg
                     bg-gray-50 dark:bg-gray-800
                     border border-gray-300 dark:border-gray-600
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     text-gray-900 dark:text-gray-100
                     transition-colors duration-200">
              <option value="" disabled>Select a category</option>
              <option v-for="category in categoryStore.allCategories" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
          </div>

          <!-- Brand -->
          <div>
            <label for="brand" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Brand <span class="text-red-500">*</span>
            </label>
            <select 
              v-model="currentProduct.brandId" 
              id="brand" 
              required
              class="block w-full px-4 py-2.5 rounded-lg
                     bg-gray-50 dark:bg-gray-800
                     border border-gray-300 dark:border-gray-600
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     text-gray-900 dark:text-gray-100
                     transition-colors duration-200">
              <option value="" disabled>Select a brand</option>
              <option v-for="brand in brandStore.allBrands" :key="brand.id" :value="brand.id">
                {{ brand.name }}
              </option>
            </select>
          </div>

          <!-- Description -->
          <div class="md:col-span-2">
            <label for="description" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description
            </label>
            <textarea 
              v-model="currentProduct.description" 
              id="description" 
              rows="4"
              placeholder="Enter product description..."
              class="block w-full px-4 py-2.5 rounded-lg
                     bg-gray-50 dark:bg-gray-800
                     border border-gray-300 dark:border-gray-600
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     text-gray-900 dark:text-gray-100
                     placeholder-gray-400 dark:placeholder-gray-500
                     transition-colors duration-200
                     resize-none"></textarea>
          </div>
        </div>
      </div>

      <!-- Images Section -->
      <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Product Images
        </h3>

        <!-- Existing Images -->
        <div v-if="existingImages.length > 0" class="mb-6">
          <p class="text-sm text-gray-600 dark:text-gray-400 mb-3">Current Images</p>
          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <div v-for="(pimage, index) in existingImages" 
                 :key="pimage.id" 
                 class="relative group aspect-square rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-700">
              <img 
                :src="pimage.url" 
                :alt="`Product image ${index + 1}`"
                class="w-full h-full object-cover" />
              
              <!-- Delete Button -->
              <button
                type="button"
                @click="deleteImage(pimage.productId, pimage.id, index)"
                class="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full
                       opacity-0 group-hover:opacity-100 transition-opacity duration-200
                       focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- Upload New Images -->
        <div>
          <p class="text-sm text-gray-600 dark:text-gray-400 mb-3">Upload New Images</p>
          <el-upload 
            v-model:file-list="productImages" 
            list-type="picture-card" 
            multiple 
            :auto-upload="false"
            :on-preview="handlePictureCardPreview" 
            :on-remove="handleRemove" 
            :on-change="handleFileChange"
            class="product-image-upload">
            <el-icon class="text-gray-400">
              <Plus />
            </el-icon>
          </el-upload>
          <p class="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Recommended: Upload high-quality images (PNG, JPG). Max 2MB per image.
          </p>
        </div>
      </div>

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

       
        <!-- End Add Dailog -->




        <div class=" max-w-screen-xl px-2 lg:px-12">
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
                            Add product
                        </button>
                        <div class="flex items-center space-x-3 w-full md:w-auto">
                            <button id="actionsDropdownButton" data-dropdown-toggle="actionsDropdown"
                                class="w-full md:w-auto flex items-center justify-center py-2 px-4 text-sm font-medium text-gray-900 focus:outline-none bg-white rounded-lg border border-gray-200 hover:bg-gray-100 hover:text-primary-700 focus:z-10 focus:ring-4 focus:ring-gray-200 dark:focus:ring-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:text-white dark:hover:bg-gray-700"
                                type="button">
                                <svg class="-ml-1 mr-1.5 w-5 h-5" fill="currentColor" viewbox="0 0 20 20"
                                    xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path clip-rule="evenodd" fill-rule="evenodd"
                                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                                </svg>
                                Actions
                            </button>
                            <div id="actionsDropdown"
                                class="hidden z-10 w-44 bg-white rounded divide-y divide-gray-100 shadow dark:bg-gray-700 dark:divide-gray-600">
                                <ul class="py-1 text-sm text-gray-700 dark:text-gray-200"
                                    aria-labelledby="actionsDropdownButton">
                                    <li>
                                        <a href="#"
                                            class="block py-2 px-4 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white">Mass
                                            Edit</a>
                                    </li>
                                </ul>
                                <div class="py-1">
                                    <a href="#"
                                        class="block py-2 px-4 text-sm text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 dark:text-gray-200 dark:hover:text-white">Delete
                                        all</a>
                                </div>
                            </div>
                            <button id="filterDropdownButton" data-dropdown-toggle="filterDropdown"
                                class="w-full md:w-auto flex items-center justify-center py-2 px-4 text-sm font-medium text-gray-900 focus:outline-none bg-white rounded-lg border border-gray-200 hover:bg-gray-100 hover:text-primary-700 focus:z-10 focus:ring-4 focus:ring-gray-200 dark:focus:ring-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:text-white dark:hover:bg-gray-700"
                                type="button">
                                <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
                                    class="h-4 w-4 mr-2 text-gray-400" viewbox="0 0 20 20" fill="currentColor">
                                    <path fill-rule="evenodd"
                                        d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z"
                                        clip-rule="evenodd" />
                                </svg>
                                Filter
                                <svg class="-mr-1 ml-1.5 w-5 h-5" fill="currentColor" viewbox="0 0 20 20"
                                    xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path clip-rule="evenodd" fill-rule="evenodd"
                                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                                </svg>
                            </button>
                            <div id="filterDropdown"
                                class="z-10 hidden w-48 p-3 bg-white rounded-lg shadow dark:bg-gray-700">
                                <h6 class="mb-3 text-sm font-medium text-gray-900 dark:text-white">
                                    Choose brand
                                </h6>
                                <ul class="space-y-2 text-sm" aria-labelledby="filterDropdownButton">
                                    <div class=" space-y-4 px-1">
                                        <div v-for="brand in brandStore.allBrands" :key="brand.id"
                                            class="flex items-center gap-3">
                                            <input v-model="selectedBrands" :id="`brand-${brand.id}`" type="checkbox"
                                                :value="brand.id" class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-800 
               checked:bg-indigo-600 checked:border-indigo-600">
                                            <label :for="`brand-${brand.id}`"
                                                class="text-gray-700 dark:text-gray-300 text-sm">
                                                {{ brand.name }}
                                            </label>
                                        </div>
                                    </div>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
                <div v-if="loading && filteredProducts.length === 0" class="p-8 text-center">
                    <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <p class="mt-2 text-gray-600 dark:text-gray-400">Loading products...</p>
                </div>

                <!-- Error State -->
                <div v-else-if="productStore.error" class="p-4">
                    <div class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {{ productStore.error }}
                        <button @click="productStore.clearError()" class="float-right font-bold">&times;</button>
                    </div>
                </div>

                <!-- Products Table -->
                <div v-else class="overflow-x-auto">
                    <table class="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                        <thead class="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                            <tr>
                                <th scope="col" class="px-4 py-3">Product name</th>
                                <th scope="col" class="px-4 py-3">Category</th>
                                <th scope="col" class="px-4 py-3">Brand</th>
                                <th scope="col" class="px-4 py-3">Description</th>
                                <th scope="col" class="px-4 py-3">Price</th>
                                <th scope="col" class="px-4 py-3">Stock</th>
                                <th scope="col" class="px-4 py-3">Publish</th>
                                <th scope="col" class="px-4 py-3">
                                    <span class="sr-only">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="product in filteredProducts" :key="product.id"
                                class="border-b dark:border-gray-700">
                                <th scope="row"
                                    class="px-4 py-3 font-medium text-gray-900 whitespace-nowrap dark:text-white">
                                    {{ product.title }}
                                </th>
                                <td class="px-4 py-3">{{ product.category?.name }}</td>
                                <td class="px-4 py-3">{{ product.brand?.name }}</td>
                                <td class="px-4 py-3">{{ product.description }}</td>
                                <td class="px-4 py-3">${{ product.price }}</td>
                                <td class="px-4 py-3">
                                    <span :class="{
                                        'bg-green-100 text-green-800': product.inStock,
                                        'bg-red-100 text-red-800': !product.inStock
                                    }" class="text-xs font-medium px-2 py-1 rounded">
                                        {{ product.inStock ? 'In Stock' : 'Out of Stock' }}
                                    </span>

                                </td>
                                <td class="px-4 py-3">
                                    <button v-if="product.published == true" type="button"
                                        class="text-white bg-green-700 rounded-lg hover:bg-green-800-strong box-border border border-transparent focus:ring-4 focus:ring-green-300 shadow-xs font-medium leading-5 rounded-base text-xs px-3 py-1.5 focus:outline-none">Published</button>
                                    <button v-else type="button"
                                        class="text-white bg-red-700 hover:bg-red-800  rounded-lg box-border border border-transparent focus:ring-4 focus:ring-red-300 shadow-xs font-medium leading-5 rounded-base text-xs px-3 py-1.5 focus:outline-none">UnPublished</button>

                                </td>
                                <td class="px-4 py-3 flex items-center justify-end">
                                    <button :id="`dropdownButton-${product.id}`"
                                        :data-dropdown-toggle="`dropdown-${product.id}`"
                                        class="inline-flex items-center p-0.5 text-sm font-medium text-center text-gray-500 hover:text-gray-800 rounded-lg focus:outline-none dark:text-gray-400 dark:hover:text-gray-100"
                                        type="button">
                                        <svg class="w-5 h-5" fill="currentColor" aria-hidden="true" viewBox="0 0 20 20">
                                            <path
                                                d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM16 12a2 2 0 100-4 2 2 0 000 4z" />
                                        </svg>
                                    </button>

                                    <div :id="`dropdown-${product.id}`"
                                        class="hidden z-10 w-44 bg-white rounded divide-y divide-gray-100 shadow dark:bg-gray-700 dark:divide-gray-600">
                                        <ul class="py-1 text-sm text-gray-700 dark:text-gray-200">
                                            <li>
                                                <a href="#"
                                                    class="block py-2 px-4 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white">Show</a>
                                            </li>
                                            <li>
                                                <button @click="openEditModal(product)"
                                                    class="block w-full text-left py-2 px-4 hover:bg-gray-100 dark:hover:bg-gray-600 dark:hover:text-white">
                                                    Edit
                                                </button>
                                            </li>
                                        </ul>
                                        <div class="py-1">
                                            <a href="#" @click="deleteProduct(product)"
                                                class="block py-2 px-4 text-sm text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 dark:text-gray-200 dark:hover:text-white">Delete</a>
                                        </div>
                                    </div>
                                </td>

                            </tr>

                            <tr v-if="filteredProducts.length === 0">
                                <td colspan="8" class="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                                    No products found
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
