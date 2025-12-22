import { deleteDocs } from '../../queries'

export async function deleteProductsQtyDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('products_qty', ids, true)
  return { rows: ids.map((id) => ({ id })) }
}
