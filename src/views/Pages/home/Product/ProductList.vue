<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import UserLayouts from '../Layouts/UserLayouts.vue';
import ProductListTile from '@/components/ProductListTile.vue';
import SecondaryButton from '@/components/SecondaryButton.vue';
import {
    Dialog,
    DialogPanel,
    Menu,
    MenuButton,
    MenuItem,
    MenuItems,
    TransitionChild,
    TransitionRoot
} from '@headlessui/vue';
import {
    XMarkIcon,
    ChevronDownIcon,
    FunnelIcon
} from '@heroicons/vue/24/outline';

// Pinia stores
import { useProductStore } from '@/stores/product';
import { useBrandStore } from '@/stores/brand';
import { useCategoryStore } from '@/stores/category';
import type { Product, Brand, Category } from '@/types/models';

const productStore = useProductStore();
const brandStore = useBrandStore();
const categoryStore = useCategoryStore();

// State
const search = ref<string>('');
const mobileFiltersOpen = ref<boolean>(false);
const selectedBrands = ref<string[]>([]);
const selectedCategories = ref<string[]>([]);
const priceRange = ref<[number, number]>([0, 100000]);
const sortOption = ref<string>('newest');

// Sort options
const sortOptions = [
    { name: 'Price: Low to High', value: 'price-asc' },
    { name: 'Price: High to Low', value: 'price-desc' },
    { name: 'Newest First', value: 'newest' },
    { name: 'Name: A to Z', value: 'name-asc' },
    { name: 'Name: Z to A', value: 'name-desc' },
];

// Computed properties
const loading = computed(() => brandStore.loading || categoryStore.loading);

const productLoading  = computed(() => productStore.loading);

const brands = computed(() => brandStore.allBrands);
const categories = computed(() => categoryStore.allCategories);
const products = computed(() => productStore.visibleProducts)
const filteredProducts = computed(() => {

    const baseProducts = products.value

    if (baseProducts.length === 0) {
        return []
    }

    let filtered = [...baseProducts]

    const isSearchActive = productStore.searchedProducts !== null

    if (!isSearchActive) {
        // Filter by selected brands
        if (selectedBrands.value.length > 0) {
            filtered = filtered.filter(product =>
                selectedBrands.value.includes(product.brandId)
            )
        }

        if (selectedCategories.value.length > 0) {
            filtered = filtered.filter(product =>
                selectedCategories.value.includes(product.categoryId)
            )
        }

        filtered = filtered.filter(product =>
            product.price >= priceRange.value[0] && product.price <= priceRange.value[1]
        )
    }

    switch (sortOption.value) {
        case 'price-asc':
            filtered.sort((a, b) => a.price - b.price)
            break
        case 'price-desc':
            filtered.sort((a, b) => b.price - a.price)
            break
        case 'name-asc':
            filtered.sort((a, b) => a.title.localeCompare(b.title))
            break
        case 'name-desc':
            filtered.sort((a, b) => b.title.localeCompare(a.title))
            break
        case 'newest':
        default:
            filtered.sort((a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            )
            break
    }

    return filtered
})

// Initialize data
onMounted(async () => {
    try {
        await Promise.all([
            productStore.fetchProductsWithRelations(),
            brandStore.fetchAllBrands(),
            categoryStore.fetchAllCategories()
        ]);
    } catch (error) {
        console.error('Failed to load initial data:', error);
    }
});

// Filter handlers
const applyPriceFilter = () => {
    if (mobileFiltersOpen.value) {
        mobileFiltersOpen.value = false;
    }
};

const clearFilters = () => {
    selectedBrands.value = []
    selectedCategories.value = []
    priceRange.value = [0, 100000]
    sortOption.value = 'newest'
    search.value = ''
    productStore.clearSearch()
};

watch(search, () => {
    clearTimeout((window as any)._searchTimeout)

        ; (window as any)._searchTimeout = setTimeout(async () => {
            const trimmedSearch = search.value.trim()

            if (trimmedSearch) {
                await productStore.searchProducts(trimmedSearch)
            } else {
                productStore.clearSearch()
            }
        }, 500)
})



</script>

<template>
    <UserLayouts>
        <div class="">
            <div>
                <!-- MOBILE FILTER DIALOG -->
                <TransitionRoot as="template" :show="mobileFiltersOpen">
                    <Dialog class="relative z-40 lg:hidden" @close="mobileFiltersOpen = false">
                        <TransitionChild as="template" enter="transition-opacity ease-linear duration-300"
                            enter-from="opacity-0" leave="transition-opacity ease-linear duration-300"
                            leave-to="opacity-0">
                            <div class="fixed inset-0 bg-black/25"></div>
                        </TransitionChild>
                        <div class="fixed inset-0 z-40 flex">
                            <TransitionChild as="template" enter="transition ease-in-out duration-300 transform"
                                enter-from="translate-x-full" leave="transition ease-in-out duration-300 transform"
                                leave-to="translate-x-full">
                                <DialogPanel
                                    class="relative ml-auto flex size-full max-w-xs flex-col overflow-y-auto bg-white dark:bg-gray-900 pt-4 pb-6 shadow-xl">
                                    <div class="flex items-center justify-between px-4">
                                        <h2 class="text-lg font-medium text-gray-900 dark:text-white">Filters</h2>
                                        <button type="button"
                                            class="relative -mr-2 flex size-10 items-center justify-center rounded-md bg-white dark:bg-gray-900 p-2 text-gray-400 hover:bg-gray-50"
                                            @click="mobileFiltersOpen = false">
                                            <XMarkIcon class="size-6" aria-hidden="true" />
                                        </button>
                                    </div>

                                    <!-- MOBILE FILTER LISTS -->
                                    <form class="mt-4 border-t border-gray-200 dark:border-gray-600">
                                        <!-- Mobile Price filter -->
                                        <h3 class="text-sm font-medium text-gray-900 dark:text-white mb-4 px-4 mt-4">
                                            Prices</h3>
                                        <div class="space-y-4 px-4">
                                            <div class="flex space-x-3">
                                                <div class="basis-1/2">
                                                    <label
                                                        class="mb-2 block text-sm font-medium text-gray-900 dark:text-white">
                                                        From </label>
                                                    <input v-model.number="priceRange[0]" type="number"
                                                        placeholder="Min price"
                                                        class="block w-full rounded-lg border-gray-300 bg-gray-50 dark:bg-gray-800 p-2.5 text-sm text-gray-900 dark:text-white">
                                                </div>
                                                <div class="basis-1/2">
                                                    <label
                                                        class="mb-2 block text-sm font-medium text-gray-900 dark:text-white">
                                                        To </label>
                                                    <input v-model.number="priceRange[1]" type="number"
                                                        placeholder="Max price"
                                                        class="block w-full rounded-lg border-gray-300 bg-gray-50 dark:bg-gray-800 p-2.5 text-sm text-gray-900 dark:text-white">
                                                </div>
                                            </div>
                                            <!-- <SecondaryButton @click="applyPriceFilter()" class="sm:w-auto w-auto px-6">
                                                Apply </SecondaryButton> -->
                                        </div>
                                        <!-- end --->

                                        <!-- FILTER GROUPS (Always open) -->
                                        <div class="border-b border-gray-200 dark:border-gray-700 py-6">
                                            <h3 class="text-sm font-medium text-gray-900 dark:text-white px-4"> Brands
                                            </h3>
                                            <div v-if="loading" class="mt-4 space-y-4 px-4">
                                                <div class="flex items-center gap-3">
                                                    <div
                                                        class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-gray-200 dark:bg-gray-700 animate-pulse">
                                                    </div>
                                                    <div
                                                        class="h-4 w-32 bg-gray-200 dark:bg-gray-700 animate-pulse rounded">
                                                    </div>
                                                </div>
                                            </div>
                                            <div v-else class="mt-4 space-y-4 px-4">
                                                <div v-for="brand in brands" :key="brand.id"
                                                    class="flex items-center gap-3">
                                                    <input v-model="selectedBrands" :id="`mobile-brand-${brand.id}`"
                                                        type="checkbox" :value="brand.id"
                                                        class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-800 checked:bg-indigo-600 checked:border-indigo-600">
                                                    <label :for="`mobile-brand-${brand.id}`"
                                                        class="text-gray-700 dark:text-gray-300 text-sm"> {{ brand.name
                                                        }} </label>
                                                </div>
                                                <div v-if="brands.length === 0"
                                                    class="text-gray-500 dark:text-gray-400 text-sm">
                                                    No brands available
                                                </div>
                                            </div>
                                        </div>

                                        <div class="border-b border-gray-200 dark:border-gray-700 py-6">
                                            <h3 class="text-sm font-medium text-gray-900 dark:text-white px-4">
                                                Categories </h3>
                                            <div v-if="loading" class="mt-4 space-y-4 px-4">
                                                <div class="flex items-center gap-3">
                                                    <div
                                                        class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-gray-200 dark:bg-gray-700 animate-pulse">
                                                    </div>
                                                    <div
                                                        class="h-4 w-32 bg-gray-200 dark:bg-gray-700 animate-pulse rounded">
                                                    </div>
                                                </div>
                                            </div>
                                            <div v-else class="mt-4 space-y-4 px-4">
                                                <div v-for="category in categories" :key="category.id"
                                                    class="flex items-center gap-3">
                                                    <input v-model="selectedCategories"
                                                        :id="`mobile-category-${category.id}`" type="checkbox"
                                                        :value="category.id"
                                                        class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-800 checked:bg-indigo-600 checked:border-indigo-600">
                                                    <label :for="`mobile-category-${category.id}`"
                                                        class="text-gray-700 dark:text-gray-300 text-sm"> {{
                                                        category.name }} </label>
                                                </div>
                                                <div v-if="categories.length === 0"
                                                    class="text-gray-500 dark:text-gray-400 text-sm">
                                                    No categories available
                                                </div>
                                            </div>
                                        </div>
                                    </form>
                                </DialogPanel>
                            </TransitionChild>
                        </div>
                    </Dialog>
                </TransitionRoot>

                <!-- MAIN CONTENT -->
                <main class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <!-- HEADER -->
                    <div
                        class="flex items-baseline justify-between border-b border-gray-200 dark:border-gray-700 pt-24 pb-6">
                        <div>
                            <h1
                                class="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
                                New Arrivals </h1>
                            <div class="mt-3">
                                <input v-model="search" type="text" placeholder="Search products..."
                                    class="w-full md:w-64 rounded-lg border-gray-300 bg-gray-50 dark:bg-gray-800 p-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                            </div>
                        </div>
                        <div class="flex items-center">
                            <!-- SORT DROPDOWN -->
                            <Menu as="div" class="relative inline-block text-left">
                                <MenuButton
                                    class="group inline-flex justify-center text-sm font-medium text-gray-900 dark:text-white">
                                    Sort
                                    <ChevronDownIcon
                                        class="-mr-1 ml-1 size-5 shrink-0 text-gray-400 group-hover:text-gray-500"
                                        aria-hidden="true" />
                                </MenuButton>
                                <transition enter-active-class="transition ease-out duration-100"
                                    enter-from-class="transform opacity-0 scale-95"
                                    enter-to-class="transform opacity-100 scale-100"
                                    leave-active-class="transition ease-in duration-75"
                                    leave-from-class="transform opacity-100 scale-100"
                                    leave-to-class="transform opacity-0 scale-95">
                                    <MenuItems
                                        class="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white dark:bg-gray-900 shadow-2xl ring-1 ring-black/5">
                                        <div class="py-1">
                                            <MenuItem v-for="option in sortOptions" :key="option.value"
                                                v-slot="{ active }">
                                            <button @click="sortOption = option.value" :class="[
                                                sortOption === option.value ? 'font-medium text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300',
                                                active ? 'bg-gray-100 dark:bg-gray-800' : '',
                                                'block w-full text-left px-4 py-2 text-sm'
                                            ]">
                                                {{ option.name }}
                                            </button>
                                            </MenuItem>
                                        </div>
                                    </MenuItems>
                                </transition>
                            </Menu>

                            <!-- RESET BUTTON -->
                            <button type="button" @click="clearFilters"
                                class="ml-4 p-2 text-gray-400 dark:text-gray-300 hover:text-gray-500 hover:dark:text-gray-200">
                                Reset
                            </button>

                            <!-- FILTER ICON MOBILE -->
                            <button type="button" class="-m-2 ml-4 p-2 text-gray-400 hover:text-gray-500 lg:hidden"
                                @click="mobileFiltersOpen = true">
                                <FunnelIcon class="size-5" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <section aria-labelledby="products-heading" class="pt-6 pb-24">
                        <div class="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-4">
                            <!-- DESKTOP FILTERS -->
                            <form class="hidden lg:block">
                                <!-- Price filter -->
                                <h3 class="text-sm font-medium text-gray-900 dark:text-white mb-4">Prices</h3>
                                <div class="space-y-4">
                                    <div class="flex space-x-3">
                                        <div class="basis-1/2">
                                            <label class="mb-2 block text-sm font-medium text-gray-900 dark:text-white">
                                                From </label>
                                            <input v-model.number="priceRange[0]" type="number" placeholder="Min price"
                                                class="block w-full rounded-lg border-gray-300 bg-gray-50 dark:bg-gray-800 p-2.5 text-sm text-gray-900 dark:text-white">
                                        </div>
                                        <div class="basis-1/2">
                                            <label class="mb-2 block text-sm font-medium text-gray-900 dark:text-white">
                                                To </label>
                                            <input v-model.number="priceRange[1]" type="number" placeholder="Max price"
                                                class="block w-full rounded-lg border-gray-300 bg-gray-50 dark:bg-gray-800 p-2.5 text-sm text-gray-900 dark:text-white">
                                        </div>
                                    </div>
                                    <!-- <SecondaryButton @click="applyPriceFilter()" class="w-full sm:w-auto"> Apply
                                    </SecondaryButton> -->
                                </div>
                                <!-- end --->

                                <!-- FILTER SECTIONS ALWAYS EXPANDED -->
                                <div class="border-b border-gray-200 dark:border-gray-700 py-6">
                                    <h3 class="text-sm font-medium text-gray-900 dark:text-white"> Brands </h3>
                                    <div v-if="loading" class="mt-4 space-y-4">
                                        <div class="flex items-center gap-3">
                                            <div
                                                class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-gray-200 dark:bg-gray-700 animate-pulse">
                                            </div>
                                            <div class="h-4 w-32 bg-gray-200 dark:bg-gray-700 animate-pulse rounded">
                                            </div>
                                        </div>
                                    </div>
                                    <div v-else class="mt-4 space-y-4">
                                        <div v-for="brand in brands" :key="brand.id" class="flex items-center gap-3">
                                            <input v-model="selectedBrands" :id="`desktop-brand-${brand.id}`"
                                                type="checkbox" :value="brand.id"
                                                class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-800 checked:bg-indigo-600 checked:border-indigo-600">
                                            <label :for="`desktop-brand-${brand.id}`"
                                                class="text-gray-700 dark:text-gray-300 text-sm"> {{ brand.name }}
                                            </label>
                                        </div>
                                        <div v-if="brands.length === 0"
                                            class="text-gray-500 dark:text-gray-400 text-sm">
                                            No brands available
                                        </div>
                                    </div>
                                </div>

                                <div class="border-b border-gray-200 dark:border-gray-700 py-6">
                                    <h3 class="text-sm font-medium text-gray-900 dark:text-white"> Categories </h3>
                                    <div v-if="loading" class="mt-4 space-y-4">
                                        <div class="flex items-center gap-3">
                                            <div
                                                class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-gray-200 dark:bg-gray-700 animate-pulse">
                                            </div>
                                            <div class="h-4 w-32 bg-gray-200 dark:bg-gray-700 animate-pulse rounded">
                                            </div>
                                        </div>
                                    </div>
                                    <div v-else class="mt-4 space-y-4">
                                        <div v-for="category in categories" :key="category.id"
                                            class="flex items-center gap-3">
                                            <input v-model="selectedCategories" :id="`desktop-category-${category.id}`"
                                                type="checkbox" :value="category.id"
                                                class="h-4 w-4 rounded border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-800 checked:bg-indigo-600 checked:border-indigo-600">
                                            <label :for="`desktop-category-${category.id}`"
                                                class="text-gray-700 dark:text-gray-300 text-sm"> {{ category.name }}
                                            </label>
                                        </div>
                                        <div v-if="categories.length === 0"
                                            class="text-gray-500 dark:text-gray-400 text-sm">
                                            No categories available
                                        </div>
                                    </div>
                                </div>

                                <!-- Active Filters Summary -->
                                <div v-if="selectedBrands.length > 0 || selectedCategories.length > 0 || priceRange[0] > 0 || priceRange[1] < 100000"
                                    class="mt-6">
                                    <h3 class="text-sm font-medium text-gray-900 dark:text-white mb-2">Active Filters
                                    </h3>
                                    <div class="space-y-1">
                                        <div v-if="selectedBrands.length > 0"
                                            class="text-sm text-gray-600 dark:text-gray-400">
                                            Brands: {{ selectedBrands.length }} selected
                                        </div>
                                        <div v-if="selectedCategories.length > 0"
                                            class="text-sm text-gray-600 dark:text-gray-400">
                                            Categories: {{ selectedCategories.length }} selected
                                        </div>
                                        <div v-if="priceRange[0] > 0 || priceRange[1] < 100000"
                                            class="text-sm text-gray-600 dark:text-gray-400">
                                            Price: ${{ priceRange[0] }} - ${{ priceRange[1] }}
                                        </div>
                                    </div>
                                </div>
                            </form>

                            <!-- PRODUCTS -->
                            <div class="lg:col-span-3">
                                <!-- Loading State -->
                                <div v-if="productLoading" class="flex justify-center items-center h-64">
                                    <div class="text-center">
                                        <div
                                            class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600">
                                        </div>
                                        <p class="mt-2 text-gray-600 dark:text-gray-400">Loading products...</p>
                                    </div>
                                </div>

                                <!-- Error State -->
                                <div v-else-if="productStore.error"
                                    class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                                    {{ productStore.error }}
                                    <button @click="productStore.clearError()"
                                        class="float-right font-bold">&times;</button>
                                </div>

                                <!-- Products Grid -->
                                <div v-else>
                                    <!-- Results Summary -->
                                    <div class="mb-6 text-gray-600 dark:text-gray-400">
                                        <p v-if="filteredProducts.length === 0">
                                            No products found
                                        </p>
                                        <p v-else>
                                            Showing {{ filteredProducts.length }} product{{ filteredProducts.length !==
                                            1 ? 's' : '' }}
                                        </p>
                                    </div>

                                    <!-- Products -->
                                    <ProductListTile :products="filteredProducts"></ProductListTile>

                                    <!-- No Results -->
                                    <div v-if="filteredProducts.length === 0 && !loading" class="text-center py-12">
                                        <div class="text-gray-400 dark:text-gray-500 mb-4">
                                            <svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor"
                                                viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                        <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">No products
                                            match your filters</h3>
                                        <p class="text-gray-600 dark:text-gray-400">Try adjusting your filters or search
                                            term</p>
                                        <button @click="clearFilters"
                                            class="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                                            Clear All Filters
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>
            </div>
        </div>
    </UserLayouts>
</template>
