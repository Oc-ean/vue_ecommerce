import { SupabaseService } from './supabaseService'
import type { Brand } from '@/types/models'
import type { Database } from '@/types/supabase.ts'

// Define types
type BrandRow = Database['public']['Tables']['brands']['Row']
type BrandTableName = 'brands'

// --- MAPPING HELPER ---
const mapBrandRowToModel = (row: BrandRow): Brand => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
});

export class BrandService extends SupabaseService<BrandRow, BrandTableName> {
    constructor() {
        super('brands')
    }


    async getBySlug(slug: string): Promise<Brand | null> {
        const brands = await this.query({
            where: { slug: slug },
            limit: 1
        })
 const brandRow = brands[0]
        return brandRow ? mapBrandRowToModel(brandRow) : null
    }

    async getBrandsWithProductCount(): Promise<(Brand & { productCount: number })[]> {
        const brands = await this.getAll()
        const brandModels = brands.map(mapBrandRowToModel)

        // Supabase requires a separate RPC or COUNT query for this aggregation
        return brandModels.map(brand => ({
            ...brand,
            productCount: 0 // Placeholder
        }))
    }

    async getPopularBrands(limit: number = 10): Promise<Brand[]> {
        const allBrands = await this.getAll()
        const brandModels = allBrands.map(mapBrandRowToModel)
        return brandModels.slice(0, limit)
    }
}


// import { FirebaseService } from './firebaseService'
// import type { Brand } from '@/types/models'
// import { query, where, orderBy } from 'firebase/firestore'

// export class BrandService extends FirebaseService<Brand> {
//   constructor() {
//     super('brands')
//   }

//   async getBySlug(slug: string): Promise<Brand | null> {
//     const brands = await this.query([
//       where('slug', '==', slug)
//     ])
//     return brands[0] || null
//   }

//   async getBrandsWithProductCount(): Promise<(Brand & { productCount: number })[]> {
//     const brands = await this.getAll()
    
//     // Note: In a real app with many products, you'd want to use
//     // Firebase aggregation queries or store counts in the brand document
//     // For now, we'll return brands with a placeholder count
//     return brands.map(brand => ({
//       ...brand,
//       productCount: 0 // You'll need to calculate this separately
//     }))
//   }

//   async getPopularBrands(limit: number = 10): Promise<Brand[]> {
//     // In a real app, you might want to sort by product count
//     // or some popularity metric stored in the brand document
//     const allBrands = await this.getAll()
//     return allBrands.slice(0, limit)
//   }
// }