import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { CategoryService } from '@/services/categoryService'

import type { Category } from '@/types/models'
import { mapCategory } from '@/utils/mappers'

export const useCategoryStore = defineStore('category', () => {
    const categories = ref<Map<string, Category>>(new Map())
    const featuredCategories = ref<Category[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)

    const categoryService = new CategoryService()

    // Getters
    const allCategories = computed(() => Array.from(categories.value.values()))
    const categoryOptions = computed(() =>
        allCategories.value.map(category => ({
            label: category.name,
            value: category.id,
            slug: category.slug
        }))
    )
    const categoriesMap = computed(() => new Map(categories.value))
    const isLoading = computed(() => loading.value)
    const hasError = computed(() => error.value !== null)

    const getCategoryById = computed(() => (id: string) => categories.value.get(id))
    const getCategoryBySlug = computed(() => (slug: string) =>
        allCategories.value.find(category => category.slug === slug)
    )

    // Actions
    async function fetchAllCategories() {
        loading.value = true
        error.value = null
        try {
            const allCategories = await categoryService.getAll()
            const mappedCategories = allCategories.map(c => mapCategory(c))
            categories.value = new Map(mappedCategories.map(category => [category.id, category]))
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch categories'
            console.error('Error fetching categories:', err)
        } finally {
            loading.value = false
        }
    }

    async function fetchCategoryById(id: string) {
        loading.value = true
        error.value = null
        try {
            const category = await categoryService.getById(id)
            if (category) {
                const mappedCategory = mapCategory(category)
                categories.value.set(category.id, mappedCategory)
            }
            return category
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch category'
            console.error('Error fetching category:', err)
            return null
        } finally {
            loading.value = false
        }
    }

    async function fetchCategoryBySlug(slug: string) {
        loading.value = true
        error.value = null
        try {
            const category = await categoryService.getBySlug(slug)
            if (category) {
                categories.value.set(category.id, category)
            }
            return category
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch category by slug'
            console.error('Error fetching category by slug:', err)
            return null
        } finally {
            loading.value = false
        }
    }

    async function fetchHierarchicalCategories() {
        loading.value = true
        error.value = null
        try {
            const hierarchicalCategories = await categoryService.getHierarchicalCategories()
            // You might want to transform this into a tree structure
            return hierarchicalCategories
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch hierarchical categories'
            console.error('Error fetching hierarchical categories:', err)
            return []
        } finally {
            loading.value = false
        }
    }

    async function createCategory(categoryData: Pick<Category, 'name' | 'slug'>) {
        loading.value = true
        error.value = null
        try {

  
            const newCategoryRow = await categoryService.create(categoryData as any)

            const newCategory = mapCategory(newCategoryRow)
            categories.value.set(newCategory.id, newCategory)
            return newCategory
        } catch (err: any) {
            error.value = err.message || 'Failed to create category'
            console.error('Error creating category:', err)
            throw err
        } finally {
            loading.value = false
        }
    }

    async function updateCategory(id: string, categoryData: Partial<Category>) {
        loading.value = true
        error.value = null
        try {
            await categoryService.update(id, categoryData)
            const existingCategory = categories.value.get(id)
            if (existingCategory) {
                categories.value.set(id, {
                    ...existingCategory, ...categoryData, updatedAt:new Date()
                })
            }
        } catch (err: any) {
            error.value = err.message || 'Failed to update category'
            console.error('Error updating category:', err)
            throw err
        } finally {
            loading.value = false
        }
    }

    async function deleteCategory(id: string) {
        loading.value = true
        error.value = null
        try {
            await categoryService.delete(id)
            categories.value.delete(id)

            // Remove from featured categories if present
            featuredCategories.value = featuredCategories.value.filter(category => category.id !== id)
        } catch (err: any) {
            error.value = err.message || 'Failed to delete category'
            console.error('Error deleting category:', err)
            throw err
        } finally {
            loading.value = false
        }
    }

    function clearError() {
        error.value = null
    }

    return {
        // State
        categories,
        featuredCategories,
        loading,
        error,

        // Getters
        allCategories,
        categoryOptions,
        categoriesMap,
        isLoading,
        hasError,
        getCategoryById,
        getCategoryBySlug,

        // Actions
        fetchAllCategories,
        fetchCategoryById,
        fetchCategoryBySlug,
        fetchHierarchicalCategories,
        createCategory,
        updateCategory,
        deleteCategory,
        clearError
    }
})