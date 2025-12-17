import { ref, computed } from 'vue'
import { useLiveQuery } from '@electric-sql/pglite-vue'

import self from '@/composables/localStore/useSelf'

import type { Tables } from '@/types/database.types'

export interface StockMovementData extends Tables<'stock_movements'> {
  product_name?: string
  order_index?: number
}

export function useStockMovementsQuery(product_id?: string) {
  const org_id = self.value.current_org?.id
  const productIdRef = ref<string | null>(product_id || null)

  const query = computed(
    () => `
      SELECT 
        sm.*,
        p.name AS product_name,
        o.index AS order_index
      FROM public.stock_movements sm
      LEFT JOIN public.products p ON sm.product_id = p.id
      LEFT JOIN public.orders o ON sm.order_id = o.id
      WHERE sm.org_id = $1
      ${productIdRef.value ? 'AND sm.product_id = $2' : ''}
      AND sm._deleted = false
      ORDER BY sm.date DESC;
    `
  )

  const params = computed(() => (productIdRef.value ? [org_id, productIdRef.value] : [org_id]))

  return {
    q: useLiveQuery<StockMovementData>(query, params),
    product_id: productIdRef
  }
}

