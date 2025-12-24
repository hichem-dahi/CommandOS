import { computed, ref } from 'vue'

import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'
import { useSoftDeleteOrdersDb } from '@/composables/db/orders/useSoftDeleteOrdersDb'
import { useUpdateProductsQtyDb } from '@/composables/db/products/useUpdateProductsQtyDb'
import { useProductsQuery } from '@/composables/db/products/useGetProductsDb'
import self from '@/composables/localStore/useSelf'
import { processStockMovementsForOrder } from '@/composables/useStockManage'

import { OrderStatus, DocumentType } from '@/models/models'
import type { Tables, TablesInsert } from '@/types/database.types'

export interface OrderLineItem {
  product_id: string
  qte: number
  unit_price: number
  total_price: number
  unit_cost_price?: number | null
}

export interface CreateSaleData {
  lines: OrderLineItem[]
  total: number
  paid?: number
  reduction?: number
  payment_method?: string
  client_id?: string | null
  individual_id?: string | null
  delivery_id?: string | null
  document_type?: DocumentType
}

/**
 * Unified service for all order/sale CRUD operations
 * Handles order creation, updates, deletion, and orderline management
 */
export function useOrderService() {
  const upsertOrdersDb = useUpsertDataDb<Tables<'orders'>>('orders')
  const upsertOrderlinesDb = useUpsertDataDb<Tables<'order_lines'>>('order_lines')
  const upsertStockMovementsDb = useUpsertDataDb<Tables<'stock_movements'>>('stock_movements')
  const upsertNotificationsDb = useUpsertDataDb<Tables<'notifications'>>('notifications')
  const updateProductsQtyDb = useUpdateProductsQtyDb()
  const softDeleteOrdersDb = useSoftDeleteOrdersDb()
  const { q: productsQuery } = useProductsQuery()

  const isCreatingSale = ref(false)
  const currentSaleData = ref<CreateSaleData | null>(null)

  /**
   * Create a sale with orderlines
   * Automatically creates the order and associated orderlines
   */
  function createSale(saleData: CreateSaleData) {
    if (isCreatingSale.value) {
      console.warn('Sale creation already in progress')
      return
    }

    if (!saleData.lines || saleData.lines.length === 0) {
      console.warn('No items in cart')
      return
    }

    isCreatingSale.value = true
    currentSaleData.value = saleData

    // Create the order
    const orderForm: TablesInsert<'orders'> = {
      org_id: self.value.current_org?.id || '',
      date: new Date().toISOString(),
      document_type: saleData.document_type || DocumentType.Voucher,
      status: OrderStatus.Confirmed,
      payment_method: saleData.payment_method || 'cash',
      type: 'sale',
      paid_price: saleData.paid ?? saleData.total,
      total_price: saleData.total,
      tva: 0,
      ttc: saleData.total,
      reduction: saleData.reduction || 0,
      client_id: saleData.client_id || null,
      delivery_id: saleData.delivery_id || null,
      individual_id: saleData.individual_id || null,
      index: null,
      doc_index: null,
      _synced: false
    }

    console.log('Creating order:', orderForm)
    upsertOrdersDb.execute([orderForm])
  }

  // Handle successful order creation
  upsertOrdersDb.onSuccess((orders) => {
    console.log('Order created successfully:', orders)

    if (!orders || orders.length === 0 || !currentSaleData.value) {
      isCreatingSale.value = false
      currentSaleData.value = null
      return
    }

    const order = orders[0]
    const orderId = order.id

    if (!orderId) {
      isCreatingSale.value = false
      currentSaleData.value = null
      return
    }

    // Create orderlines
    const orderlinesData: TablesInsert<'order_lines'>[] = currentSaleData.value.lines.map(
      (line) => ({
        order_id: orderId,
        org_id: self.value.current_org?.id || '',
        product_id: line.product_id,
        qte: line.qte,
        unit_price: line.unit_price,
        unit_cost_price: line.unit_cost_price || null,
        total_price: line.total_price,
        _synced: false
      })
    )

    console.log('Creating orderlines:', orderlinesData)
    upsertOrderlinesDb.execute(orderlinesData)
  })

  // Handle successful orderlines creation
  upsertOrderlinesDb.onSuccess((orderlines) => {
    console.log('Orderlines created successfully!')

    const order = upsertOrdersDb.data.value?.[0]

    if (order && orderlines) {
      // Create stock movements to deduct inventory
      const stockMovements = processStockMovementsForOrder(
        {
          id: order.id,
          order_lines: orderlines
        },
        'deduct'
      )

      console.log('Creating stock movements:', stockMovements)
      upsertStockMovementsDb.execute(
        stockMovements.map((s) => ({
          ...s,
          _synced: false
        }))
      )

      // Create notification
      const products = productsQuery.rows.value || []
      const body =
        orderlines
          .map((line) => {
            const product = products.find((p: any) => p.id === line.product_id)
            return product ? `${line.qte} ${product.name}` : `${line.qte} Unknown Product`
          })
          .join(', ') + ` — ${order.total_price} DA`

      upsertNotificationsDb.execute([
        {
          title: 'Vente réalisée',
          body,
          org_id: self.value.current_org?.id || '',
          url: `/order/${order.id}`,
          _synced: false
        }
      ])
    }

    isCreatingSale.value = false
    currentSaleData.value = null
  })

  // Handle successful stock movements creation - update product quantities
  upsertStockMovementsDb.onSuccess((stockMovements) => {
    console.log('Stock movements created, updating product quantities...')

    if (stockMovements && stockMovements.length > 0) {
      const ids = stockMovements.map((s) => s.id)
      updateProductsQtyDb.stockMovementsIds.value = ids
      updateProductsQtyDb.execute()
    }
  })

  /**
   * Soft delete an order by ID
   */
  async function deleteOrder(orderId: string) {
    softDeleteOrdersDb.ids.value = [orderId]
    await softDeleteOrdersDb.execute()

    return {
      success: softDeleteOrdersDb.isSuccess.value,
      error: softDeleteOrdersDb.error.value
    }
  }

  /**
   * Soft delete multiple orders
   */
  async function deleteOrders(orderIds: string[]) {
    softDeleteOrdersDb.ids.value = orderIds
    await softDeleteOrdersDb.execute()

    return {
      success: softDeleteOrdersDb.isSuccess.value,
      error: softDeleteOrdersDb.error.value
    }
  }

  return {
    // State
    isLoading: computed(
      () =>
        upsertOrdersDb.isLoading.value ||
        upsertOrderlinesDb.isLoading.value ||
        upsertStockMovementsDb.isLoading.value ||
        updateProductsQtyDb.isLoading.value ||
        softDeleteOrdersDb.isLoading.value ||
        upsertNotificationsDb.isLoading.value
    ),
    isCreatingSale,
    isSuccess: computed(
      () =>
        upsertOrdersDb.isSuccess.value ||
        upsertOrderlinesDb.isSuccess.value ||
        upsertStockMovementsDb.isSuccess.value ||
        updateProductsQtyDb.isSuccess.value ||
        softDeleteOrdersDb.isSuccess.value ||
        upsertNotificationsDb.isSuccess.value
    ),
    error: computed(
      () =>
        upsertOrdersDb.error.value ||
        upsertOrderlinesDb.error.value ||
        upsertStockMovementsDb.error.value ||
        updateProductsQtyDb.error.value ||
        softDeleteOrdersDb.error.value ||
        upsertNotificationsDb.error.value
    ),

    // Methods
    createSale,
    deleteOrder,
    deleteOrders,

    // Direct access to underlying composables if needed
    upsertOrdersDb,
    upsertOrderlinesDb,
    upsertStockMovementsDb,
    updateProductsQtyDb,
    softDeleteOrdersDb,
    upsertNotificationsDb
  }
}
