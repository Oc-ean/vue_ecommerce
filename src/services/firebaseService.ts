// import { 
//   collection, 
//   doc, 
//   getDoc, 
//   getDocs, 
//   addDoc, 
//   updateDoc, 
//   deleteDoc,
//   query,
//   where,
//   orderBy,
//   limit,
//   startAfter,
//   QueryConstraint
// } from 'firebase/firestore'
// import { db } from '@/firebase/config'

// export class FirebaseService<T extends { id: string }> {
//   constructor(private collectionName: string) {}

//   // Get all documents
//   async getAll(): Promise<T[]> {
//     const snapshot = await getDocs(collection(db, this.collectionName))
//     return snapshot.docs.map(doc => ({
//       id: doc.id,
//       ...doc.data()
//     } as T))
//   }

//   // Get single document
//   async getById(id: string): Promise<T | null> {
//     const docRef = doc(db, this.collectionName, id)
//     const snapshot = await getDoc(docRef)
//     return snapshot.exists() 
//       ? { id: snapshot.id, ...snapshot.data() } as T
//       : null
//   }

//   // Create document
//   async create(data: Omit<T, 'id'>): Promise<T> {
//     const docRef = await addDoc(collection(db, this.collectionName), {
//       ...data,
//       createdAt: new Date(),
//       updatedAt: new Date()
//     })
//     return { id: docRef.id, ...data } as T
//   }

//   // Update document
//   async update(id: string, data: Partial<T>): Promise<void> {
//     const docRef = doc(db, this.collectionName, id)
//     await updateDoc(docRef, {
//       ...data,
//       updatedAt: new Date()
//     })
//   }

//   // Delete document
//   async delete(id: string): Promise<void> {
//     const docRef = doc(db, this.collectionName, id)
//     await deleteDoc(docRef)
//   }

//   // Query with filters
//   async query(filters: QueryConstraint[]): Promise<T[]> {
//     const q = query(collection(db, this.collectionName), ...filters)
//     const snapshot = await getDocs(q)
//     return snapshot.docs.map(doc => ({
//       id: doc.id,
//       ...doc.data()
//     } as T))
//   }
// }