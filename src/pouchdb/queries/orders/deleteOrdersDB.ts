import { deleteDocs } from '../../queries'

export async function deleteOrdersDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('orders', ids, true)
  return { rows: ids.map((id) => ({ id })) }
}
