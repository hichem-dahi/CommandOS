import { reactive, ref } from 'vue'
import { useLiveQueryCustom } from '@/composables/pouchdb/useLiveQuery'
import { queryDocs, getDoc, getAllDocs } from '@/pouchdb/queries'

import self from '@/composables/localStore/useSelf'

import type { Tables } from '@/types/database.types'
import type { ProductData } from '../products/useGetProductsDb'
import type { DocumentType, OrderStatus } from '@/models/models'

export interface OrderData extends Tables<'orders'> {
  individual?: Tables<'individuals'>
  client?: Tables<'organizations'>
  payments?: Tables<'payments'>[]
  order_lines?: OrderlineData[]
  delivery?: Tables<'deliveries'>
}

export interface OrderlineData extends Tables<'order_lines'> {
  product: ProductData
}

export function useOrdersQuery() {
  const params = reactive({
    order_id: null as string | null,
    client_id: null as string | null,
    individual_id: null as string | null,
    doc_type: null as DocumentType | null,
    date_gte: null as string | null,
    date_lte: null as string | null,
    type: null as 'order' | 'sale' | null,
    status: null as OrderStatus | null
  })

  const isReady = ref(true) // Always ready for PouchDB

  const queryFn = async (): Promise<OrderData[]> => {
    const store_id = self.value.current_store?.id
    
    // Build selector for orders (no org_id filter since organizations are removed)
    const selector: any = {
      deleted: { $ne: true }
    }

    // Filter by store_id if available
    if (store_id) {
      selector.store_id = store_id
    }

    if (params.order_id) {
      selector.id = params.order_id
    }
    if (params.individual_id) {
      selector.individual_id = params.individual_id
    }
    if (params.client_id) {
      selector.client_id = params.client_id
    }
    if (params.doc_type !== null && params.doc_type !== undefined) {
      selector.document_type = params.doc_type
    }
    if (params.date_gte) {
      selector.date = { ...selector.date, $gte: params.date_gte }
    }
    if (params.date_lte) {
      selector.date = { ...selector.date, $lte: params.date_lte }
    }
    if (params.type) {
      selector.type = params.type
    }
    if (params.status !== null && params.status !== undefined) {
      selector.status = params.status
    }

    // Get orders
    const orders = await queryDocs('orders', {
      selector,
      sort: [{ date: 'desc' }]
    })

    // Get all related IDs
    const individualIds = [...new Set(orders.map((o) => o.individual_id).filter(Boolean))]
    const clientIds = [...new Set(orders.map((o) => o.client_id).filter(Boolean))]
    const deliveryIds = [...new Set(orders.map((o) => o.delivery_id).filter(Boolean))]
    const orderIds = orders.map((o) => o.id)

    // Fetch related data in parallel
    const [individuals, clients, deliveries, orderLines, payments] = await Promise.all([
      // Individuals
      individualIds.length > 0
        ? Promise.all(individualIds.map((id) => getDoc('individuals', id!))).then((results) =>
            results.filter((r): r is Tables<'individuals'> => r !== null)
          )
        : Promise.resolve([]),
      // Clients (organizations)
      clientIds.length > 0
        ? Promise.all(clientIds.map((id) => getDoc('organizations', id!))).then((results) =>
            results.filter((r): r is Tables<'organizations'> => r !== null)
          )
        : Promise.resolve([]),
      // Deliveries
      deliveryIds.length > 0
        ? Promise.all(deliveryIds.map((id) => getDoc('deliveries', id!))).then((results) =>
            results.filter((r): r is Tables<'deliveries'> => r !== null)
          )
        : Promise.resolve([]),
      // Order lines
      orderIds.length > 0
        ? queryDocs('order_lines', {
            selector: {
              order_id: { $in: orderIds },
              deleted: { $ne: true }
            } as any
          })
        : Promise.resolve([]),
      // Payments
      orderIds.length > 0
        ? queryDocs('payments', {
            selector: {
              order_id: { $in: orderIds },
              deleted: { $ne: true }
            } as any
          })
        : Promise.resolve([])
    ])

    // Create maps for quick lookup
    const individualsMap = new Map(individuals.map((i) => [i.id, i]))
    const clientsMap = new Map(clients.map((c) => [c.id, c]))
    const deliveriesMap = new Map(deliveries.map((d) => [d.id, d]))
    const orderLinesMap = new Map<string, Tables<'order_lines'>[]>()
    const paymentsMap = new Map<string, Tables<'payments'>[]>()

    orderLines.forEach((ol) => {
      if (!orderLinesMap.has(ol.order_id)) {
        orderLinesMap.set(ol.order_id, [])
      }
      orderLinesMap.get(ol.order_id)!.push(ol)
    })

    payments.forEach((p) => {
      if (!paymentsMap.has(p.order_id)) {
        paymentsMap.set(p.order_id, [])
      }
      paymentsMap.get(p.order_id)!.push(p)
    })

    // Get products for order lines
    const productIds = [...new Set(orderLines.map((ol) => ol.product_id))]
    const products = await Promise.all(
      productIds.map((id) => getDoc('products', id))
    ).then((results) => results.filter((r): r is Tables<'products'> => r !== null))

    // Get product quantities
    const quantities = await queryDocs('products_qty', {
      selector: {
        id: { $in: productIds },
        deleted: { $ne: true }
      } as any
    })

    const productsMap = new Map(products.map((p) => [p.id, p]))
    const quantitiesMap = new Map(quantities.map((pq) => [pq.id, pq.qty]))

    // Build order lines with products
    const orderLinesWithProducts = new Map<string, OrderlineData[]>()
    orderLines.forEach((ol) => {
      const product = productsMap.get(ol.product_id)
      if (product) {
        const productData: ProductData = {
          ...product,
          qty: quantitiesMap.get(product.id) ?? 0,
          category: null // Would need to fetch categories if needed
        }

        if (!orderLinesWithProducts.has(ol.order_id)) {
          orderLinesWithProducts.set(ol.order_id, [])
        }
        orderLinesWithProducts.get(ol.order_id)!.push({
          ...ol,
          product: productData
        })
      }
    })

    // Combine everything
    return orders.map((order) => ({
      ...order,
      individual: order.individual_id ? individualsMap.get(order.individual_id) : undefined,
      client: order.client_id ? clientsMap.get(order.client_id) : undefined,
      payments: paymentsMap.get(order.id) || [],
      order_lines: orderLinesWithProducts.get(order.id) || [],
      delivery: order.delivery_id ? deliveriesMap.get(order.delivery_id) : undefined
    })) as OrderData[]
  }

  return { q: useLiveQueryCustom<OrderData>(queryFn), params, isReady }
}
