import { deleteDocs } from '../../queries'

export async function deleteProductsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('products', ids, true)
  return { rows: ids.map((id) => ({ id })) }
}
