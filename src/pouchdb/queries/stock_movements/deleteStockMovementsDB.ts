import { deleteDocs } from '../../queries'

export async function deleteStockMovementsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('stock_movements', ids, true)
  return { rows: ids.map((id) => ({ id })) }
}

