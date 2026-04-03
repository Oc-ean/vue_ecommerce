import { SupabaseService } from './supabaseService'
import type { Product, ProductFilters, ProductWithRelations} from '@/types/models'
import type { Database } from '@/types/supabase.ts'
import { BrandService } from './brandService'
import { CategoryService } from './categoryService'
import { ProductImageService } from './productImageService'
import { supabase } from '@/config/supabase.ts'
import { 
  mapProduct, mapBrand, mapCategory, mapProductImage 
} from '@/utils/mappers';
import { prepareForSupabase } from '@/utils/supabaseHelpers.ts' // Assuming this helper exists

// Define types
type ProductRow = Database['public']['Tables']['products']['Row']
type ProductTableName = 'products'

// --- MAPPING HELPER ---
const mapProductRowToModel = (row: ProductRow): Product => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    price: row.price,
    quantity: row.quantity,
    
    // Mapping Snake_Case to CamelCase
    brandId: row.brand_id,
    categoryId: row.category_id,
    published: row.published,
    createdById: row.created_by_id ?? '' ,
    updatedById: row.updated_by_id ?? undefined,
    deletedById: row.deleted_by_id ?? undefined,

    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
});

export class ProductService extends SupabaseService<ProductRow, ProductTableName> {
    private brandService = new BrandService()
    private categoryService = new CategoryService()
    private productImageService = new ProductImageService()

    constructor() {
        super('products')
    }

    async getFilteredProducts(
        filters: ProductFilters,
        pageSize: number = 20,
        page: number = 1 // Use page number for offset-based pagination
    ): Promise<Product[]> {
let query = supabase.from('products').select('*')
        // Apply filters using Snake_Case DB columns
        if (filters.brands?.length) {
            query = query.in('brand_id', filters.brands)
        }
        if (filters.categories?.length) {
            query = query.in('category_id', filters.categories)
        }
        if (filters.prices) {
            const priceFrom = filters.prices.from ?? 0
            const priceTo = filters.prices.to ?? 100000
            query = query.gte('price', priceFrom)
            query = query.lte('price', priceTo)
        }

        // Only show published products
        query = query.eq('published', true)

        // Order by creation date
        query = query.order('created_at', { ascending: false })

        // Pagination (Offset-based)
        const start = (page - 1) * pageSize
        const end = start + pageSize - 1
        query = query.range(start, end)

        const { data, error } = await query
        if (error) throw error

        return (data as ProductRow[]).map(mapProductRowToModel)
    }

    async getBySlug(slug: string): Promise<ProductWithRelations  | null> {
        const result = await this.query({
            where: {
                slug: slug,
                published: true
            },
            limit: 1
        })
const productRow = result[0]
    if (!productRow) return null

  // 2. Reuse existing relation logic
  return await this.getWithRelations(productRow.id)
    }

 async getWithRelations(id: string): Promise<ProductWithRelations | null> {
  const row = await this.getById(id)
  if (!row) return null

  const product = mapProduct(row)

  const [brandRow, categoryRow, images] = await Promise.all([
    this.brandService.getById(product.brandId),
    this.categoryService.getById(product.categoryId),
    this.productImageService.getByProductId(product.id),
  ])

  return {
    ...product,
    brand: brandRow ? mapBrand(brandRow) : undefined,
    category: categoryRow ? mapCategory(categoryRow) : undefined,
    productImages: images.map(mapProductImage),
  }
}


    async getByBrand(brandId: string): Promise<Product[]> {
        const result = await this.query({
            where: { brandId: brandId, published: true }, 
            orderBy: { column: 'created_at', ascending: false }
        })
        return result.map(mapProductRowToModel)
    }

    async getByCategory(categoryId: string): Promise<Product[]> {
        const result = await this.query({
            where: { categoryId: categoryId, published: true }, // Mapped by query utility
            orderBy: { column: 'created_at', ascending: false }
        })
        return result.map(mapProductRowToModel)
    }

    

    async getFeaturedProducts(count: number = 8): Promise<Product[]> {
        const result = await this.query({
            where: { published: true, inStock: true }, 
            orderBy: { column: 'created_at', ascending: false },
            limit: count
        })
        return result.map(mapProductRowToModel)
    }

async searchProducts(
  searchTerm: string,
  limitResults: number = 20
): Promise<Product[]> {

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('published', true)
    .or(
      `title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
    )
    .limit(limitResults)

  if (error) throw error

  return data ? (data as ProductRow[]).map(mapProductRowToModel) : []
}


    async updateStock(productId: string, quantityChange: number): Promise<void> {
        const productRow = await this.getById(productId)
        if (!productRow) throw new Error('Product not found')
        
        const newQuantity = productRow.quantity + quantityChange
        const inStock = newQuantity > 0
        
        // Use Snake_Case for the update payload
        await this.update(productId, {
            quantity: newQuantity
        } as Partial<ProductRow>)
    }

    
}


// import { FirebaseService } from './firebaseService'
// import type { Product, ProductFilters, ProductImage, Brand, Category } from '@/types/models'
// import { query, where, orderBy, limit, startAfter, DocumentSnapshot } from 'firebase/firestore'
// import { BrandService } from './brandService'
// import { CategoryService } from './categoryService'
// import { ProductImageService } from './productImageService'

// export class ProductService extends FirebaseService<Product> {
//   private brandService = new BrandService()
//   private categoryService = new CategoryService()
//   private productImageService = new ProductImageService()

//   constructor() {
//     super('products')
//   }

//   async getFilteredProducts(
//     filters: ProductFilters, 
//     pageSize: number = 20, 
//     lastDoc?: DocumentSnapshot
//   ): Promise<Product[]> {
//     const constraints: any[] = []

//     // Apply brand filter
//     if (filters.brands?.length) {
//       constraints.push(where('brandId', 'in', filters.brands))
//     }

//     // Apply category filter
//     if (filters.categories?.length) {
//       constraints.push(where('categoryId', 'in', filters.categories))
//     }

//     // Apply price range filter
//     if (filters.prices) {
//       const priceFrom = filters.prices.from ?? 0
//       const priceTo = filters.prices.to ?? 100000
//       constraints.push(where('price', '>=', priceFrom))
//       constraints.push(where('price', '<=', priceTo))
//     }

//     // Only show published products
//     constraints.push(where('published', '==', true))
    
//     // Order by creation date
//     constraints.push(orderBy('createdAt', 'desc'))
    
//     // Pagination
//     constraints.push(limit(pageSize))
//     if (lastDoc) constraints.push(startAfter(lastDoc))

//     return this.query(constraints)
//   }

//   async getBySlug(slug: string): Promise<Product | null> {
//     const result = await this.query([
//       where('slug', '==', slug),
//       where('published', '==', true)
//     ])
//     return result[0] ?? null
//   }

//   async getWithRelations(id: string): Promise<
//     Product & {
//       brand?: Brand
//       category?: Category
//       productImages?: ProductImage[]
//     } | null
//   > {
//     const product = await this.getById(id)
//     if (!product) return null

//     const [brand, category, productImages] = await Promise.all([
//       product.brandId 
//         ? this.brandService.getById(product.brandId).then(b => b ?? undefined) 
//         : Promise.resolve(undefined),
//       product.categoryId 
//         ? this.categoryService.getById(product.categoryId).then(c => c ?? undefined) 
//         : Promise.resolve(undefined),
//       this.productImageService.getByProductId(id)
//     ])

//     return {
//       ...product,
//       brand,
//       category,
//       productImages
//     }
//   }

//   async getByBrand(brandId: string): Promise<Product[]> {
//     return this.query([
//       where('brandId', '==', brandId),
//       where('published', '==', true),
//       orderBy('createdAt', 'desc')
//     ])
//   }

//   async getByCategory(categoryId: string): Promise<Product[]> {
//     return this.query([
//       where('categoryId', '==', categoryId),
//       where('published', '==', true),
//       orderBy('createdAt', 'desc')
//     ])
//   }

//   async getFeaturedProducts(count: number = 8): Promise<Product[]> {
//     return this.query([
//       where('published', '==', true),
//       where('inStock', '==', true),
//       orderBy('createdAt', 'desc'),
//       limit(count)
//     ])
//   }

//   async searchProducts(searchTerm: string, limitResults: number = 20): Promise<Product[]> {
//     // Basic search (Firestore doesn’t support full-text)
//     const allProducts = await this.query([
//       where('published', '==', true),
//       limit(100)
//     ])

//     return allProducts
//       .filter(p => 
//         p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
//         p.description.toLowerCase().includes(searchTerm.toLowerCase())
//       )
//       .slice(0, limitResults)
//   }

//   async updateStock(productId: string, quantityChange: number): Promise<void> {
//     const product = await this.getById(productId)
//     if (!product) throw new Error('Product not found')
    
//     const newQuantity = product.quantity + quantityChange
//     const inStock = newQuantity > 0
    
//     await this.update(productId, {
//       quantity: newQuantity,
//       inStock
//     })
//   }
// }
