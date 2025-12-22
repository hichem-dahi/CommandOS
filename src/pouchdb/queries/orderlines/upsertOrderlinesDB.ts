import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertOrderlinesDB(orderlines: TablesInsert<'order_lines'>[]) {
  if (!orderlines?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const orderlinesWithDefaults = orderlines.map((orderline) => ({
    ...orderline,
    updated_at: orderline.updated_at || now,
    _synced: orderline._synced ?? false,
    _deleted: orderline._deleted ?? false
  }))

  const result = await upsertDocs('order_lines', orderlinesWithDefaults)

  return {
    rows: result
  }
}

