# Quick Start Implementation Guide

## Prerequisites

1. ✅ **CouchDB/PouchDB** - Schema-less, no migrations needed
2. ✅ **All fields work** - Just add to code
3. ✅ **No database setup** - Ready to implement

---

## ✅ Database: CouchDB/PouchDB - No Migrations Needed!

**Since you're using CouchDB/PouchDB (NoSQL):**
- ✅ **No SQL migrations** - Schema-less database
- ✅ **No schema verification** - Fields work when added to code
- ✅ **Just add fields to documents** - They work immediately

**You can start implementing right away!**

---

## Step-by-Step Implementation

### Step 0: ~~Database Migration~~ → **SKIP - NOT NEEDED FOR COUCHDB/POUCHDB**

**CouchDB/PouchDB accepts any fields in documents - no setup needed!**

---

### Step 1: Update Interface (10 minutes)

**File**: `src/composables/services/useOrderService.ts`

Add to `CreateSaleData` interface:
```typescript
export interface CreateSaleData {
  lines: OrderLineItem[]
  total: number
  paid?: number
  reduction?: number
  payment_method?: string
  date?: string
  client_id?: string | null
  individual_id?: string | null
  document_type?: DocumentType  // ADD THIS
  notes?: string                // ADD THIS
}
```

Update `createSale` function to use `document_type`:
```typescript
document_type: saleData.document_type || DocumentType.Voucher,
notes: saleData.notes || null,
```

---

### Step 2: Update SubmitPurchase Component (30 minutes)

**File**: `src/components/Sales/CreateSales/SubmitPurchase.vue`

Add new props and emits, then add UI fields (see full plan for details).

---

### Step 3: Update CreateSalesPage (45 minutes)

**File**: `src/pages/Sales/CreateSalesPage.vue`

1. Add data properties for payment fields
2. Add computed/watch for auto-setting paid amount
3. Update SubmitPurchase component usage
4. Update handleSubmitSale method

---

### Step 4: Add Print Functionality (1 hour)

**File**: `src/pages/Sales/CreateSalesPage.vue`

1. Import/reuse print logic from POS system
2. Add print function
3. Add success message with print button
4. Test print functionality

---

## Estimated Total Time

- **Minimum Viable**: 2-3 hours (Steps 1-4, no print)
- **Full Implementation**: 4-5 hours (All steps including print)

---

## Testing After Each Step

After Step 1: Verify interface compiles  
After Step 2: Verify UI displays correctly  
After Step 3: Test order creation with new fields  
After Step 4: Test print functionality

---

## Rollback Plan

If issues occur:
1. Revert code changes
2. CouchDB/PouchDB won't break - fields just won't be used
3. Test existing functionality still works

---

## Next Steps

1. Start with **Step 1** (Update Interface)
2. Then **Step 2** (Update Components)
3. Continue sequentially
4. Test after each step

**No database migrations needed** - CouchDB/PouchDB is ready!

Ready to begin? Start with **Step 1**!

