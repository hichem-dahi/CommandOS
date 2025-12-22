import { deleteDocs } from '../../queries'

export async function softDeleteOrderlinesDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('order_lines', ids, false)
  return { rows: ids.map((id) => ({ id })) }
}
