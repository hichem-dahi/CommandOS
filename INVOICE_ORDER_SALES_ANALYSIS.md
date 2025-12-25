# Invoice/Order Sales System - Deep Analysis

## Executive Summary

The invoice/order-based sales system (`CreateSalesPage.vue` and `SalesList.vue`) has **critical architectural issues** that prevent it from working correctly with the warehouse-store architecture. The system is missing required fields (`store_id`, `user_id`), contains legacy code (`org_id` placeholders), and has data inconsistencies.

## Critical Issues

### 1. **Missing `store_id` and `user_id` in Order Creation** ⚠️ CRITICAL

**Location**: `src/composables/services/useOrderService.ts:64-82`

**Problem**: Orders are created without `store_id` and `user_id`, which are required by the warehouse-store architecture.

**Current Code**:
```typescript
const orderForm: Record<string, any> = {
  org_id: '', // Placeholder - will be removed in future migration
  date: saleData.date || new Date().toISOString(),
  // ... missing store_id and user_id
}
```

**Impact**: 
- Orders cannot be properly filtered by store
- Cannot track which user made the sale
- Breaks multi-store functionality
- Queries in `useGetOrdersDb.ts` filter by `store_id`, so orders without it may not appear correctly

**Expected**:
```typescript
const orderForm = {
  store_id: self.value.current_store?.id,
  user_id: self.value.current_user?.id,
  // ... other fields
}
```

---

### 2. **Missing `store_id` in Order Lines** ⚠️ CRITICAL

**Location**: `src/composables/services/useOrderService.ts:108-119`

**Problem**: Order lines are created without `store_id`.

**Current Code**:
```typescript
const orderlinesData = currentSaleData.value.lines.map((line) => ({
  order_id: orderId,
  org_id: '', // Placeholder
  product_id: line.product_id,
  // ... missing store_id
}))
```

**Impact**: Order lines cannot be properly associated with stores, breaking inventory tracking.

---

### 3. **Legacy `org_id` Placeholders** ⚠️ HIGH

**Location**: Multiple places in `useOrderService.ts`

**Problem**: Code still uses `org_id: ''` as placeholders instead of removing them entirely.

**Impact**: 
- Confusing code
- Potential for bugs if code expects `org_id` to exist
- Not aligned with warehouse-store architecture

---

### 4. **Data Type Inconsistencies** ⚠️ MEDIUM

**Location**: `src/pages/Sales/CreateSalesPage.vue`

**Problem**: 
- `SelectedProduct` interface uses strings for `cost`, `discount`, `tax`, `subTotal`
- Calculations mix strings and numbers
- Prone to type errors

**Current Code**:
```typescript
{
  cost: product.price.toFixed(2), // String
  discount: "00.00", // String
  tax: "00.00", // String
  subTotal: product.price.toFixed(2), // String
}
```

**Impact**: 
- Type confusion
- Potential calculation errors
- Harder to maintain

---

### 5. **Unused Discount/Tax Fields** ⚠️ MEDIUM

**Location**: `src/pages/Sales/CreateSalesPage.vue`, `src/components/Sales/CreateSales/SelectedProducts.vue`

**Problem**: 
- UI shows discount and tax columns
- Values are hardcoded to "00.00"
- Never used in calculations
- `SubmitPurchase.vue` shows hardcoded "0.00 DA" for tax and discount

**Impact**: 
- Misleading UI
- Dead code
- Cannot actually apply discounts or taxes

---

### 6. **Stock Display Not Implemented** ⚠️ MEDIUM

**Location**: `src/pages/Sales/CreateSalesPage.vue:297`

**Problem**: Stock is hardcoded to "0" with a TODO comment.

**Current Code**:
```typescript
stock: "0", // TODO: Get actual stock from product_qty
```

**Impact**: 
- Users cannot see available stock
- Risk of overselling
- Poor user experience

---

### 7. **No Error Handling** ⚠️ MEDIUM

**Location**: `src/composables/services/useOrderService.ts`

**Problem**: 
- No validation before creating orders
- No user feedback on errors
- Only console warnings
- Success state uses OR logic (could be true even if one operation failed)

**Impact**: 
- Silent failures
- Poor user experience
- Difficult to debug

---

### 8. **Inconsistent Success Tracking** ⚠️ LOW

**Location**: `src/composables/services/useOrderService.ts:223-230`

**Problem**: Success is computed with OR logic:
```typescript
isSuccess: computed(() =>
  upsertOrdersDb.isSuccess.value ||
  upsertOrderlinesDb.isSuccess.value ||
  // ... OR logic
)
```

**Impact**: Success could be true even if order creation failed but stock movements succeeded.

---

### 9. **Missing Validation** ⚠️ MEDIUM

**Location**: `src/pages/Sales/CreateSalesPage.vue:375-384`

**Problem**: 
- Only validates customer and products
- Does not validate `store_id` or `user_id` exist
- Does not validate stock availability

**Impact**: 
- Can create orders without proper context
- Can oversell products

---

## Architecture Comparison

### Current Architecture (Broken)
```
CreateSalesPage
  ↓
useOrderService.createSale()
  ↓
Order (missing store_id, user_id)
  ↓
Order Lines (missing store_id)
  ↓
Stock Movements (has store_id ✓)
```

### Expected Architecture (Warehouse-Store)
```
CreateSalesPage
  ↓
useOrderService.createSale()
  ↓
Order (has store_id ✓, user_id ✓)
  ↓
Order Lines (has store_id ✓)
  ↓
Stock Movements (has store_id ✓)
```

---

## Comparison with POS System

The POS system (`SimplePosContent.vue`) works correctly because:
1. It uses the same `useOrderService.createSale()` - but this is also broken
2. However, POS might work if it's used in a context where store_id/user_id are set elsewhere

**Note**: Both systems are affected by the same issues in `useOrderService`.

---

## Recommended Fixes

### Priority 1: Critical Fixes
1. ✅ Add `store_id` and `user_id` to order creation
2. ✅ Add `store_id` to order lines
3. ✅ Remove `org_id` placeholders
4. ✅ Add validation for required fields

### Priority 2: Data Consistency
5. ✅ Fix data types (use numbers instead of strings)
6. ✅ Implement stock display
7. ✅ Add proper error handling

### Priority 3: Feature Completion
8. ✅ Implement discount/tax functionality OR remove UI
9. ✅ Improve success/error tracking

---

## Proposed New Architecture

See `INVOICE_ORDER_SALES_ARCHITECTURE.md` for the complete refactored architecture.

