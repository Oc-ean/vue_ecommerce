// Helper to convert between Supabase snake_case and our camelCase
export function toCamelCase(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(toCamelCase)
  } else if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((acc, key) => {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
      acc[camelKey] = toCamelCase(obj[key])
      return acc
    }, {} as any)
  }
  return obj
}

export function toSnakeCase(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(toSnakeCase)
  } else if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((acc, key) => {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
      acc[snakeKey] = toSnakeCase(obj[key])
      return acc
    }, {} as any)
  }
  return obj
}

// Parse Supabase date strings to Date objects
export function parseDates<T>(obj: any): T {
  if (!obj) return obj

  return {
    ...obj,
    created_at: obj.created_at ? new Date(obj.created_at) : null,
    updated_at: obj.updated_at ? new Date(obj.updated_at) : null,
  }
}


// Prepare data for Supabase insertion/update
export function prepareForSupabase<T extends Record<string, any>>(data: T): any {
  const snakeData = toSnakeCase(data)
  
  // Remove undefined values
  Object.keys(snakeData).forEach(key => {
    if (snakeData[key] === undefined) {
      delete snakeData[key]
    }
  })
  
  return snakeData
}