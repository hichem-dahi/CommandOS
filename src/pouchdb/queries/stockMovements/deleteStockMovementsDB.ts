import { deleteDB } from '../_helpers'

export async function deleteStockMovementsDB(ids: string[]) {
  return deleteDB('stock_movements', ids)
}

