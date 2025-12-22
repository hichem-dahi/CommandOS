import { softDeleteDB } from '../_helpers'

export async function softDeleteProductsQtyDB(ids: string[]) {
  return softDeleteDB('products_qty', ids)
}

