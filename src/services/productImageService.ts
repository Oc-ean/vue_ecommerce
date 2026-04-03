import { SupabaseService } from './supabaseService'
import type { ProductImage } from '@/types/models'
import type { Database } from '@/types/supabase.ts'
import { supabase } from '@/config/supabase.ts' // Supabase client
import { prepareForSupabase } from '@/utils/supabaseHelpers.ts' // Assuming this helper exists

// Define types
type ProductImageRow = Database['public']['Tables']['product_images']['Row']
type ProductImageTableName = 'product_images'

// --- MAPPING HELPER ---
const mapProductImageRowToModel = (row: ProductImageRow): ProductImage => ({
    id: row.id,
    url: row.url,
    order: row.order,
    
    // Mapping Snake_Case to CamelCase
    altText: row.alt_text ?? undefined,
    productId: row.product_id,

    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
});

export class ProductImageService extends SupabaseService<ProductImageRow, ProductImageTableName> {
    private readonly bucketName = 'product-images'

    constructor() {
        super('product_images') // Use snake_case table name
    }

    async getByProductId(productId: string): Promise<ProductImage[]> {
        const result = await this.query({
            where: { productId: productId }, // Mapped to product_id
            orderBy: { column: 'order', ascending: true }
        })
        return result.map(mapProductImageRowToModel)
    }

    async uploadImage(
        productId: string,
        file: File,
        order: number = 0,
        altText?: string
    ): Promise<ProductImage> {
        const storagePath = `products/${productId}/${Date.now()}_${file.name}`

        // 1. Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from(this.bucketName)
            .upload(storagePath, file, { upsert: false })
        if (uploadError) throw uploadError

        // 2. Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from(this.bucketName)
            .getPublicUrl(storagePath)

        // 3. Create database document
        const dataToInsert = {
            productId,
            url: publicUrl,
            order,
            altText,
        };
        
        // Prepare data for DB insert (CamelCase -> Snake_Case)
        const preparedData = prepareForSupabase(dataToInsert) as Omit<ProductImageRow, 'id'>
        const newImageRow = await this.create(preparedData)

        return mapProductImageRowToModel(newImageRow)
    }

    async updateImageOrder(productId: string, images: { id: string, order: number }[]): Promise<void> {
        const updatePromises = images.map(async (image) => {
            // Update uses snake_case column names
            await this.update(image.id, { order: image.order } as Partial<ProductImageRow>)
        })
        await Promise.all(updatePromises)
    }

    async deleteImage(imageId: string): Promise<void> {
        // 1. Get the image record to find the path
        const imageRow = await this.getById(imageId)
        if (!imageRow) return

        // 2. Extract path from URL for Storage deletion
        const storagePath = imageRow.url.split(`${this.bucketName}/`).pop()

        // 3. Delete from Storage
        if (storagePath) {
            await supabase.storage.from(this.bucketName).remove([storagePath])
        }

        // 4. Delete from Database
        await this.delete(imageId)
    }

    async deleteProductImages(productId: string): Promise<void> {
        const images = await this.getByProductId(productId)
        // Map over the models and delete each one
        const deletePromises = images.map(image => this.deleteImage(image.id))
        await Promise.all(deletePromises)
    }
}


// import { FirebaseService } from './firebaseService'
// import type { ProductImage } from '@/types/models'
// import { Timestamp } from 'firebase/firestore'
// import { query, where, orderBy } from 'firebase/firestore'
// import { storage } from '@/firebase/config'
// import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'

// export class ProductImageService extends FirebaseService<ProductImage> {
//     constructor() {
//         super('productImages')
//     }

//     async getByProductId(productId: string): Promise<ProductImage[]> {
//         return this.query([
//             where('productId', '==', productId),
//             orderBy('order', 'asc') // Sort by order field
//         ])
//     }

//     async uploadImage(
//         productId: string,
//         file: File,
//         order: number = 0,
//         altText?: string
//     ): Promise<ProductImage> {
//         // 1. Upload to Firebase Storage
//         const storageRef = ref(storage, `products/${productId}/${Date.now()}_${file.name}`)
//         await uploadBytes(storageRef, file)

//         // 2. Get download URL
//         const url = await getDownloadURL(storageRef)

//         // 3. Create Firestore document
//         return this.create({
//             productId,
//             url,
//             order,
//             altText,
//             createdAt: Timestamp.now(),
//             updatedAt: Timestamp.now()
//         } as Omit<ProductImage, 'id'>)
//     }

//     async updateImageOrder(productId: string, images: { id: string, order: number }[]): Promise<void> {
//         const updatePromises = images.map(async (image) => {
//             await this.update(image.id, { order: image.order })
//         })

//         await Promise.all(updatePromises)
//     }

//     async deleteImage(imageId: string, storagePath?: string): Promise<void> {
//         // Delete from Firestore
//         await this.delete(imageId)

//         // If storage path provided, delete from Storage too
//         if (storagePath) {
//             const storageRef = ref(storage, storagePath)
//             try {
//                 await deleteObject(storageRef)
//             } catch (error) {
//                 console.warn('Failed to delete storage file:', error)
//             }
//         }
//     }

//     async deleteProductImages(productId: string): Promise<void> {
//         const images = await this.getByProductId(productId)
//         const deletePromises = images.map(async (image) => {
//             await this.delete(image.id)
//             // Extract storage path from URL or store it separately
//         })

//         await Promise.all(deletePromises)
//     }
// }