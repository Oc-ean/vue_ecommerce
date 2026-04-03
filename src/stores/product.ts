import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ProductService } from '@/services/productService'
import { ProductImageService } from '@/services/productImageService'
import { mapProduct, mapProductModelToRow } from '@/utils/mappers'

import type { Product, ProductFilters, ProductImage,Brand, Category } from '@/types/models'


export type ProductWithRelations = Product & {
  brand?: Brand
  category?: Category
  productImages?: ProductImage[]
}

export const useProductStore = defineStore('product', () => {
  const products = ref<Map<string, ProductWithRelations>>(new Map())
const searchedProducts = ref<ProductWithRelations[] | null>(null)
const allProducts = computed<ProductWithRelations[]>(() =>
  Array.from(products.value.values())
)

const visibleProducts = computed(() => {
return searchedProducts.value ?? allProducts.value
})

const featuredProducts = ref<ProductWithRelations[]>([])

  const productImages = ref<Map<string, ProductImage[]>>(new Map()) 
  const loading = ref(false)
  const error = ref<string | null>(null)
  const pagination = ref({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    hasNextPage: false,
    hasPrevPage: false
  })

  const productService = new ProductService()
  const productImageService = new ProductImageService()

  // Getters
  const isLoading = computed(() => loading.value)
  const hasError = computed(() => error.value !== null)

  const getProductById = computed(() => (id: string) => products.value.get(id))
  const getProductBySlug = computed(() => (slug: string) =>
    visibleProducts.value.find(product => product.slug === slug)
  )
  const getProductImages = computed(() => (productId: string) =>
    productImages.value.get(productId) || []
  )
  const getMainImage = computed(() => (productId: string) => {
    const images = productImages.value.get(productId)
    if (!images || images.length === 0) return null
    return images.sort((a, b) => a.order - b.order)[0]
  })

  // Filter products with brand and category names
  const productsWithDetails = computed(() =>
    allProducts.value.map(product => ({
      ...product,
      brandName: '', 
      categoryName: '' 
    }))
  )


  async function fetchAllProducts(): Promise<Product[]> {
  loading.value = true
  error.value = null
  try {
    const allProducts = await productService.getAll()
    const mappedProducts = allProducts.map(p => mapProduct(p))
    products.value = new Map(mappedProducts.map(product => [product.id, product]))
    return mappedProducts // <-- return array of products
  } catch (err: any) {
    error.value = err.message || 'Failed to fetch products'
    console.error('Error fetching products:', err)
    return []
  } finally {
    loading.value = false
  }
}

  async function fetchProductById(id: string) {
    loading.value = true
    error.value = null
    try {
      const product = await productService.getById(id)
      if (product) {
        const mappedProduct = mapProduct(product)
        products.value.set(product.id, mappedProduct)
      }
      return product
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch product'
      console.error('Error fetching product:', err)
      return null
    } finally {
      loading.value = false
    }
  }


  async function fetchProductBySlug(slug: string) {
    loading.value = true
    error.value = null
    try {
      const product = await productService.getBySlug(slug)
      if (product) {
        products.value.set(product.id, product)

        // Fetch images separately
        const images = await productImageService.getByProductId(product.id)
        productImages.value.set(product.id, images)
      }
      return product
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch product by slug'
      console.error('Error fetching product by slug:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchFilteredProducts(filters: ProductFilters, pageSize: number = 20) {
    loading.value = true
    error.value = null
    try {
      const filteredProducts = await productService.getFilteredProducts(filters, pageSize)

      // Update products map
      filteredProducts.forEach(product => {
        products.value.set(product.id, product)
      })

      // Update pagination info
      // Note: Firebase doesn't provide total count by default
      // You might need to implement a separate counter

      return filteredProducts
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch filtered products'
      console.error('Error fetching filtered products:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  

  async function fetchFeaturedProducts(count: number = 8) {
    loading.value = true
    error.value = null
    try {
   const products = await productService.getFeaturedProducts(count)

    const withRelations = await Promise.all(
      products.map(p => productService.getWithRelations(p.id))
    )


    featuredProducts.value = withRelations.filter(
      (p): p is ProductWithRelations => p !== null
    )      
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch featured products'
      console.error('Error fetching featured products:', err)
    } finally {
      loading.value = false
    }
  }

  async function fetchProductsWithRelations() {
    loading.value = true
    error.value = null
    try {
      const product = await productService.getAll()
const productsWithRelations = await Promise.all(product.map(p => productService.getWithRelations(p.id)))
  // 3️⃣ Normalize
      products.value.clear()

      productsWithRelations
        .filter((p): p is ProductWithRelations => p !== null)
        .forEach(product => {
          products.value.set(product.id, product)
        })

      return visibleProducts.value
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch product with relations'
      console.error('Error fetching product with relations:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchProductsByBrand(brandId: string) {
    loading.value = true
    error.value = null
    try {
      const productsByBrand = await productService.getByBrand(brandId)
      productsByBrand.forEach(product => {
        products.value.set(product.id, product)
      })
      return productsByBrand
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch products by brand'
      console.error('Error fetching products by brand:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  async function fetchProductsByCategory(categoryId: string) {
    loading.value = true
    error.value = null
    try {
      const productsByCategory = await productService.getByCategory(categoryId)
      productsByCategory.forEach(product => {
        products.value.set(product.id, product)
      })
      return productsByCategory
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch products by category'
      console.error('Error fetching products by category:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  async function fetchProductImages(productId: string) {
    loading.value = true
    error.value = null
    try {
      const images = await productImageService.getByProductId(productId)
      productImages.value.set(productId, images)
      return images
    } catch (err: any) {
      error.value = err.message || 'Failed to fetch product images'
      console.error('Error fetching product images:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  async function createProduct(productData: Omit<Product, 'id'>, images: File[] = []) {
    loading.value = true
    error.value = null
    try {
      // Create product
      const payload = mapProductModelToRow(productData)

      const createdRow = await productService.create(payload)

      // 🔁 Convert DB row → Product model
      const newProduct = mapProduct(createdRow)

      // ✅ Store normalized Product
      products.value.set(newProduct.id, newProduct)

      // Upload images if any
      if (images.length > 0) {
        const uploadPromises = images.map((file, index) =>
          productImageService.uploadImage(newProduct.id, file, index)
        )

        const uploadedImages = await Promise.all(uploadPromises)
        productImages.value.set(newProduct.id, uploadedImages)
      }

      return newProduct
    } catch (err: any) {
      error.value = err.message || 'Failed to create product'
      console.error('Error creating product:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateProduct(id: string, productData: Partial<Product>, images: File[] = []) {
    loading.value = true
    error.value = null
    try {
      await productService.update(id, productData)
      const existingProduct = products.value.get(id)
      if (existingProduct) {
        products.value.set(id, {
          ...existingProduct, ...productData, updatedAt: new Date()
        })
      }
      if (images.length > 0) {
        const uploadPromises = images.map((file, index) =>
          productImageService.uploadImage(id, file, index)
        )

        const uploadedImages = await Promise.all(uploadPromises)

        // Merge with existing images
        const currentImages = productImages.value.get(id) || []
        productImages.value.set(id, [...currentImages, ...uploadedImages])
      }
      return products.value.get(id)

    } catch (err: any) {
      error.value = err.message || 'Failed to update product'
      console.error('Error updating product:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteProduct(id: string) {
    loading.value = true
    error.value = null
    try {
      // Delete product images first
      await productImageService.deleteProductImages(id)

      // Delete product
      await productService.delete(id)

      // Remove from local state
      products.value.delete(id)
      productImages.value.delete(id)

      // Remove from featured products if present
      featuredProducts.value = featuredProducts.value.filter(product => product.id !== id)
    } catch (err: any) {
      error.value = err.message || 'Failed to delete product'
      console.error('Error deleting product:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateStock(productId: string, quantityChange: number) {
    loading.value = true
    error.value = null
    try {
      await productService.updateStock(productId, quantityChange)

      // Update local state
      const existingProduct = products.value.get(productId)
      if (existingProduct) {
        const newQuantity = existingProduct.quantity + quantityChange
        products.value.set(productId, {
          ...existingProduct,
          quantity: newQuantity,
          inStock: newQuantity > 0,
          updatedAt: new Date()

        })
      }
    } catch (err: any) {
      error.value = err.message || 'Failed to update stock'
      console.error('Error updating stock:', err)
      throw err
    } finally {
      loading.value = false
    }
  }
async function searchProducts(
  searchTerm: string,
  limit: number = 20
) {
  loading.value = true
  error.value = null

  try {

     const trimmedTerm = searchTerm.trim()
    
    if (!trimmedTerm) {
      searchedProducts.value = null
      return
    }
    const results = await productService.searchProducts(searchTerm, limit)

    if (results.length === 0) {
searchedProducts.value = []
return
}

    // 2️⃣ Fetch relations in parallel
    const withRelations = await Promise.all(
      results.map(p => productService.getWithRelations(p.id))
    )

    searchedProducts.value = withRelations.filter(
(p): p is ProductWithRelations => p !== null
)


  } catch (err: any) {
    error.value = err.message || 'Failed to search products'
    console.error('Error searching products:', err)
    searchedProducts.value = []
    return []
  } finally {
    loading.value = false
  }

}


  function clearError() {
    error.value = null
  }
  function clearSearch() {
searchedProducts.value = null
}


  async function deleteProductImage(
  productId: string,
  imageId: string
) {
  loading.value = true
  error.value = null

  try {
    // 1️⃣ Delete from backend (DB + Storage)
    await productImageService.deleteImage(imageId)

    // 2️⃣ Update local images map
    const images = productImages.value.get(productId) || []

    const updatedImages = images
      .filter(img => img.id !== imageId)
      .map((img, index) => ({
        ...img,
        order: index 
      }))

    productImages.value.set(productId, updatedImages)

    // 3️⃣ Sync product relation cache (if loaded with relations)
    const product = products.value.get(productId)
    if (product?.productImages) {
      product.productImages = updatedImages
      products.value.set(productId, product)
    }

  } catch (err: any) {
    error.value = err.message || 'Failed to delete product image'
    console.error('Error deleting product image:', err)
    throw err
  } finally {
    loading.value = false
  }
}

  return {
    // State
    products,
    featuredProducts,
    productImages,
    loading,
    error,
    pagination,

    // Getters
    allProducts,
    visibleProducts,
    searchedProducts,
    productsWithDetails,
    isLoading,
    hasError,
    getProductById,
    getProductBySlug,
    getProductImages,
    getMainImage,

    // Actions
    fetchAllProducts,
    fetchProductById,
    fetchProductsWithRelations,
    fetchProductBySlug,
    fetchFilteredProducts,
    fetchFeaturedProducts,
    fetchProductsByBrand,
    fetchProductsByCategory,
    fetchProductImages,
    createProduct,
    updateProduct,
    deleteProduct,
    updateStock,
    searchProducts,
    clearError,
    deleteProductImage,
    clearSearch
  }
})