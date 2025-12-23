import { ref, computed } from 'vue'
import { useLiveQueryCustom } from '@/composables/pouchdb/useLiveQuery'
import { queryDocs } from '@/pouchdb/queries'

import self from '@/composables/localStore/useSelf'

import type { Tables } from '@/types/database.types'

export interface ProductData extends Tables<'products'> {
  qty: number
  category: string | null
}

export function useProductsQuery() {
  const product_id = ref<string | null>(null)

  const queryFn = async (): Promise<ProductData[]> => {
    const warehouse_id = self.value.current_warehouse?.id
    if (!warehouse_id) return []
    
    // Get products filtered by warehouse
    const selector: any = {
      warehouse_id: warehouse_id,
      _deleted: { $ne: true }
    }
    if (product_id.value) {
      selector.id = product_id.value
    }
    const products = await queryDocs('products', {
      selector
    })

    // Get product quantities filtered by store
    const store_id = self.value.current_store?.id
    const productQtyMap = new Map<string, number>()
    if (store_id) {
      const quantities = await queryDocs('products_qty', {
        selector: {
          store_id: store_id,
          _deleted: { $ne: true }
        } as any
      })
      quantities.forEach((pq: any) => {
        // In products_qty, the 'id' field IS the product_id (foreign key)
        const productId = pq.id
        if (productId && pq.qty !== undefined) {
          productQtyMap.set(productId, pq.qty)
        }
      })
    }

    // Get categories filtered by warehouse
    const categoryMap = new Map<string, string>()
    const categories = await queryDocs('products_categories', {
      selector: {
        warehouse_id: warehouse_id,
        _deleted: { $ne: true }
      } as any
    })
    categories.forEach((cat) => {
      categoryMap.set(cat.id, cat.name)
    })

    // Combine data
    return products.map((product) => ({
      ...product,
      // Use store quantity if available, otherwise fallback to init_qty from products table
      qty: productQtyMap.get(product.id) ?? (product.init_qty ?? 0),
      category: product.category_id ? categoryMap.get(product.category_id) ?? null : null
    })) as ProductData[]
  }

  return {
    q: useLiveQueryCustom<ProductData>(queryFn),
    product_id
  }
}
