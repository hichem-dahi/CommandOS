import { ref } from 'vue'
import { useLiveQueryCustom } from '@/composables/pouchdb/useLiveQuery'
import { queryDocs, getDoc } from '@/pouchdb/queries'

import self from '@/composables/localStore/useSelf'

import type { Tables } from '@/types/database.types'

export interface StockMovementData extends Tables<'stock_movements'> {
  product_name?: string
  order_index?: number
}

export function useStockMovementsQuery(product_id?: string) {
  const store_id = self.value.current_store?.id
  const productIdRef = ref<string | null>(product_id || null)

  const queryFn = async (): Promise<StockMovementData[]> => {
    if (!store_id) {
      return []
    }

    // Get stock movements
    const selector: any = {
      store_id: store_id,
      deleted: { $ne: true }
    }
    if (productIdRef.value) {
      selector.product_id = productIdRef.value
    }

    const movements = await queryDocs('stock_movements', {
      selector,
      sort: [{ date: 'desc' }]
    })

    // Get products and orders for joins
    const productIds = [...new Set(movements.map((m) => m.product_id))]
    const orderIds = [...new Set(movements.map((m) => m.order_id).filter(Boolean))]

    const productsMap = new Map<string, Tables<'products'>>()
    const ordersMap = new Map<string, Tables<'orders'>>()

    // Fetch products
    for (const productId of productIds) {
      const product = await getDoc('products', productId)
      if (product) {
        productsMap.set(productId, product)
      }
    }

    // Fetch orders
    for (const orderId of orderIds) {
      const order = await getDoc('orders', orderId)
      if (order) {
        ordersMap.set(orderId, order)
      }
    }

    // Combine data
    return movements.map((movement) => ({
      ...movement,
      product_name: productsMap.get(movement.product_id)?.name,
      order_index: movement.order_id ? ordersMap.get(movement.order_id)?.index ?? undefined : undefined
    })) as StockMovementData[]
  }

  return {
    q: useLiveQueryCustom<StockMovementData>(queryFn),
    product_id: productIdRef
  }
}

