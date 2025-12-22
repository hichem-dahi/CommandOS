import { deleteDocs } from '../../queries'

export async function deleteOrderlinesDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('order_lines', ids, true)
  return { rows: ids.map((id) => ({ id })) }
}
