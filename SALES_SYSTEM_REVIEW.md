# Sales System - Comprehensive Review

## Issues Found

### 1. ⚠️ CRITICAL: Calculation Bug in `selectProduct` Function

**Location**: `src/pages/Sales/CreateSalesPage.vue:289`

**Problem**: When incrementing quantity for existing product, the calculation multiplies a number by a string:
```typescript
existing.subTotal = (existing.quantity * existing.cost).toFixed(2);
// existing.cost is a string, so this does string concatenation, not multiplication!
```

**Impact**: Incorrect subtotal calculations when adding same product multiple times.

**Fix**: Use `parseFloat(existing.cost)`:
```typescript
existing.subTotal = (existing.quantity * parseFloat(existing.cost)).toFixed(2);
```

---

### 2. ⚠️ MEDIUM: Inconsistent Calculation Logic

**Location**: `src/pages/Sales/CreateSalesPage.vue`

**Problem**: 
- Line 289: Simple multiplication (ignores discount/tax)
- Line 323: Full calculation with discount/tax
- These should be consistent

**Impact**: When incrementing quantity, discount/tax are ignored. When updating quantity manually, they're included.

**Fix**: Use same calculation logic in both places.

---

### 3. ⚠️ LOW: Success Watch May Not Trigger Properly

**Location**: `src/pages/Sales/CreateSalesPage.vue:335-346`

**Problem**: Watches `orderService.isSuccess.value` which is a computed property. The watch might not trigger if the computed doesn't change reference.

**Impact**: Success message might not show, cart might not clear.

**Fix**: Watch the underlying success states or use `watchEffect`.

---

### 4. ⚠️ LOW: Missing Error Handling in Watch

**Location**: `src/pages/Sales/CreateSalesPage.vue:335-346`

**Problem**: No error handling if sale fails after starting.

**Impact**: User might not know if sale failed.

**Fix**: Add error watch.

---

### 5. ⚠️ INFO: TODO Comment for Stock

**Location**: `src/pages/Sales/CreateSalesPage.vue:296`

**Status**: Known issue, documented TODO
**Priority**: Low (non-critical)

---

## Legacy Code Check

✅ **No `org_id` references** in sales system files
✅ **No deprecated patterns** found
✅ **Error handling** implemented (with watch pattern)

---

## Recommendations

1. **Fix calculation bug** (Priority: High)
2. **Standardize calculation logic** (Priority: Medium)
3. **Improve success/error watching** (Priority: Low)
4. **Implement stock display** (Priority: Low - future enhancement)

