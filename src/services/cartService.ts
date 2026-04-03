import { SupabaseService } from './supabaseService'
import type { CartItem } from '@/types/models'
import type { Database } from '@/types/supabase.ts'
import { prepareForSupabase } from '@/utils/supabaseHelpers.ts' // Assuming this helper exists

// Define types
type CartItemRow = Database['public']['Tables']['cart_items']['Row']
type CartItemTableName = 'cart_items'

// --- MAPPING HELPER ---
const mapCartItemRowToModel = (row: CartItemRow): CartItem => ({
    id: row.id,
    quantity: row.quantity,
    
    // Mapping Snake_Case to CamelCase
    userId: row.user_id,
    productId: row.product_id,

    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
});

export class CartService extends SupabaseService<CartItemRow, CartItemTableName> {
    constructor() {
        super('cart_items') // Use snake_case table name
    }

    async getUserCart(userId: string): Promise<CartItem[]> {
        const items = await this.query({
            where: { userId: userId } // Mapped to user_id
        })
        return items.map(mapCartItemRowToModel)
    }

    async addToCart(userId: string, productId: string, quantity: number = 1): Promise<CartItem> {
        // Check if item already exists in cart
        const existingItems = await this.query({
            where: {
                userId: userId, // Mapped to user_id
                productId: productId // Mapped to product_id
            },
            limit: 1
        })

        if (existingItems.length > 0) {
            // Update quantity
            const existingItem = existingItems[0]!
            const newQuantity = existingItem.quantity + quantity
            
            // Update uses snake_case column names
            const updatedRow = await this.update(existingItem.id, { quantity: newQuantity } as Partial<CartItemRow>)
            return mapCartItemRowToModel(updatedRow)
        } else {
            // Add new item
            const dataToInsert = { userId, productId, quantity };
            
            // Prepare data for DB insert
            const preparedData = prepareForSupabase(dataToInsert) as Omit<CartItemRow, 'id'>
            const createdRow = await this.create(preparedData)

            return mapCartItemRowToModel(createdRow)
        }
    }

    async updateQuantity(cartItemId: string, quantity: number): Promise<CartItem | null> {
        if (quantity <= 0) {
            await this.delete(cartItemId)
            return null
        }
        
        // Update uses snake_case column name
        const updatedRow = await this.update(cartItemId, { quantity } as Partial<CartItemRow>)
        return mapCartItemRowToModel(updatedRow)
    }

    async clearUserCart(userId: string): Promise<void> {
        // Supabase often allows bulk deletion, but mapping and deleting individually is safer
        const items = await this.getUserCart(userId)
        const deletePromises = items.map(item => this.delete(item.id))
        await Promise.all(deletePromises)
    }
}


// import { FirebaseService } from './firebaseService'
// import type { CartItem } from '@/types/models'
// import { query, where } from 'firebase/firestore'

// export class CartService extends FirebaseService<CartItem> {
//   constructor() {
//     super('cartItems')
//   }

//   async getUserCart(userId: string): Promise<CartItem[]> {
//     return this.query([
//       where('userId', '==', userId)
//     ])
//   }

//   async addToCart(userId: string, productId: string, quantity: number = 1) {
//     // Check if item already exists in cart
//     const existingItems = await this.query([
//       where('userId', '==', userId),
//       where('productId', '==', productId)
//     ])

//     if (existingItems.length > 0) {
//       // Update quantity
//       const existingItem = existingItems[0]!
//       const newQuantity = existingItem.quantity + quantity
//       await this.update(existingItem.id, { quantity: newQuantity })
//       return this.getById(existingItem.id)
//     } else {
//       // Add new item
//       return this.create({
//         userId,
//         productId,
//         quantity
//       } as Omit<CartItem, 'id'>)
//     }
//   }

//   async updateQuantity(cartItemId: string, quantity: number) {
//     if (quantity <= 0) {
//       await this.delete(cartItemId)
//       return null
//     }
//     await this.update(cartItemId, { quantity })
//     return this.getById(cartItemId)
//   }

//   async clearUserCart(userId: string) {
//     const items = await this.getUserCart(userId)
//     const deletePromises = items.map(item => this.delete(item.id))
//     await Promise.all(deletePromises)
//   }
// }