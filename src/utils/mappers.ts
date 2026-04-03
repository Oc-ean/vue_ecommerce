// Convert snake_case rows from Supabase → Your camelCase TypeScript models

import type { User, UserAddress } from '@/types/models'
import type { Database } from '@/types/supabase'
import type { Product } from '@/types/models'


type UserRow = Database['public']['Tables']['users']['Row']
type UserAddressRow = Database['public']['Tables']['user_addresses']['Row']


// Product → Supabase row
export const mapProductModelToRow = (product: Omit<Product, 'id'>) => {
  const now = new Date()
  return {
    title: product.title,
    slug: product.slug,
    description: product.description,
    price: product.price,
    quantity: product.quantity,

    brand_id: product.brandId,
    category_id: product.categoryId,

    published: product.published,

    created_by_id: product.createdById,
    updated_by_id: product.updatedById ?? null,
    deleted_by_id: product.deletedById ?? null,

    created_at: (product.createdAt ?? now).toISOString(),
    updated_at: (product.updatedAt ?? now).toISOString(),
  }
}



export function mapUserAddressRowToModel(row: UserAddressRow): UserAddress {
  return {
    id: row.id,
 type:
    row.type === 'shipping' || row.type === 'billing'
      ? row.type
      : undefined,    address1: row.address1 ?? undefined,
    address2: row.address2 ?? undefined,
    city: row.city ?? undefined,
    state: row.state ?? undefined,
    zipcode: row.zipcode ?? undefined,
    isMain: row.is_main ?? false,
    countryCode: row.country_code ?? undefined,
    userId: row.user_id,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}


export const mapUserRowToModel = (
  row: UserRow,
  addresses?: UserAddress[]
): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  isAdmin: row.is_admin,

  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),

  addresses,
})


export function mapUserAddressModelToRow(addr: UserAddress) {
    return {
        id: addr.id,
        user_id: addr.userId,
        type: addr.type ?? null,
        address1: addr.address1 ?? null,
        address2: addr.address2 ?? null,
        city: addr.city ?? null,
        state: addr.state ?? null,
        zipcode: addr.zipcode ?? null,
        country_code: addr.countryCode ?? '',
        is_main: addr.isMain ?? false,
        created_at: addr.createdAt.toISOString(),
        updated_at: addr.updatedAt.toISOString(),
    }
}



export const mapTimestamps = (row: any) => ({
  createdAt: row.created_at ? new Date(row.created_at) : new Date(),
  updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
});

// ---------- USER ----------
export const mapUser = (row: any) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  isAdmin: row.is_admin,

  ...mapTimestamps(row),
});

// ---------- USER ADDRESS ----------
export const mapUserAddress = (row: any) => ({
  id: row.id,
  type: row.type,
  address1: row.address1,
  address2: row.address2,
  city: row.city,
  state: row.state,
  zipcode: row.zipcode,
  isMain: row.is_main,
  countryCode: row.country_code,
  userId: row.user_id,

  ...mapTimestamps(row),
});

// ---------- BRAND ----------
export const mapBrand = (row: any) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,

  ...mapTimestamps(row),
});

// ---------- CATEGORY ----------
export const mapCategory = (row: any) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,

  ...mapTimestamps(row),
});

// ---------- PRODUCT IMAGE ----------
export const mapProductImage = (row: any) => ({
  id: row.id,
  productId: row.product_id,
  url: row.url,
  order: row.order,
  altText: row.alt_text,

  ...mapTimestamps(row),
});

// ---------- PRODUCT ----------
export const mapProduct = (row: any): Product => {
  return {
    id: row.id,

    title: row.title,
    slug: row.slug,
    description: row.description,
    price: row.price,
    quantity: row.quantity,

    brandId: row.brand_id,
    categoryId: row.category_id,

    published: row.published,
    inStock: row.in_stock,

    createdById: row.created_by_id,
    updatedById: row.updated_by_id ?? undefined,
    deletedById: row.deleted_by_id ?? undefined,

    createdAt: row.created_at
      ? new Date(row.created_at)
      : new Date(),

    updatedAt: row.updated_at
      ? new Date(row.updated_at)
      : new Date(),
  }
}
// ---------- CART ITEM ----------
export const mapCartItem = (row: any) => ({
  id: row.id,
  userId: row.user_id,
  productId: row.product_id,
  quantity: row.quantity,

  ...mapTimestamps(row),
});

// ---------- ORDER ----------
export const mapOrder = (row: any) => ({
  id: row.id,
  userId: row.user_id,
  status: row.status,
  totalAmount: row.total_amount,

  ...mapTimestamps(row),
});

// ---------- ORDER ITEM ----------
export const mapOrderItem = (row: any) => ({
  id: row.id,
  productId: row.product_id,
  quantity: row.quantity,
  price: row.price,

  ...mapTimestamps(row),
});
