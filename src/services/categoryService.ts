import { SupabaseService } from './supabaseService'
import type { Category } from '@/types/models'
import type { Database } from '@/types/supabase.ts'

// Define types
type CategoryRow = Database['public']['Tables']['categories']['Row']
type CategoryTableName = 'categories'

// --- MAPPING HELPER ---
const mapCategoryRowToModel = (row: CategoryRow): Category => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
});

export class CategoryService extends SupabaseService<CategoryRow, CategoryTableName> {
    constructor() {
        super('categories')
    }

    async getBySlug(slug: string): Promise<Category | null> {
        const categories = await this.query({
            where: { slug: slug },
            limit: 1
        })
   const caegoryRow = categories[0]
        return caegoryRow ? mapCategoryRowToModel(caegoryRow) : null
    }

    async getHierarchicalCategories(): Promise<Category[]> {
        const categories = await this.getAll()
        const categoryModels = categories.map(mapCategoryRowToModel)
        
        // Sort alphabetically
        return categoryModels.sort((a, b) => a.name.localeCompare(b.name))
    }

    async getCategoriesWithProductCount(): Promise<(Category & { productCount: number })[]> {
        const categories = await this.getAll()
        const categoryModels = categories.map(mapCategoryRowToModel)

        // Supabase requires a separate RPC or COUNT query for this aggregation
        return categoryModels.map(category => ({
            ...category,
            productCount: 0 // Placeholder
        }))
    }
}

// import { FirebaseService } from './firebaseService'
// import type { Category } from '@/types/models'
// import { query, where, orderBy } from 'firebase/firestore'

// export class CategoryService extends FirebaseService<Category> {
//   constructor() {
//     super('categories')
//   }

//   async getBySlug(slug: string): Promise<Category | null> {
//     const categories = await this.query([
//       where('slug', '==', slug)
//     ])
//     return categories[0] || null
//   }

//   async getHierarchicalCategories(): Promise<Category[]> {
//     // For flat category structure (no parent/child)
//     const categories = await this.getAll()
    
//     // Sort alphabetically
//     return categories.sort((a, b) => a.name.localeCompare(b.name))
    
//     // If you have hierarchical categories, you'll need:
//     // 1. Add parentId field to Category interface
//     // 2. Implement recursive function to build tree
//   }

//   async getCategoriesWithProductCount(): Promise<(Category & { productCount: number })[]> {
//     const categories = await this.getAll()
    
//     // Note: Same as brands - in production, use aggregation or store counts
//     return categories.map(category => ({
//       ...category,
//       productCount: 0 // Calculate separately
//     }))
//   }
// }