# Sales System (Invoice/Order Style) - Deep Analysis

## Overview
This document analyzes the invoice/order-based sales system (`CreateSalesPage.vue`, `EditSalesPage.vue`, `SalesList.vue`) and identifies all broken functionality and legacy code issues.

## Critical Issues Found

### 1. EditSalesPage.vue - COMPLETELY BROKEN
**Status**: Non-functional template only

**Issues**:
- No route parameter handling (doesn't load order by ID)
- No data binding (all inputs are static)
- No order loading logic
- No product selection functionality
- Hardcoded customer options ("Jhon Victim", "Tony Stark")
- Hardcoded warehouse options
- No submit/update functionality
- `SelectedProducts` component receives no props
- `SubmitPurchase` has hardcoded `grandTotal="0"`
- No connection to `useOrderService` or any data layer

**Impact**: Users cannot edit sales. The page is essentially a static template.

---

### 2. CreateSalesPage.vue - Multiple Issues
**Status**: Partially functional but has bugs

**Issues**:

#### a) Mixed API Pattern
- Uses Composition API (`setup()`) mixed with Options API (`data()`, `methods()`)
- Creates confusion and maintenance issues
- Should be fully Composition API with `<script setup>`

#### b) Date Field Not Used
- `saleDate` is collected but never passed to `orderService.createSale()`
- Order always created with `new Date().toISOString()` in `useOrderService.ts`
- User-selected date is ignored

#### c) Address Field Issue
- Collects `newCustomer.address` in the form
- But `individuals` table doesn't have an `address` field
- Address is never saved, creating user confusion

#### d) Success Detection Issue
- Watches `orderService.upsertOrderlinesDb.isSuccess.value`
- This might fire multiple times or not at the right moment
- Should watch the service's `isSuccess` computed property instead

#### e) Legacy Data Structure
- Uses string-based prices (`"00.00"`) instead of numbers
- Inconsistent with POS system which uses numbers

---

### 3. SalesList.vue - Data Display Issues
**Status**: Functional but shows wrong data

**Issues**:

#### a) Wrong Column Data (Line 89)
```vue
<td>{{ formatMoney(sale.reduction) }}</td>
```
- Shows `reduction` in the "PAID" column
- Should show `sale.paid_price` instead
- This is a critical data display bug

#### b) Non-functional Pagination
- Hardcoded pagination (1, 2, 3)
- No actual pagination logic
- "Showing product per page" selector doesn't work
- All links are `href="#"` with no handlers

#### c) View Modal Not Implemented
- "View" button uses `data-bs-target="#detailsModal"`
- But `SalesDetails` component exists separately
- No connection between the button and the details view

---

### 4. useOrderService.ts - Interface & Logic Issues
**Status**: Functional but incomplete

**Issues**:

#### a) Missing Interface Property
- `CreateSaleData` interface doesn't include `payment_method`
- But `createSale()` uses `saleData.payment_method || 'cash'`
- TypeScript won't catch missing payment_method

#### b) Date Not Configurable
- Always uses `new Date().toISOString()` for order date
- No way to pass custom date from `CreateSalesPage`
- Should accept optional `date` parameter

#### c) Inconsistent Field Names
- Uses `synced: false` in orderlines
- Should use `_synced: false` to match DB schema convention

---

### 5. SubmitPurchase Component - Currency Issue
**Status**: Minor display issue

**Issues**:
- Shows `$` currency symbol
- Should show `DA` (Algerian Dinar) to match the rest of the system
- Hardcoded `$00.00` for tax, discount, shipping

---

### 6. SelectedProducts Component - Currency Issue
**Status**: Minor display issue

**Issues**:
- Shows `$` currency symbol in cost, discount, tax, subtotal
- Should show `DA` to match system standard

---

## Architecture Recommendations

### Current Architecture Issues

1. **Inconsistent Patterns**: Mix of Options API and Composition API
2. **No Edit Functionality**: Edit page is completely non-functional
3. **Data Flow Issues**: Date and address fields not properly handled
4. **Display Bugs**: Wrong data shown in critical columns
5. **Legacy Code**: String-based prices, hardcoded values

### Recommended New Architecture

#### 1. Unified Composition API
- Convert all components to `<script setup>` pattern
- Consistent with modern Vue 3 best practices
- Better TypeScript support

#### 2. Shared Sales Form Component
- Create `SalesForm.vue` component
- Used by both `CreateSalesPage` and `EditSalesPage`
- Reduces code duplication
- Ensures consistency

#### 3. Enhanced Order Service
```typescript
interface CreateSaleData {
  lines: OrderLineItem[]
  total: number
  paid?: number
  reduction?: number
  payment_method?: string
  date?: string  // NEW: Optional date
  client_id?: string | null
  individual_id?: string | null
}
```

#### 4. Proper Edit Flow
- Load order by ID from route
- Load existing order lines
- Populate form with existing data
- Update instead of create on submit

#### 5. Fixed Data Display
- Correct column mappings
- Functional pagination
- Proper modal/view integration

---

## Priority Fixes

### High Priority (Critical Bugs)
1. ✅ Fix SalesList "PAID" column (shows reduction instead of paid_price)
2. ✅ Implement EditSalesPage functionality
3. ✅ Fix date usage in CreateSalesPage
4. ✅ Add payment_method to CreateSaleData interface

### Medium Priority (User Experience)
5. ✅ Fix currency symbols ($ → DA)
6. ✅ Remove address field or add to individuals table
7. ✅ Fix success detection in CreateSalesPage

### Low Priority (Code Quality)
8. ✅ Convert to Composition API
9. ✅ Add functional pagination
10. ✅ Create shared SalesForm component

---

## Files to Modify

1. `src/pages/Sales/CreateSalesPage.vue` - Fix date, API pattern, success detection
2. `src/pages/Sales/EditSalesPage.vue` - Complete rewrite
3. `src/components/Sales/SalesList/SalesList.vue` - Fix PAID column, pagination
4. `src/composables/services/useOrderService.ts` - Add date param, fix interface
5. `src/components/Sales/CreateSales/SubmitPurchase.vue` - Fix currency
6. `src/components/Sales/CreateSales/SelectedProducts.vue` - Fix currency

---

## Testing Checklist

After fixes:
- [ ] Create new sale with custom date
- [ ] Edit existing sale
- [ ] View sales list with correct paid amounts
- [ ] Pagination works
- [ ] Currency displays as DA
- [ ] Success notifications work
- [ ] Customer creation works (without address)

