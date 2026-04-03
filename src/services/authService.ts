
import { supabase } from '@/config/supabase.ts'
import type { Database } from '@/types/supabase.ts'

import { UserService } from './userService'
import type { User } from '@/types/models' 


import type { User as SupabaseUser } from '@supabase/supabase-js'

type UserRow = Database['public']['Tables']['users']['Row']

const mapUserRowToUserModel = (row: UserRow): User => ({
    id: row.id,
    name: row.name,
    email: row.email,
    // Mapping properties
    isAdmin: row.is_admin,
    createdAt: new Date(row.created_at), 
    updatedAt: new Date(row.updated_at), 
})


export class AuthService {
  private userService = new UserService() 



  async requestPasswordReset(email: string): Promise<void> {
    try {
      // Supabase sends the reset link email
      const { error } = await supabase.auth.resetPasswordForEmail(email)
      if (error) throw error
    } catch (error) {
      console.error('Password reset request failed:', error)
      throw error
    }
  }

  /**
   * Supabase handles password reset via the link (oobCode).
   * The user clicks the link, is redirected, and calls this function.
   */
  async resetPassword(newPassword: string): Promise<void> {
    try {
      // This function works only if the user came from the reset link and is in a temporary state
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
    } catch (error) {
      console.error('Password reset failed:', error)
      throw error
    }
  }

  /**
   * Supabase requires the user to click the link sent to their email.
   * Supabase handles the email verification process internally.
   * You typically don't need a client-side function to send it, as it's often
   * sent automatically upon sign-up or done via link click.
   */
  async sendEmailVerification(email: string): Promise<void> {
    // Supabase sends a verification link (used to update email and verify ownership)
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
    });
    if (error) throw error
  }

  /**
   * Supabase handles the email verification via the action code in the link.
   * The user is usually just redirected, and the backend handles the verification token exchange.
   * If you need to explicitly verify the email with a token, the flow is often managed
   * by setting a specific path for the redirect:
   */
  async verifyEmail(oobCode: string): Promise<void> {
    // Supabase uses verifyOtp for token verification if required, 
    // but typically the client only needs to handle the redirect after the user clicks the email link.
    // For simplicity, we'll assume the email link redirect handles the core verification flow.
    // If your app needs to process the token, you'd use:
    // const { error } = await supabase.auth.verifyOtp({ email, token: oobCode, type: 'signup' })
    
    // Since Firebase had an `applyActionCode`, we remove this function for a typical Supabase flow
    // or keep it empty, relying on the redirect handler.
    console.log(`Supabase handles email verification via link. OOB Code received: ${oobCode}`)
  }


  // Register new user with email/password

  // authService.ts - Update registerWithEmail
async registerWithEmail(
  name: string,
  email: string,
  password: string,
  isAdmin?: boolean,
): Promise<User | null> {

  console.log('=== REGISTRATION ATTEMPT ===', email)
  console.log('=== ISADMIN ===', isAdmin);

  // 1️⃣ Create auth user
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) throw error
  if (!data.user) throw new Error('User not returned')

  const userId = data.user.id

  // 2️⃣ Upsert profile (SAFE)
  const { error: profileError } = await supabase
    .from('users')
    .upsert(
      {
        id: userId,
        name,
        email,
      },
      { onConflict: 'id' }
    )

  if (profileError) {
    console.error('Profile upsert failed:', profileError)
    throw profileError
  }

  // 3️⃣ Fetch profile
  const userRow = await this.userService.getById(userId)
  return userRow ? mapUserRowToUserModel(userRow) : null
}

async registerAdminWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<User | null> {

  console.log('=== REGISTRATION ATTEMPT ===', email)


  // 1️⃣ Create auth user
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) throw error
  if (!data.user) throw new Error('User not returned')

  const userId = data.user.id

   const { error: profileError } = await supabase
    .from('users')
    .upsert(
      {
        id: userId,
        name,
        email,
      },
      { onConflict: 'id' }
    )

  if (profileError) {
    console.error('Profile upsert failed:', profileError)
    throw profileError
  }

  

  const { error: promoteError } = await supabase.rpc(
    'register_admin',
    { p_user_id: userId }
  )

  if (promoteError) throw promoteError

  const userRow = await this.userService.getById(userId)
  return userRow ? mapUserRowToUserModel(userRow) : null
}



  // Login with email/password

  async loginWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) throw error

  if (!data.session || !data.user) {
    throw new Error('Session not established')
  }

  return data.user
}

  // async loginWithEmail(email: string, password: string): Promise<SupabaseUser> {
  //   const { data, error } = await supabase.auth.signInWithPassword({
  //     email,
  //     password,
  //   })

  //   if (error) throw error
  //   if (!data.user) throw new Error('Login failed: User object is missing.')
  //   return data.user
  // }

  async loginWithGoogle(isAdmin?: boolean): Promise<SupabaseUser> {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      })

      if (error) throw error

      const { data: sessionData } = await supabase.auth.getSession()
      if (sessionData.session) {
          return sessionData.session.user
      }

      throw new Error('OAuth initiated, waiting for session update via redirect.')

    } catch (error) {
      console.error('Google login error:', error)
      throw error
    }
  }

  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  async getCurrentUser(): Promise<User | null> {
    const { data: { user: authUser } } = await supabase.auth.getUser()

    if (!authUser) return null

    const userRow = await this.userService.getById(authUser.id)
    
return userRow ? mapUserRowToUserModel(userRow) : null
  }

    async getUserById(id: string): Promise<User | null> {
   const userRow = await this.userService.getById(id)
    
return userRow ? mapUserRowToUserModel(userRow) : null  }
}

// import {
//   createUserWithEmailAndPassword,
//   signInWithEmailAndPassword,
//   sendPasswordResetEmail,
//   confirmPasswordReset,
//   sendEmailVerification,
//   signInWithPopup,
//   signOut,
//   updateProfile,
//   applyActionCode,

// } from 'firebase/auth'
// import type { User as FirebaseUser } from 'firebase/auth'

// import { auth, googleProvider } from '@/firebase/config'
// import { UserService } from './userService'
// import type { User } from '@/types/models'
// import { Timestamp } from 'firebase/firestore'

// export class AuthService {
//   private userService = new UserService()

//   async requestPasswordReset(email: string): Promise<void> {
//     try {
//       await sendPasswordResetEmail(auth, email)
//     } catch (error) {
//       console.error('Password reset request failed:', error)
//       throw error
//     }
//   }

//   /**
//    * Reset password using the code from email link
//    */
//   async resetPassword(oobCode: string, newPassword: string): Promise<void> {
//     try {
//       await confirmPasswordReset(auth, oobCode, newPassword)
//     } catch (error) {
//       console.error('Password reset failed:', error)
//       throw error
//     }
//   }

//   /**
//    * Send email verification to logged-in user
//    */
//   async sendEmailVerification(): Promise<void> {
//     const user = auth.currentUser
//     if (!user) throw new Error('No authenticated user found')

//     try {
//       await sendEmailVerification(user)
//     } catch (error) {
//       console.error('Email verification failed:', error)
//       throw error
//     }
//   }

//   /**
//    * Verify email using action code (from the link)
//    */
//   async verifyEmail(oobCode: string): Promise<void> {
//     try {
//       await applyActionCode(auth, oobCode)
//     } catch (error) {
//       console.error('Email verification failed:', error)
//       throw error
//     }
//   }


//   // Register new user with email/password
//   async registerWithEmail(
//     name: string,
//     email: string,
//     password: string,
//     isAdmin?: boolean
//   ): Promise<User | null> {
//     try {
//       // 1. Create Firebase Auth user
//       const userCredential = await createUserWithEmailAndPassword(auth, email, password)

//       // 2. Update display name
//       await updateProfile(userCredential.user, { displayName: name })

//       // 3. Create Firestore user document
//       const userData: Omit<User, 'id'> = {
//         name,
//         email,
//         isAdmin: isAdmin? true :  false,
//         createdAt: Timestamp.now(),
//         updatedAt: Timestamp.now()
//       }

//       const user = await this.userService.create(userData)
//       return user

//     } catch (error) {
//       console.error('Registration error:', error)
//       throw error
//     }
//   }

//   // Login with email/password
//   async loginWithEmail(email: string, password: string, ): Promise<FirebaseUser> {
//     const userCredential = await signInWithEmailAndPassword(auth, email, password)
//     return userCredential.user
//   }

//   // Login with Google OAuth
//   async loginWithGoogle(isAdmin?:boolean): Promise<FirebaseUser> {
//     const userCredential = await signInWithPopup(auth, googleProvider)
//     const firebaseUser = userCredential.user

//     // Ensure user exists in Firestore
//     if (firebaseUser.email) {
//       const existingUser = await this.userService.getByEmail(firebaseUser.email)
//       if (!existingUser) {
//         await this.userService.create({
//           name: firebaseUser.displayName || '',
//           email: firebaseUser.email,
//           isAdmin: isAdmin? true:false,
//           createdAt: Timestamp.now(),
//           updatedAt: Timestamp.now()
//         })
//       }
//     }

//     return firebaseUser
//   }

//   // Logout user
//   async logout(): Promise<void> {
//     await signOut(auth)
//   }

//   // Get current user from Firestore
//   async getCurrentUser(): Promise<User | null> {
//     const firebaseUser = auth.currentUser
//     if (!firebaseUser?.email) return null
//     return this.userService.getByEmail(firebaseUser.email)
//   }
// }
