# Dashboard Components Analysis & Issues

## Executive Summary

After reviewing all 7 dashboard components, I found that **most components use real database data** (good!), but there are several critical issues:

1. **Currency inconsistency**: All components use `$` (USD) instead of `DA` (Algerian Dinar)
2. **Missing store filtering**: Most components don't filter by `store_id`, showing data from all stores
3. **Payment calculation errors**: Some components use incorrect payment data sources
4. **Missing features**: Some charts don't match their titles (e.g., "Sales Purchases" only shows sales)

---

## Component-by-Component Analysis

### 1. StatusContent.vue ✅ (Mostly Good)

**What it does**: Shows total SALES and SALES RETURN amounts

**Data Source**: ✅ Real data from `orders` table
- Filters by `store_id` ✅
- Only shows confirmed sales ✅
- Calculates sales returns from cancelled orders ✅

**Issues Found**:
1. ❌ **Currency**: Uses `$` symbol instead of `DA` (line 14: `${{ formatCurrency(state.value) }}`)
2. ⚠️ **Sales Returns Calculation**: Uses cost prices from order lines, which might not always be accurate if `unit_cost_price` is not set
3. ⚠️ **Missing Metrics**: Only shows 2 cards (Sales, Sales Return). Could add:
   - Total Purchases
   - Profit/Loss
   - Outstanding Payments

**Recommendations**:
- Change `$` to `DA` in formatCurrency display
- Consider using `paid_price` field for returns if available
- Add more status cards for better insights

---

### 2. TopSellingProductsChart.vue ✅ (Good Data, Missing Filters)

**What it does**: Shows top 5 selling products in a polar area chart

**Data Source**: ✅ Real data from `orders` and `order_lines`
- Aggregates product sales by quantity ✅
- Shows revenue in tooltip ✅

**Issues Found**:
1. ❌ **No Store Filtering**: Shows products from ALL stores, not just current store
2. ❌ **Currency**: Tooltip uses `$` instead of `DA` (line 118)
3. ⚠️ **Missing Filter**: Should filter by `store_id` to match current warehouse/store context

**Recommendations**:
- Add `store_id` filtering like StatusContent does
- Change `$` to `DA` in tooltip
- Consider adding date range filter (last 30 days, last year, etc.)

---

### 3. ThisWeeksSalesPurchasesChart.vue ⚠️ (Misleading Title)

**What it does**: Shows daily sales for the current week in a bar chart

**Data Source**: ✅ Real data from `orders` table
- Filters by current week ✅
- Groups by day ✅

**Issues Found**:
1. ❌ **Misleading Title**: Title says "This Week's Sales **Purchases**" but only shows SALES, not purchases
2. ❌ **No Store Filtering**: Shows data from all stores
3. ❌ **Currency**: Uses `$` instead of `DA` (lines 104, 113, 145)
4. ⚠️ **Date Range**: Only shows up to today, doesn't show full week if it's not Sunday yet

**Recommendations**:
- Either add purchases data OR change title to "This Week's Sales"
- Add `store_id` filtering
- Change `$` to `DA`
- Consider showing full week (including future days as 0)

---

### 4. StockAlert.vue ✅ (Good, But Needs Store Filter)

**What it does**: Shows products with low stock (quantity <= 10)

**Data Source**: ✅ Real data from `products` table
- Filters by quantity threshold ✅
- Shows top 10 low stock items ✅

**Issues Found**:
1. ❌ **No Store Filtering**: Shows products from ALL stores/warehouses
2. ⚠️ **Hardcoded Threshold**: Alert threshold is hardcoded to 10 (line 56)
3. ⚠️ **Missing Context**: Should filter by current store's products or show which store each product belongs to

**Recommendations**:
- Add `store_id` filtering to show only products for current store
- Make alert threshold configurable (could be per-product or global setting)
- Consider showing warehouse/store name for each product if multi-store

---

### 5. TopCustomerChart.vue ✅ (Good Data, Missing Filters)

**What it does**: Shows top 5 customers by revenue in a donut chart

**Data Source**: ✅ Real data from `orders` table
- Aggregates customer sales ✅
- Fetches customer names from individuals/organizations ✅
- Handles both individual and client customers ✅

**Issues Found**:
1. ❌ **No Store Filtering**: Shows customers from ALL stores
2. ❌ **Currency**: Tooltip uses `$` instead of `DA` (line 152)
3. ⚠️ **Performance**: Uses `watch` with async operations which might cause multiple re-renders

**Recommendations**:
- Add `store_id` filtering
- Change `$` to `DA` in tooltip
- Optimize customer name loading (maybe use the data already loaded in orders query)

---

### 6. RecentInvoices.vue ⚠️ (Payment Calculation Issue)

**What it does**: Shows last 5 recent invoices (confirmed sales)

**Data Source**: ✅ Real data from `orders` table
- Filters by confirmed sales ✅
- Sorts by date (newest first) ✅

**Issues Found**:
1. ❌ **Payment Calculation Error**: Uses `order.payments` array (lines 81-83), but orders typically use `paid_price` field directly
2. ❌ **No Store Filtering**: Shows invoices from all stores
3. ❌ **Currency**: Uses `$` instead of `DA` (line 39)
4. ⚠️ **Document Type**: Should filter by `document_type = Invoice` (currently shows all confirmed sales)

**Recommendations**:
- Fix payment calculation to use `order.paid_price` instead of `order.payments` array
- Add `store_id` filtering
- Filter by `document_type = DocumentType.Invoice` to show only invoices
- Change `$` to `DA`

---

### 7. RecentSales.vue ⚠️ (Payment Calculation Issue)

**What it does**: Shows last 5 recent sales with payment status

**Data Source**: ✅ Real data from `orders` table
- Shows all sales (pending, confirmed, cancelled) ✅
- Calculates paid/due amounts ✅

**Issues Found**:
1. ❌ **Payment Calculation Error**: Uses `order.payments` array (lines 98-100), but orders use `paid_price` field
2. ❌ **No Store Filtering**: Shows sales from all stores
3. ❌ **Currency**: Uses `$` instead of `DA` (lines 53, 56, 59)
4. ⚠️ **Status Mapping**: Status mapping might not match actual order statuses

**Recommendations**:
- Fix payment calculation to use `order.paid_price` instead of `order.payments` array
- Add `store_id` filtering
- Change `$` to `DA`
- Verify status mapping matches OrderStatus enum

---

## Critical Issues Summary

### 🔴 High Priority

1. **Currency Inconsistency** (All Components)
   - All components use `$` instead of `DA`
   - **Impact**: Confusing for users, incorrect currency display
   - **Fix**: Replace all `$` with `DA` or use a currency formatter

2. **Missing Store Filtering** (6 out of 7 components)
   - Only `StatusContent` filters by `store_id`
   - **Impact**: Shows data from all stores, not just current store
   - **Fix**: Add `store_id` filtering to all components

3. **Payment Calculation Errors** (RecentInvoices, RecentSales)
   - Uses `order.payments` array which might not exist
   - **Impact**: Incorrect payment status (always shows "Due")
   - **Fix**: Use `order.paid_price` field instead

### 🟡 Medium Priority

4. **Misleading Chart Title** (ThisWeeksSalesPurchasesChart)
   - Title says "Sales Purchases" but only shows sales
   - **Fix**: Either add purchases or change title

5. **Hardcoded Values** (StockAlert)
   - Alert threshold hardcoded to 10
   - **Fix**: Make configurable

6. **Missing Document Type Filter** (RecentInvoices)
   - Should only show invoices, not all sales
   - **Fix**: Filter by `document_type = Invoice`

### 🟢 Low Priority

7. **Performance Optimizations**
   - Some components could cache data better
   - Customer name loading could be optimized

8. **Missing Features**
   - No date range filters
   - No export functionality
   - Limited metrics in StatusContent

---

## Recommended Fix Priority

1. **Phase 1 (Critical)**:
   - Fix currency display (`$` → `DA`)
   - Add store filtering to all components
   - Fix payment calculations

2. **Phase 2 (Important)**:
   - Fix misleading chart title
   - Add document type filtering
   - Make alert threshold configurable

3. **Phase 3 (Enhancements)**:
   - Add date range filters
   - Add more metrics to StatusContent
   - Performance optimizations

---

## Data Quality Assessment

✅ **Good News**: 
- All components use REAL data from the database
- No fake/hardcoded data found
- Data queries are properly structured

⚠️ **Issues**:
- Data filtering is incomplete (missing store_id in most cases)
- Some calculations might be incorrect (payment status)
- Currency formatting is inconsistent

---

## Testing Recommendations

After fixes, test:
1. Switch between different stores - data should change
2. Create sales with different payment amounts - payment status should be correct
3. Check currency displays - should show "DA" not "$"
4. Verify invoice filtering - RecentInvoices should only show invoices
5. Test with empty data - components should show "No data" messages (already implemented ✅)

