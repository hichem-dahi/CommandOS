import { softDeleteDB } from '../_helpers'

export async function softDeleteStockMovementsDB(ids: string[]) {
  return softDeleteDB('stock_movements', ids)
}

