import { deleteDocs } from '../../queries'

export async function softDeleteDeliveriesDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('deliveries', ids, false)
  return { rows: ids.map((id) => ({ id })) }
}
