import { deleteDocs } from '../../queries'

export async function softDeleteStockMovementsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('stock_movements', ids, false)
  return { rows: ids.map((id) => ({ id })) }
}

