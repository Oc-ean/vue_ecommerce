// import type { Timestamp } from "firebase/firestore";


interface BaseModel {
  id: string 
 createdAt: Date;
  updatedAt: Date;
}

export interface UserAddress extends BaseModel {
  type?: 'shipping' | 'billing'
  address1?: string
  address2?: string 
  city?: string
  state?: string
  zipcode?: string
  isMain?: boolean
  countryCode?: string 
  userId: string
}

export interface User extends BaseModel {
  name: string
  email: string
  isAdmin: boolean
  addresses?: UserAddress[] 
}

export interface Category extends BaseModel {
  name: string
  slug: string
  products?: Product[]
}

export interface Brand extends BaseModel {
  name: string
  slug: string
  products?: Product[] 
}

export interface ProductImage extends BaseModel {
  productId: string
  url: string
  order: number
  altText?: string
}

export interface Product extends BaseModel {
  title: string
  slug: string
  description: string
  price: number
  quantity: number
  brandId: string
  categoryId: string
  published: boolean
  inStock?: boolean
  createdById: string
  updatedById?: string
  deletedById?: string
  
  brand?: Brand
  category?: Category
  productImages?: ProductImage[]
  cartItems?: CartItem[]
}

export interface CartItem extends BaseModel {
  userId: string
  productId: string
  quantity: number
  
  product?: Product
  user?: User
}

export interface ProductFilters {
  brands?: string[]
  categories?: string[]
  prices?: {
    from?: number
    to?: number
  }
}


export interface PaginatedResponse<T> {
  data: T[]
  currentPage: number
  totalPages: number
  totalItems: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface SearchParams {
  q: string
  page?: number
  limit?: number
  sortBy?: 'price' | 'name' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

export interface Order extends BaseModel {
  id: string
  userId: string
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  totalAmount: number
  items: OrderItem[]
  shippingAddress: UserAddress
  billingAddress: UserAddress

}

export interface OrderItem extends BaseModel {
  productId: string
  quantity: number
  price: number
  product?: Product 
}

export function isProduct(obj: any): obj is Product {
  return obj && 
    typeof obj.title === 'string' &&
    typeof obj.price === 'number'
}

export function isUser(obj: any): obj is User {
  return obj &&
    typeof obj.email === 'string' &&
    typeof obj.name === 'string'
}

// Utility types for forms
export type ProductFormData = Omit<Product, keyof BaseModel | 'id' | 'slug'> & {
  images: File[]
}

export type UserProfileFormData = Pick<User, 'name'> & {
  currentPassword?: string
  newPassword?: string
  confirmPassword?: string
}

export interface ProductWithRelations extends Product {
  brand?: Brand
  category?: Category
  productImages?: ProductImage[]
}

export type ProductCreate = Omit<Product, keyof BaseModel | 'id'>
