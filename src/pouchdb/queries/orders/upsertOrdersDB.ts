import { upsertDocs } from '../../queries'

export async function upsertOrdersDB(orders: Record<string, any>[]) {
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

