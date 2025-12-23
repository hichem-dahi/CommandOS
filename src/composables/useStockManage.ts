import self from './localStore/useSelf'

// Define the minimal OrderData type
type OrderData = {
  id: string
  order_lines: Record<string, any>[]
}

export function processStockMovementsForOrder(order: OrderData, operation: 'deduct' | 'restore') {
  const stockMovements: Record<string, any>[] = []

  order.order_lines.forEach((orderLine) => {
    const qteChange = operation === 'deduct' ? -orderLine.qte : orderLine.qte
    stockMovements.push(createStockMovement(orderLine.product_id, qteChange, order.id))
  })

  return stockMovements
}

// Adjust the stock quantity of a product by a given amount
export function updateProductStock(
  product_id: string,
  adjustment: number
): Record<string, any> {
  return createStockMovement(product_id, adjustment)
}

// Create a stock movement entry for tracking changes in stock
export function createStockMovement(
  product_id: string,
  qte_change: number,
  order_id?: string
): Record<string, any> {
  const store_id = self.value.current_store?.id

  return {
    product_id,
    qte_change,
    store_id: store_id || '',
    date: new Date().toISOString(),
    order_id
  }
}
