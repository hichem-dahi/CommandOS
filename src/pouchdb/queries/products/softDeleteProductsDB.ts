import { deleteDocs } from '../../queries'

export async function softDeleteProductsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('products', ids, false)
  return { rows: ids.map((id) => ({ id })) }
}
