import { upsertDocs } from '../../queries'

export async function upsertDeliveriesDB(deliveries: Record<string, any>[]) {
  if (!deliveries?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const deliveriesWithDefaults = deliveries.map((delivery) => ({
    ...delivery,
    updated_at: delivery.updated_at || now,
    _synced: delivery._synced ?? false,
    _deleted: delivery._deleted ?? false
  }))

  const result = await upsertDocs('deliveries', deliveriesWithDefaults)

  return {
    rows: result
  }
}

