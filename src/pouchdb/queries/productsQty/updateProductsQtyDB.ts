import { queryDocs, upsertDocs, getDoc } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

/**
 * Updates product quantities based on stock movements
 * This replaces the SQL function adjust_product_qte
 */
export async function updateProductsQtyDB(stockMovementsIds: string[]) {
  if (stockMovementsIds.length === 0) {
    return { rows: [] }
  }

  // Get stock movements
  const stockMovements = await queryDocs('stock_movements', {
    selector: {
      id: { $in: stockMovementsIds },
      _deleted: { $ne: true }
    } as any
  })

  // Group by product_id and sum qte_change
  const productQtyChanges = new Map<string, number>()
  stockMovements.forEach((movement) => {
    const current = productQtyChanges.get(movement.product_id) || 0
    productQtyChanges.set(movement.product_id, current + movement.qte_change)
  })

  // Get existing product quantities
  const productIds = Array.from(productQtyChanges.keys())
  const existingQuantities = await Promise.all(
    productIds.map((id) => getDoc('products_qty', id))
  )

  // Update quantities
  const updates: TablesInsert<'products_qty'>[] = []
  const now = new Date().toISOString()

  for (const productId of productIds) {
    const existing = existingQuantities.find((q) => q?.id === productId)
    const change = productQtyChanges.get(productId) || 0

    if (existing) {
      // Update existing quantity
      updates.push({
        id: productId,
        org_id: existing.org_id,
        qty: existing.qty + change,
        updated_at: now,
        _synced: false,
        _deleted: false
      })
    } else {
      // Create new quantity entry (shouldn't happen, but handle it)
      // We need org_id from a stock movement
      const movement = stockMovements.find((m) => m.product_id === productId)
      if (movement) {
        updates.push({
          id: productId,
          org_id: movement.org_id,
          qty: change,
          updated_at: now,
          _synced: false,
          _deleted: false
        })
      }
    }
  }

  if (updates.length > 0) {
    const result = await upsertDocs('products_qty', updates)
    return { rows: result }
  }

  return { rows: [] }
}
