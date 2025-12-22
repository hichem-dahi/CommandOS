import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertOrdersDB(orders: TablesInsert<'orders'>[]) {
  if (!orders?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const ordersWithDefaults = orders.map((order) => ({
    ...order,
    type: order.type || 'order',
    updated_at: order.updated_at || now,
    _synced: order._synced ?? false,
    _deleted: order._deleted ?? false
  }))

  const result = await upsertDocs('orders', ordersWithDefaults)

  return {
    rows: result
  }
}

