import { deleteDocs } from '../queries'

type TablesName =
  | 'deliveries'
  | 'individuals'
  | 'products_categories'
  | 'products'
  | 'orders'
  | 'order_lines'
  | 'payments'
  | 'stock_movements'
  | 'products_qty'
  | 'notifications'
  | 'users'

/**
 * Generic soft delete function
 */
export async function softDeleteDB(tableName: TablesName, ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }
  await deleteDocs(tableName, ids, false)
  return {
    rows: ids.map((id) => ({ id }))
  }
}

/**
 * Generic hard delete function
 */
export async function deleteDB(tableName: TablesName, ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }
  await deleteDocs(tableName, ids, true)
  return {
    rows: ids.map((id) => ({ id }))
  }
}

