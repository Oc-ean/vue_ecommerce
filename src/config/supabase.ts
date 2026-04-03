

// import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase.ts'

// // Ensure these variables are successfully loaded from .env
// const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
// const supabaseAnonKey = import.meta.env.VITE_SUPABASE_KEY

// // Logging the variables one more time to be 100% sure they are populated
// console.log('Supabase URL:', supabaseUrl)
// console.log('Supabase Anon Key Loaded:', supabaseAnonKey ? 'Loaded' : 'Missing')

// if (!supabaseUrl || !supabaseAnonKey) {
//   // If the key or URL is missing, the client creation will fail silently or throw.
//   console.error("VITE_SUPABASE_URL or VITE_SUPABASE_KEY is missing!")
// }

// // Client initialization
// export const supabase = createClient<Database>(
//   supabaseUrl,
//   supabaseAnonKey,
//   {
//     // This is the default, but explicitly setting it can sometimes help
//     auth: {
//       autoRefreshToken: true,
//       persistSession: true,
//       detectSessionInUrl: true,
//       flowType: 'pkce'
//       // You can also try adding this line if the above steps fail:
//       // flowType: 'pkce',
//     },
//   }
// )


import { createClient, SupabaseClient  } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_KEY

console.log('Supabase URL:', supabaseUrl)
console.log('Supabase Key exists:', !!supabaseAnonKey)

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase credentials')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  global: {
    headers: {
      'x-client-info': 'supabase-js-web'
    }
  }
})

// Test the connection
supabase.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error('Supabase connection error:', error)
  } else {
    console.log('Supabase connected successfully')
  }
})


