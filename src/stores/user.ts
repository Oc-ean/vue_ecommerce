import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { UserService } from '@/services/userService'
import type { User, UserAddress } from '@/types/models'
import { mapUserRowToModel, mapUserAddressRowToModel, mapUserAddressModelToRow } from '@/utils/mappers'



type UpdateAddressPayload = Partial<Pick<UserAddress,
    | 'type'
    | 'address1'
    | 'address2'
    | 'city'
    | 'state'
    | 'zipcode'
    | 'isMain'
    | 'countryCode'
>>;



export const useUserStore = defineStore('user', () => {
    const users = ref<Map<string, User>>(new Map())
    const currentUser = ref<User | null>(null)
    const userAddresses = ref<Map<string, UserAddress[]>>(new Map()) // userId -> addresses[]
    const loading = ref(false)
    const error = ref<string | null>(null)

    const userService = new UserService()

    // Getters
    const allUsers = computed(() => Array.from(users.value.values()))
    const isLoading = computed(() => loading.value)
    const hasError = computed(() => error.value !== null)
    const isAdmin = computed(() => currentUser.value?.isAdmin || false)

    const getUserById = computed(() => (id: string) => users.value.get(id))
    const getUserAddresses = computed(() => (userId: string) =>
        userAddresses.value.get(userId) || []
    )
    const getMainAddress = computed(() => (userId: string) =>
        getUserAddresses.value(userId).find(addr => addr.isMain)
    )

    // Actions
    async function fetchAllUsers() {
        loading.value = true
        error.value = null
        try {

            const rawUsers = await userService.getAll()
                    const mappedUsers = rawUsers.map(u => mapUserRowToModel(u))

        console.log('all users', rawUsers)

        users.value = new Map(mappedUsers.map(user => [user.id, user]))
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch users'
            console.error('Error fetching users:', err)
        } finally {
            loading.value = false
        }
    }

    async function fetchUserById(id: string) {
        loading.value = true
        error.value = null
        try {
            const user = await userService.getById(id)
            if (user) {
                            const mappedUsers = mapUserRowToModel(user)

                users.value.set(user.id, mappedUsers)
            }
            return user
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch user'
            console.error('Error fetching user:', err)
            return null
        } finally {
            loading.value = false
        }
    }

    async function fetchUserWithAddresses(userId: string) {
        loading.value = true
        error.value = null
        try {
             const raw = await userService.getWithAddresses(userId)
        if (!raw) return null

        const user = mapUserRowToModel(raw)

        users.value.set(user.id, user)

   if (raw.addresses) {
    userAddresses.value.set(userId, raw.addresses)
}
            return user
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch user with addresses'
            console.error('Error fetching user with addresses:', err)
            return null
        } finally {
            loading.value = false
        }
    }

    async function fetchUserAddresses(userId: string) {
        loading.value = true
        error.value = null
        try {
            const addresses = await userService.getUserAddresses(userId)
            userAddresses.value.set(userId, addresses)

            return addresses
        } catch (err: any) {
            error.value = err.message || 'Failed to fetch user addresses'
            console.error('Error fetching user addresses:', err)
            return []
        } finally {
            loading.value = false
        }
    }

    async function addUserAddress(userId: string, addressData: Omit<UserAddress, 'id' | 'userId'| 'createdAt' | 'updatedAt'>) {
        loading.value = true
        error.value = null
        try {
    const newAddress = await userService.addAddress(userId, {
      ...addressData,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
            // Update local state
            const currentAddresses = userAddresses.value.get(userId) || []
            userAddresses.value.set(userId, [...currentAddresses, newAddress])

            return newAddress
        } catch (err: any) {
            error.value = err.message || 'Failed to add address'
            console.error('Error adding address:', err)
            throw err
        } finally {
            loading.value = false
        }
    }


    async function updateUserAddress(addressId: string, addressData: UpdateAddressPayload) {
        loading.value = true
        error.value = null
        try {
            await userService.updateAddress(addressId, addressData)

            for (const [userId, addresses] of userAddresses.value.entries()) {
                const index = addresses.findIndex(addr => addr.id === addressId)
                if (index !== -1) {
                    const updated: UserAddress = {
                        ...addresses[index],
                        ...(addressData as UserAddress),
updatedAt: new Date()
                    }

                    userAddresses.value.set(userId, [
                        ...addresses.slice(0, index),
                        updated,
                        ...addresses.slice(index + 1)
                    ])

                    break
                }
            }
        } catch (err: any) {
            error.value = err.message || 'Failed to update address'
            console.error('Error updating address:', err)
            throw err
        } finally {
            loading.value = false
        }
    }


    async function setMainAddress(userId: string, addressId: string) {
        loading.value = true
        error.value = null
        try {
            await userService.setMainAddress(userId, addressId)

            // Update local state
            const addresses = userAddresses.value.get(userId) || []
            const updatedAddresses = addresses.map(addr => ({
                ...addr,
                isMain: addr.id === addressId
            }))
            userAddresses.value.set(userId, updatedAddresses)
        } catch (err: any) {
            error.value = err.message || 'Failed to set main address'
            console.error('Error setting main address:', err)
            throw err
        } finally {
            loading.value = false
        }
    }

    async function deleteUserAddress(addressId: string) {
        loading.value = true
        error.value = null
        try {
            await userService.deleteAddress(addressId)

            // Remove from local state
            for (const [userId, addresses] of userAddresses.value.entries()) {
                const filteredAddresses = addresses.filter(addr => addr.id !== addressId)
                userAddresses.value.set(userId, filteredAddresses)
                break
            }
        } catch (err: any) {
            error.value = err.message || 'Failed to delete address'
            console.error('Error deleting address:', err)
            throw err
        } finally {
            loading.value = false
        }
    }

    async function updateUserProfile(userId: string, userData: Partial<User>) {
        loading.value = true
        error.value = null
        try {
            await userService.update(userId, userData)

            // Update local state
            const existingUser = users.value.get(userId)
            if (existingUser) {
                users.value.set(userId, { ...existingUser, ...userData, updatedAt: new Date()
 })
            }

            if (currentUser.value?.id === userId) {
                currentUser.value = { ...currentUser.value, ...userData }
            }
        } catch (err: any) {
            error.value = err.message || 'Failed to update user profile'
            console.error('Error updating user profile:', err)
            throw err
        } finally {
            loading.value = false
        }
    }

    function setCurrentUser(user: User | null) {
        currentUser.value = user
    }

    function clearError() {
        error.value = null
    }

    return {
        // State
        users,
        currentUser,
        userAddresses,
        loading,
        error,

        // Getters
        allUsers,
        isLoading,
        hasError,
        isAdmin,
        getUserById,
        getUserAddresses,
        getMainAddress,

        // Actions
        fetchAllUsers,
        fetchUserById,
        fetchUserWithAddresses,
        fetchUserAddresses,
        addUserAddress,
        updateUserAddress,
        setMainAddress,
        deleteUserAddress,
        updateUserProfile,
        setCurrentUser,
        clearError
    }
})