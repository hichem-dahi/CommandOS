import { deleteDocs } from '../../queries'

export async function deletePaymentsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('payments', ids, true)
  return { rows: ids.map((id) => ({ id })) }
}
