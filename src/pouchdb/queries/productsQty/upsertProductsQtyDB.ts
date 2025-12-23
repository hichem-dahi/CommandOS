import { upsertDocs } from '../../queries'

export async function upsertProductQtyDB(productQty: Record<string, any>[]) {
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

