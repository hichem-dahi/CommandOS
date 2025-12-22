import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertStockMovementsDB(
  stockMovements: (TablesInsert<'stock_movements'> & {
    _synced?: boolean
  })[]
) {
  if (!stockMovements?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const movementsWithDefaults = stockMovements.map((movement) => ({
    ...movement,
    updated_at: movement.updated_at || now,
    _synced: movement._synced ?? false,
    _deleted: movement._deleted ?? false
  }))

  const result = await upsertDocs('stock_movements', movementsWithDefaults)

  return {
    rows: result
  }
}

