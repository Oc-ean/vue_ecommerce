import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { BrandService } from '@/services/brandService'
import type { Brand } from '@/types/models'
import { mapBrand } from '@/utils/mappers'
import type { Database } from '@/types/supabase.ts'



export const useBrandStore = defineStore('brand', () => {
  const brands = ref<Map<string, Brand>>(new Map())
  const featuredBrands = ref<Brand[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const brandService = new BrandService()

  // Getters
  const allBrands = computed(() => Array.from(brands.value.values()))
  const brandOptions = computed(() =>
    allBrands.value.map(brand => ({
      label: brand.name,
      value: brand.id,
      slug: brand.slug
    }))
  )
  const brandsMap = computed(() => new Map(brands.value))
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => error.value !== null)

  const getBrandById = computed(() => (id: string) => brands.value.get(id))
  const getBrandBySlug = computed(() => (slug: string) =>
    allBrands.value.find(brand => brand.slug === slug)
  )

  // Actions
  async function fetchAllBrands() {
    loading.value = true
    error.value = null
    try {
      const allBrands = await brandService.getAll()
      const mappedBrand = allBrands.map(b => mapBrand(b))
      brands.value = new Map(mappedBrand.map(brand => [brand.id, brand]))
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch brands'
      console.error('Error fetching brands:', err)
    } finally {
      loading.value = false
    }
  }

  async function fetchBrandById(id: string) {
    loading.value = true
    error.value = null
    try {
      const brand = await brandService.getById(id)
      if (brand) {
        const mapped = mapBrand(brand)
        brands.value.set(brand.id, mapped)
      }
      return brand
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch brand'
      console.error('Error fetching brand:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchBrandBySlug(slug: string) {
    loading.value = true
    error.value = null
    try {
      const brand = await brandService.getBySlug(slug)
      if (brand) {
        brands.value.set(brand.id, brand)
      }
      return brand
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch brand by slug'
      console.error('Error fetching brand by slug:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchFeaturedBrands(limit: number = 6) {
    loading.value = true
    error.value = null
    try {
      featuredBrands.value = await brandService.getPopularBrands(limit)
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch featured brands'
      console.error('Error fetching featured brands:', err)
    } finally {
      loading.value = false
    }
  }

  async function createBrand(  brandData: Pick<Brand, 'name' | 'slug'>
) {
    loading.value = true
    error.value = null
    try {

   
      const newBrandRow = await brandService.create(brandData as any)

      // Map the returned row to your Brand model
      const newBrand = mapBrand(newBrandRow)

      // Update store
      brands.value.set(newBrand.id, newBrand)
      return newBrand
    } catch (err: any) {
      error.value = err.message || 'Failed to create brand'
      console.error('Error creating brand:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateBrand(id: string, brandData: Partial<Brand>) {
    loading.value = true
    error.value = null
    try {
      await brandService.update(id, brandData)
      const existingBrand = brands.value.get(id)
      if (existingBrand) {
        brands.value.set(id, {
          ...existingBrand, ...brandData, updatedAt: new Date()
        })
      }
    } catch (err: any) {
      error.value = err.message || 'Failed to update brand'
      console.error('Error updating brand:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteBrand(id: string) {
    loading.value = true
    error.value = null
    try {
      await brandService.delete(id)
      brands.value.delete(id)

      // Remove from featured brands if present
      featuredBrands.value = featuredBrands.value.filter(brand => brand.id !== id)
    } catch (err: any) {
      error.value = err.message || 'Failed to delete brand'
      console.error('Error deleting brand:', err)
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
    brands,
    featuredBrands,
    loading,
    error,

    // Getters
    allBrands,
    brandOptions,
    brandsMap,
    isLoading,
    hasError,
    getBrandById,
    getBrandBySlug,

    // Actions
    fetchAllBrands,
    fetchBrandById,
    fetchBrandBySlug,
    fetchFeaturedBrands,
    createBrand,
    updateBrand,
    deleteBrand,
    clearError
  }
})