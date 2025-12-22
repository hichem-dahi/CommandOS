import { deleteDocs } from '../../queries'

export async function softDeleteOrdersDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  // Soft delete (default behavior of deleteDocs)
  await deleteDocs('orders', ids, false)

  // Return the deleted IDs for consistency with PGlite API
  return {
    rows: ids.map((id) => ({ id }))
  }
}

