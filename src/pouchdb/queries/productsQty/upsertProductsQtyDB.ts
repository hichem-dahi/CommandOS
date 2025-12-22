import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertProductQtyDB(productQty: TablesInsert<'products_qty'>[]) {
  if (!productQty?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const productQtyWithDefaults = productQty.map((entry) => ({
    ...entry,
    updated_at: entry.updated_at || now,
    _synced: entry._synced ?? false,
    _deleted: entry._deleted ?? false
  }))

  const result = await upsertDocs('products_qty', productQtyWithDefaults)

  return {
    rows: result
  }
}

