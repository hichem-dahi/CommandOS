# Invoice/Order Sales System - New Architecture

## Overview

This document outlines the refactored architecture for the invoice/order-based sales system, fixing all critical issues and aligning with the warehouse-store architecture.

## Core Principles

1. **Store and User Context**: All orders must have `store_id` and `user_id`
2. **Type Safety**: Use proper TypeScript types, avoid string/number mixing
3. **Error Handling**: Comprehensive validation and user feedback
4. **Data Consistency**: Single source of truth for calculations
5. **Stock Awareness**: Real-time stock checking and display

## Data Flow

```
┌─────────────────────────────────────────────────────────┐
│              CreateSalesPage.vue                          │
│  - Customer selection                                     │
│  - Product search & selection                             │
│  - Cart management                                        │
│  - Form validation                                        │
└──────────────────────┬────────────────────────────────────┘
                       │
                       ↓
┌─────────────────────────────────────────────────────────┐
│         useOrderService.createSale()                    │
│  1. Validate context (store_id, user_id)               │
│  2. Validate stock availability                         │
│  3. Create order with store_id + user_id                │
│  4. Create order lines with store_id                    │
│  5. Create stock movements                               │
│  6. Update product quantities                           │
└──────────────────────┬────────────────────────────────────┘
                       │
                       ↓
┌─────────────────────────────────────────────────────────┐
│              Database (PouchDB)                          │
│  - orders (store_id, user_id, individual_id)            │
│  - order_lines (store_id, order_id, product_id)         │
│  - stock_movements (store_id, order_id)                 │
│  - products_qty (store_id, product_id)                  │
└─────────────────────────────────────────────────────────┘
```

## Component Structure

### 1. CreateSalesPage.vue
**Responsibilities**:
- Customer selection/creation
- Product search and selection
- Cart management
- Form validation
- UI state management

**Data Model**:
```typescript
interface SelectedProduct {
  id: string
  product: string // Product name
  code: string
  stock: number // Real stock from products_qty
  cost: number // Unit price
  discount: number // Discount amount (0 if not used)
  tax: number // Tax amount (0 if not used)
  quantity: number
  subTotal: number // Calculated: (cost * quantity) - discount + tax
}
```

### 2. useOrderService.ts
**Responsibilities**:
- Order creation with validation
- Order line creation
- Stock movement creation
- Error handling
- Success/error state management

**Key Functions**:
```typescript
function createSale(saleData: CreateSaleData): Promise<void>
  - Validates store_id and user_id exist
  - Validates stock availability
  - Creates order with all required fields
  - Creates order lines with store_id
  - Creates stock movements
  - Updates product quantities
  - Handles errors gracefully
```

### 3. SelectedProducts.vue
**Responsibilities**:
- Display selected products table
- Quantity adjustment
- Product removal
- Display calculated totals

### 4. SubmitPurchase.vue
**Responsibilities**:
- Display order summary
- Tax, discount, shipping display (if implemented)
- Grand total display
- Submit button with loading state

## Data Types

### Order Creation
```typescript
interface CreateSaleData {
  lines: OrderLineItem[]
  total: number
  paid?: number
  reduction?: number
  payment_method?: string
  date?: string
  individual_id?: string | null
  client_id?: string | null
}

interface OrderLineItem {
  product_id: string
  qte: number
  unit_price: number
  total_price: number
  unit_cost_price?: number | null
  discount?: number // Optional discount per line
  tax?: number // Optional tax per line
}
```

### Order (Database)
```typescript
interface Order {
  id: string
  store_id: string // REQUIRED
  user_id: string // REQUIRED
  individual_id?: string | null
  client_id?: string | null
  date: string
  document_type: DocumentType
  status: OrderStatus
  payment_method: string
  type: 'sale' | 'order'
  paid_price: number
  total_price: number
  tva: number
  ttc: number
  reduction: number
  delivery_id?: string | null
  index?: number | null
  doc_index?: number | null
  _synced: boolean
  _deleted: boolean
  updated_at: string
}
```

### Order Line (Database)
```typescript
interface OrderLine {
  id: string
  order_id: string
  store_id: string // REQUIRED
  product_id: string
  qte: number
  unit_price: number
  total_price: number
  unit_cost_price?: number | null
  _synced: boolean
  _deleted: boolean
  updated_at: string
}
```

## Validation Rules

### Pre-Creation Validation
1. ✅ `store_id` must exist (`current_store?.id`)
2. ✅ `user_id` must exist (`current_user?.id`)
3. ✅ At least one product in cart
4. ✅ Customer selected (individual_id or client_id)
5. ✅ Stock availability check (optional but recommended)
6. ✅ All product IDs valid

### Stock Validation (Optional)
```typescript
async function validateStock(lines: OrderLineItem[]): Promise<ValidationResult> {
  // Check each product has sufficient stock
  // Return errors for products with insufficient stock
}
```

## Error Handling

### Error Types
```typescript
enum OrderCreationError {
  NO_STORE = 'No store selected',
  NO_USER = 'No user logged in',
  NO_PRODUCTS = 'No products in cart',
  NO_CUSTOMER = 'No customer selected',
  INSUFFICIENT_STOCK = 'Insufficient stock for product',
  INVALID_PRODUCT = 'Invalid product ID',
  DATABASE_ERROR = 'Database operation failed'
}
```

### Error Display
- Show user-friendly error messages
- Highlight invalid fields
- Prevent submission on errors
- Log errors to console for debugging

## Success Flow

1. User fills form and clicks "Submit Sales"
2. Validation runs
3. If valid:
   - Show loading state
   - Create order
   - Create order lines
   - Create stock movements
   - Update product quantities
   - Show success message
   - Clear cart
   - Reset form
4. If invalid:
   - Show error messages
   - Keep form data
   - Allow user to fix errors

## Stock Display Implementation

### Get Stock for Product
```typescript
async function getProductStock(productId: string): Promise<number> {
  const store_id = self.value.current_store?.id
  if (!store_id) return 0
  
  const quantities = await queryDocs('products_qty', {
    selector: {
      product_id: productId,
      store_id: store_id,
      deleted: { $ne: true }
    }
  })
  
  return quantities[0]?.qty || 0
}
```

### Display in UI
- Show stock in SelectedProducts table
- Highlight low stock (e.g., < 10)
- Warn if quantity > stock
- Disable submit if insufficient stock

## Discount/Tax Implementation (Future)

### Option 1: Remove UI
- Remove discount/tax columns from SelectedProducts
- Remove from SubmitPurchase
- Simplify data model

### Option 2: Implement Functionality
- Add discount input per product
- Add tax calculation
- Update calculations
- Store in order lines

**Recommendation**: Start with Option 1, add Option 2 later if needed.

## Migration Steps

1. ✅ Fix `useOrderService.createSale()` to include `store_id` and `user_id`
2. ✅ Fix order line creation to include `store_id`
3. ✅ Remove `org_id` placeholders
4. ✅ Fix data types in CreateSalesPage
5. ✅ Add validation
6. ✅ Add error handling
7. ✅ Implement stock display
8. ✅ Test end-to-end flow

## Testing Checklist

- [ ] Create sale with customer selected
- [ ] Create sale without customer (should fail)
- [ ] Create sale without store (should fail)
- [ ] Create sale without user (should fail)
- [ ] Create sale with multiple products
- [ ] Verify order has store_id and user_id
- [ ] Verify order lines have store_id
- [ ] Verify stock movements created
- [ ] Verify product quantities updated
- [ ] Verify order appears in SalesList
- [ ] Test error handling
- [ ] Test stock display
- [ ] Test with insufficient stock (if implemented)

