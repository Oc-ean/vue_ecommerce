import { SupabaseService } from './supabaseService' // Use the new generic service
import type { UserAddress } from '@/types/models'
import type { Database } from '@/types/supabase.ts' // Import generated types

// Define the exact Row type and Table name for the UserAddressService
type UserAddressRow = Database['public']['Tables']['user_addresses']['Row']
type UserAddressTableName = 'user_addresses'

export class UserAddressService extends SupabaseService<UserAddressRow, UserAddressTableName> {
  
  // 1. Initialize the generic service with the snake_case table name
  constructor() {
    super('user_addresses') 
  }

  /**
   * Fetches all addresses belonging to a specific user.
   */
  async getByUserId(userId: string): Promise<UserAddressRow[]> {
    // 2. Use the generic query method.
    // The query method handles the conversion: 'userId' (camelCase in filters) -> 'user_id' (snake_case in DB).
    return this.query({
      where: { userId: userId } 
    })
  }

  /**
   * Fetches the single main address for a user.
   */
  async getMainAddress(userId: string): Promise<UserAddressRow | null> {
    // 3. Use the generic query method for combined filtering.
    // The query method handles 'userId' -> 'user_id' and 'isMain' -> 'is_main'.
    const addresses = await this.query({
      where: { 
        userId: userId,
        isMain: true 
      }
    })
    
    // Return the first matching address, or null if none found.
    return addresses[0] || null
  }
  
  // NOTE: CRUD methods (create, update, delete, getById) are inherited directly 
  // from SupabaseService and do not need to be rewritten here.
}


// import { FirebaseService } from './firebaseService'
// import type { UserAddress } from '@/types/models'
// import { query, where } from 'firebase/firestore'

// export class UserAddressService extends FirebaseService<UserAddress> {
//   constructor() {
//     super('userAddresses')
//   }

//   async getByUserId(userId: string): Promise<UserAddress[]> {
//     return this.query([
//       where('userId', '==', userId)
//     ])
//   }

//   async getMainAddress(userId: string): Promise<UserAddress | null> {
//     const addresses = await this.query([
//       where('userId', '==', userId),
//       where('isMain', '==', true)
//     ])
    
//     return addresses[0] || null
//   }
// }