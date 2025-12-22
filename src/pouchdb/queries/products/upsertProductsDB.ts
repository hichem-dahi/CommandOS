import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertProductsDB(products: TablesInsert<'products'>[]) {
  if (!products?.length) {
    return { rows: [] }
  }

  // Ensure all required fields are set
  const now = new Date().toISOString()
  const productsWithDefaults = products.map((product) => ({
    ...product,
    updated_at: product.updated_at || now,
    synced: (product as any).synced ?? (product as any)._synced ?? false,
    deleted: (product as any).deleted ?? (product as any)._deleted ?? false
  }))

  const result = await upsertDocs('products', productsWithDefaults)

  return {
    rows: result
  }
}

