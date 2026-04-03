<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AdminLayout from '../components/AdminLayout.vue'
import UserList from './components/UserList.vue'
import { useUserStore } from '@/stores/user.ts'
import { useAuthStore } from '@/stores/auth.ts'
import type { User } from '@/types/models'
import { where } from 'firebase/firestore'
import { auth } from '@/firebase/config'

const userStore = useUserStore()
const authStore = useAuthStore()
const users = ref<User[]>([])

onMounted(async () => {
  try {
    
      await userStore.fetchAllUsers(),
    

    users.value = userStore.allUsers.filter(u => u.id !== authStore.user?.id)

  } catch (err) {
    console.error('Error fetching users:', err)
  }
})

</script>

<template>
  <AdminLayout>
    <UserList :users="users"></UserList> 
  </AdminLayout>
</template>
