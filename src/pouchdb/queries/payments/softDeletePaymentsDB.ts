import { deleteDocs } from '../../queries'

export async function softDeletePaymentsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('payments', ids, false)
  return { rows: ids.map((id) => ({ id })) }
}
