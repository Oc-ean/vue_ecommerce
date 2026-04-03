import { supabase } from '@/config/supabase.ts'
import type { Database } from '@/types/supabase.ts'
import { parseDates, prepareForSupabase, toSnakeCase } from '@/utils/supabaseHelpers.ts'


type TableName = keyof Database['public']['Tables']
export class SupabaseService<T extends { id: string }, TName extends TableName>  {
constructor(private tableName: TName) {}
  // Get all records with proper type conversion
  async getAll(): Promise<T[]> {
    const { data, error } = await supabase
      .from(this.tableName)
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data.map((item: Record<string, any>) => parseDates<T>(item))
  }

  // Get single record
async getById(id: string): Promise<T | null> {
  const { data, error } = await supabase
    .from(this.tableName)
    .select('*')
    .eq('id', id as any)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // no row
    throw error
  }

  return parseDates<T>(data)
}

  

  // Create record
 async create(data: Omit<T, 'id'>): Promise<T> {
  const now = new Date()
  const preparedData = prepareForSupabase({
    ...data,
    created_at: now.toISOString(),
    updated_at: now.toISOString()
  })

  const { data: created, error } = await supabase
    .from(this.tableName)
    .insert(preparedData)
    .select()
    .single()

  if (error) throw error
  return parseDates<T>(created)
}

  // Update record
  async update(id: string, data: Partial<T>): Promise<T> {
    const preparedData = prepareForSupabase({
      ...data,
      updatedAt: new Date().toISOString()
    })

    console.log('UPDATE PAYLOAD →', preparedData)


    const { data: updated, error } = await supabase
      .from(this.tableName)
      .update(preparedData)
      .eq('id', id as any)
      .select()
      .single()

    if (error) throw error
    return parseDates<T>(updated)
  }

  // Delete record
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from(this.tableName)
      .delete()
      .eq('id', id as any)

    if (error) throw error
  }

  // Query with filters
 async query(filters?: {
    where?: Record<string, any>
    orderBy?: { column: string; ascending: boolean }
    limit?: number
    offset?: number
  }): Promise<T[]> {
    let query = supabase.from(this.tableName).select('*')

    // Apply where conditions
    if (filters?.where) {
      Object.entries(filters.where).forEach(([key, value]) => {
        // Convert camelCase keys in 'where' to snake_case for Supabase
        const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
        
        if (Array.isArray(value)) {
          query = query.in(snakeKey, value)
        } else {
          query = query.eq(snakeKey, value)
        }
      })
    }

    // Apply ordering
    if (filters?.orderBy) {
      query = query.order(filters.orderBy.column, {
        ascending: filters.orderBy.ascending
      })
    } else {
      query = query.order('created_at', { ascending: false })
    }

    // Apply limit and offset
    if (filters?.limit) query = query.limit(filters.limit)
    if (filters?.offset) query = query.range(filters.offset, filters.offset + (filters.limit || 0) - 1)

    const { data, error } = await query
    if (error) throw error
    // FIX: Explicitly type 'item'
    return data.map((item: Record<string, any>) => parseDates<T>(item))
  }


  // Pagination helper
  async paginate(page: number = 1, pageSize: number = 20): Promise<{
    data: T[]
    total: number
    page: number
    pageSize: number
    totalPages: number
  }> {
    const start = (page - 1) * pageSize
    const end = start + pageSize - 1

    const { data, error, count } = await supabase
      .from(this.tableName)
      .select('*', { count: 'exact' })
      .range(start, end)
      .order('created_at', { ascending: false })

    if (error) throw error

    return {
      data: data.map((item: Record<string, any>) => parseDates<T>(item)),
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize)
    }
  }
}