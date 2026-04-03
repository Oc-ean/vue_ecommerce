import { SupabaseService } from './supabaseService' // Use the new generic service
import type { User, UserAddress } from '@/types/models'
import { supabase } from '@/config/supabase.ts'

import { UserAddressService } from './userAddressService'
import type { Database } from '@/types/supabase.ts'
import { prepareForSupabase } from '@/utils/supabaseHelpers.ts'
 // Import generated types for strictness

// Define the exact Row type and Table name for the UserService
type UserRow = Database['public']['Tables']['users']['Row']
type UserTableName = 'users'

type UserAddressRow = Database['public']['Tables']['user_addresses']['Row']

// Helper function to map the Snake_Case database row to the CamelCase application model
// This solves ALL type mismatch errors (2352, 2739, etc.) for address data.
const mapAddressRowToModel = (row: UserAddressRow): UserAddress => ({
    id: row.id,
 type:
    row.type === 'shipping' || row.type === 'billing'
      ? row.type
      : undefined,
          address1: row.address1 ?? undefined,
    address2: row.address2 ?? undefined,
    city: row.city ?? undefined,
    state: row.state ?? undefined,
    zipcode: row.zipcode ?? undefined,
    
    // Convert Snake_Case to CamelCase and ensure non-null types
    isMain: row.is_main ?? false,
    countryCode: row.country_code ?? '',
    userId: row.user_id,
    createdAt: new Date(row.created_at), // Assuming conversion to Date object
    updatedAt: new Date(row.updated_at), // Assuming conversion to Date object
});

export class UserService extends SupabaseService<UserRow, UserTableName> {
  // 1. UserService uses the generic SupabaseService for CRUD on the 'users' table
  constructor() {
    super('users')
  }

  /**
   * Finds a user profile in the public.users table by email address.
   * This relies on the 'email' column having a unique index.
   */
  async getByEmail(email: string): Promise<UserRow | null> {
    // 2. Use the generic query method from SupabaseService
    const users = await this.query({
      where: { email: email } // The query method handles camelCase to snake_case conversion (email -> email)
    })
    
    // The query method returns UserRow[], so we return the first one or null
    return users[0] || null
  }

  /**
   * Fetches a user profile and their associated addresses in a single call (via join/RPC).
   * Note: Since Supabase's PostgREST query language doesn't support the deeply-nested 
   * Firebase query model, we handle the join manually using two service calls (or a custom RPC).
   */
  async getWithAddresses(userId: string): Promise<UserRow & { addresses?: UserAddress[] }> {
    const user = await this.getById(userId)
    if (!user) throw new Error('User not found')

    // Fetch addresses using the dedicated UserAddressService
    const addresses = await this.getUserAddresses(userId)
    
    // Combine the user data and addresses
    return {
      ...user,
      addresses
    }
  }

  // --- User Addresses Management ---

  private addressService = new UserAddressService()

  
async getUserAddresses(userId: string): Promise<UserAddress[]> {
  try {
    
    const { data, error } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('❌ Supabase error:', error)
      throw error
    }

    
    if (!data || data.length === 0) {
      console.log('ℹ️ No addresses found for user')
      return []
    }

    const mappedAddresses = data.map(row => mapAddressRowToModel(row))
    
    return mappedAddresses
  } catch (error) {
    console.error('❌ Error in getUserAddresses:', error)
    throw error
  }
}

async addAddress(userId: string, addressData: Omit<UserAddress, 'id' | 'userId'>): Promise<UserAddress> {
        // 1. Create the CamelCase object with the userId
        const dataToInsert = {
            ...addressData,
            userId: userId,
        };

        // 2. Transform the object using the utility (CamelCase -> Snake_Case and Date handling)
        // We cast the output of prepareForSupabase to the expected Insert type for the service
        const preparedData = prepareForSupabase(dataToInsert) as Omit<UserAddressRow, 'id'>;

        // 3. Insert the prepared, Snake_Case data
        const newAddressRow = await this.addressService.create(preparedData); 
        
        // 4. Map the returned Snake_Case row back to the CamelCase application model
        return mapAddressRowToModel(newAddressRow);
    }

  /**
   * Updates an existing address.
   */
async updateAddress(addressId: string, addressData: Partial<UserAddress>): Promise<UserAddress> {
        // The service receives the CamelCase model partial and converts keys to snake_case for the UPDATE.
        const updatedRow = await this.addressService.update(addressId, addressData as Partial<UserAddressRow>)
        
        // FIX: Map the returned updated row to the application model
        return mapAddressRowToModel(updatedRow);
    }

  /**
   * Sets a specific address as the main address, unsetting others.
   */
  async setMainAddress(userId: string, addressId: string): Promise<void> {
    // 1. Update the selected address to is_main = TRUE
    const mainAddressUpdate = this.addressService.update(addressId, { isMain: true }  as Partial<UserAddressRow>)

    // 2. Find all OTHER addresses and set is_main = FALSE
    const otherAddresses = await this.addressService.query({
      where: { 
        userId: userId,
        // Supabase query to exclude the one we are setting as main
        id: ['not.eq', addressId] // Example using a Supabase filter operator
      }
    })

    const unpinPromises = otherAddresses.map(address => 
      this.addressService.update(address.id, { isMain: false } as Partial<UserAddressRow>)
    )

    // Wait for all updates to complete
    await Promise.all([mainAddressUpdate, ...unpinPromises])
  }

  /**
   * Deletes an address.
   */
  async deleteAddress(addressId: string): Promise<void> {
    await this.addressService.delete(addressId)
  }
}

// import { FirebaseService } from './firebaseService'
// import type { User, UserAddress } from '@/types/models'
// import { UserAddressService } from './userAddressService'

// import { query, where, orderBy, collection, getDocs } from 'firebase/firestore'
// import { db } from '@/firebase/config'

// export class UserService extends FirebaseService<User> {
//   constructor() {
//     super('users')
//   }

//   async getByEmail(email: string): Promise<User | null> {
//     const users = await this.query([
//       where('email', '==', email)
//     ])
//     return users[0] || null
//   }

//   async getWithAddresses(userId: string): Promise<User & { addresses?: UserAddress[] }> {
//     const user = await this.getById(userId)
//     if (!user) throw new Error('User not found')

//     // Fetch addresses
//     const addresses = await this.getUserAddresses(userId)
    
//     return {
//       ...user,
//       addresses
//     }
//   }

//   // User addresses management
//   async getUserAddresses(userId: string): Promise<UserAddress[]> {
//     const snapshot = await getDocs(
//       query(
//         collection(db, 'userAddresses'),
//         where('userId', '==', userId),
//         orderBy('isMain', 'desc') // Main addresses first
//       )
//     )
    
//     return snapshot.docs.map(doc => ({
//       id: doc.id,
//       ...doc.data()
//     } as UserAddress))
//   }

//   async addAddress(userId: string, addressData: Omit<UserAddress, 'id' | 'userId'>): Promise<UserAddress> {
//     const addressService = new UserAddressService()
//     return addressService.create({
//       ...addressData,
//       userId
//     } as Omit<UserAddress, 'id'>)
//   }

//   async updateAddress(addressId: string, addressData: Partial<UserAddress>): Promise<void> {
//     const addressService = new UserAddressService()
//     await addressService.update(addressId, addressData)
//   }

//   async setMainAddress(userId: string, addressId: string): Promise<void> {
//     // Get all user addresses
//     const addresses = await this.getUserAddresses(userId)
    
//     // Update all addresses: set isMain to false
//     const updatePromises = addresses.map(async (address) => {
//       const addressService = new UserAddressService()
//       await addressService.update(address.id, {
//         isMain: address.id === addressId
//       })
//     })
    
//     await Promise.all(updatePromises)
//   }

//   async deleteAddress(addressId: string): Promise<void> {
//     const addressService = new UserAddressService()
//     await addressService.delete(addressId)
//   }
// }