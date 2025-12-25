import { computed, ref, watch } from 'vue'
import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'
import { useSoftDeleteOrdersDb } from '@/composables/db/orders/useSoftDeleteOrdersDb'
import { useUpdateProductsQtyDb } from '@/composables/db/products/useUpdateProductsQtyDb'
import { useProductsQuery } from '@/composables/db/products/useGetProductsDb'
import { OrderStatus, DocumentType } from '@/models/models'
import self from '@/composables/localStore/useSelf'
import { processStockMovementsForOrder } from '@/composables/useStockManage'
import { useUpsertDeliveriesDb } from '@/composables/db/deliveries/useUpsertDeliveriesDb'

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
  date?: string // Optional date, defaults to current date if not provided
  client_id?: string | null
  individual_id?: string | null
  document_type?: DocumentType // Document type: Invoice, Voucher, Proforma, etc.
  notes?: string // Optional notes/comments for the order
  tva?: number // Tax amount (VAT/TVA)
  status?: OrderStatus // Order status (Pending, Confirmed, Cancelled)
  shipping_cost?: number // Shipping cost
  delivery_address?: string // Delivery address
  delivery_city?: string // Delivery city
  delivery_postal_code?: string // Delivery postal code
  delivery_country?: string // Delivery country
  delivery_notes?: string // Delivery notes
}

/**
 * Unified service for all order/sale CRUD operations
 * Handles order creation, updates, deletion, and orderline management
 */
export function useOrderService() {
  const upsertOrdersDb = useUpsertDataDb<Record<string, any>>('orders')
  const upsertOrderlinesDb = useUpsertDataDb<Record<string, any>>('order_lines')
  const upsertStockMovementsDb = useUpsertDataDb<Record<string, any>>('stock_movements')
  const upsertNotificationsDb = useUpsertDataDb<Record<string, any>>('notifications')
  const upsertDeliveriesDb = useUpsertDeliveriesDb()
  const updateProductsQtyDb = useUpdateProductsQtyDb()
  const softDeleteOrdersDb = useSoftDeleteOrdersDb()
  const { q: productsQuery } = useProductsQuery()

  const isCreatingSale = ref(false)
  const currentSaleData = ref<CreateSaleData | null>(null)

  /**
   * Create a sale with orderlines
   * Automatically creates the order and associated orderlines
   */
  async function createSale(saleData: CreateSaleData) {
    if (isCreatingSale.value) {
      console.warn('Sale creation already in progress')
      return
    }

    // Validation
    if (!saleData.lines || saleData.lines.length === 0) {
      console.error('Cannot create sale: No items in cart')
      alert('Please add at least one product before submitting the sale.')
      return
    }

    const store_id = self.value.current_store?.id
    const user_id = self.value.current_user?.id

    if (!store_id) {
      console.error('Cannot create sale: No store selected')
      alert('Please select a store before creating a sale.')
      return
    }

    if (!user_id) {
      console.error('Cannot create sale: No user logged in')
      alert('Please log in before creating a sale.')
      return
    }

    isCreatingSale.value = true
    currentSaleData.value = saleData

    // Create delivery record if shipping info provided
    let deliveryId: string | null = null
    if (saleData.shipping_cost || saleData.delivery_address) {
      const deliveryForm: Record<string, any> = {
        store_id: store_id,
        address: saleData.delivery_address || null,
        city: saleData.delivery_city || null,
        postal_code: saleData.delivery_postal_code || null,
        country: saleData.delivery_country || null,
        notes: saleData.delivery_notes || null,
        cost: saleData.shipping_cost || 0,
        status: 'pending',
        _synced: false
      } as any

      upsertDeliveriesDb.form.value = [deliveryForm]
      await upsertDeliveriesDb.execute()
      const createdDelivery = upsertDeliveriesDb.data.value?.[0]
      if (createdDelivery) {
        deliveryId = createdDelivery.id
      }
    }

    // Determine order status (Pending for drafts, Confirmed for regular sales)
    const orderStatus = saleData.status || OrderStatus.Confirmed

    // Create the order
    const orderForm: Record<string, any> = {
      store_id: store_id,
      user_id: user_id,
      date: saleData.date || new Date().toISOString(),
      document_type: saleData.document_type || DocumentType.Voucher,
      status: orderStatus,
      payment_method: saleData.payment_method || 'cash',
      type: 'sale',
      paid_price: saleData.paid ?? (orderStatus === OrderStatus.Confirmed ? saleData.total : 0),
      total_price: saleData.total + (saleData.shipping_cost || 0), // Include shipping in total
      tva: saleData.tva || 0,
      ttc: saleData.total + (saleData.shipping_cost || 0), // Total with tax and shipping
      reduction: saleData.reduction || 0,
      client_id: saleData.client_id || null,
      delivery_id: deliveryId,
      individual_id: saleData.individual_id || null,
      index: null,
      doc_index: null,
      notes: saleData.notes || null,
      shipping_cost: saleData.shipping_cost || 0,
      _synced: false
    } as any

    console.log('Creating order:', orderForm)
    upsertOrdersDb.execute([orderForm])
  }

  // Handle order creation errors
  watch(
    () => upsertOrdersDb.error.value,
    (error) => {
      if (error && isCreatingSale.value) {
        console.error('Failed to create order:', error)
        isCreatingSale.value = false
        currentSaleData.value = null
        alert('Failed to create order. Please try again.')
      }
    }
  )

  // Handle successful order creation
  upsertOrdersDb.onSuccess((orders) => {
    console.log('Order created successfully:', orders)

    if (!orders || orders.length === 0 || !currentSaleData.value) {
      console.error('Order creation failed: No order returned')
      isCreatingSale.value = false
      currentSaleData.value = null
      alert('Failed to create order. Please try again.')
      return
    }

    const order = orders[0]
    const orderId = order.id

    if (!orderId) {
      console.error('Order creation failed: No order ID')
      isCreatingSale.value = false
      currentSaleData.value = null
      alert('Failed to create order. Please try again.')
      return
    }

    // Create orderlines
    const store_id = self.value.current_store?.id
    if (!store_id) {
      console.error('Cannot create orderlines: No store selected')
      isCreatingSale.value = false
      currentSaleData.value = null
      alert('Error: Store context lost. Please try again.')
      return
    }

    const orderlinesData: Record<string, any>[] = currentSaleData.value.lines.map(
      (line) => ({
        order_id: orderId,
        store_id: store_id,
        product_id: line.product_id,
        qte: line.qte,
        unit_price: line.unit_price,
        unit_cost_price: line.unit_cost_price || null,
        total_price: line.total_price,
        _synced: false
      } as any)
    )

    console.log('Creating orderlines:', orderlinesData)
    upsertOrderlinesDb.execute(orderlinesData)
  })

  // Handle orderline creation errors
  watch(
    () => upsertOrderlinesDb.error.value,
    (error) => {
      if (error && isCreatingSale.value) {
        console.error('Failed to create orderlines:', error)
        isCreatingSale.value = false
        currentSaleData.value = null
        alert('Failed to create order lines. Please try again.')
      }
    }
  )

  // Handle successful orderlines creation
  upsertOrderlinesDb.onSuccess((orderlines) => {
    console.log('Orderlines created successfully!')

    const order = upsertOrdersDb.data.value?.[0]

    if (order && orderlines) {
      // Only create stock movements for Confirmed orders (not Pending drafts)
      if (order.status === OrderStatus.Confirmed) {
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
        } as any))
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
          url: `/order/${order.id}`,
          _synced: false
        } as any
      ])
      } else {
        // For Pending orders, just mark as complete without stock deduction
        console.log('Draft order created (Pending status) - stock will be deducted on confirmation')
      }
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

  /**
   * Confirm a pending order (change status from Pending to Confirmed)
   * This will deduct stock and finalize the order
   */
  async function confirmOrder(orderId: string) {
    // Get the order from database
    const { getDoc, queryDocs } = await import('@/pouchdb/queries')
    const orderDoc = await getDoc('orders', orderId)
    
    if (!orderDoc) {
      alert('Order not found')
      return { success: false, error: 'Order not found' }
    }
    
    if (orderDoc.status !== OrderStatus.Pending) {
      alert('Order is not in Pending status')
      return { success: false, error: 'Order is not in Pending status' }
    }
    
    // Update order status to Confirmed
    const updatedOrder = {
      ...orderDoc,
      status: OrderStatus.Confirmed,
      paid_price: orderDoc.paid_price || orderDoc.total_price,
      _synced: false
    }
    
    upsertOrdersDb.execute([updatedOrder])
    
    // Get order lines and process stock movements
    const orderLines = await queryDocs('order_lines', {
      selector: {
        order_id: orderId,
        deleted: { $ne: true }
      } as any
    })
    
    if (orderLines && orderLines.length > 0) {
      const stockMovements = processStockMovementsForOrder(
        {
          id: orderId,
          order_lines: orderLines
        },
        'deduct'
      )
      
      upsertStockMovementsDb.execute(
        stockMovements.map((s) => ({
          ...s,
          _synced: false
        } as any))
      )
    }
    
    return { success: true }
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
        upsertOrdersDb.isSuccess.value &&
        upsertOrderlinesDb.isSuccess.value &&
        upsertStockMovementsDb.isSuccess.value &&
        updateProductsQtyDb.isSuccess.value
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
    confirmOrder,

    // Direct access to underlying composables if needed
    upsertOrdersDb,
    upsertOrderlinesDb,
    upsertStockMovementsDb,
    updateProductsQtyDb,
    softDeleteOrdersDb,
    upsertNotificationsDb
  }
}
