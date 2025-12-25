# Sales System Implementation Plan

## Overview

This document outlines the step-by-step plan to implement the enhanced sales system architecture with all missing features.

## ✅ Database: CouchDB/PouchDB (NoSQL) - No Migrations Needed!

**Important**: Since you're using **CouchDB (remote) and PouchDB (local)**:
- ✅ **No SQL migrations needed** - CouchDB/PouchDB is schema-less
- ✅ **No schema changes** - Just add fields to documents
- ✅ **Fields work immediately** - No database setup required

**All fields can be added directly in code - they'll work in CouchDB/PouchDB!**

---

### Phase 1: Core Payment Features (Priority: HIGH)
**Goal**: Enable payment method selection and partial payments  
**Estimated Time**: 2-3 hours  
**Dependencies**: None

### Phase 2: Document Type & Print (Priority: HIGH)
**Goal**: Add invoice/voucher selection and print functionality  
**Estimated Time**: 2-3 hours  
**Dependencies**: Phase 1

### Phase 3: Order Management (Priority: MEDIUM)
**Goal**: Add order number display and notes saving  
**Estimated Time**: 1-2 hours  
**Dependencies**: Phase 1, 2

### Phase 4: Discounts & Taxes (Priority: MEDIUM)
**Goal**: Make discount and tax features functional  
**Estimated Time**: 2-3 hours  
**Dependencies**: Phase 1

### Phase 5: Advanced Features (Priority: LOW)
**Goal**: Order status management, shipping, etc.  
**Estimated Time**: 3-4 hours  
**Dependencies**: All previous phases

---

## Phase 1: Core Payment Features

### Task 1.1: Update CreateSaleData Interface
**File**: `src/composables/services/useOrderService.ts`

**Changes**:
```typescript
export interface CreateSaleData {
  lines: OrderLineItem[]
  total: number
  paid?: number
  reduction?: number
  payment_method?: string  // Already exists
  date?: string
  client_id?: string | null
  individual_id?: string | null
  document_type?: DocumentType  // ADD THIS
  notes?: string  // ADD THIS (optional)
}
```

**Steps**:
1. Add `document_type?: DocumentType` to interface
2. Add `notes?: string` to interface
3. Update `createSale` function to use `saleData.document_type || DocumentType.Voucher`

---

### Task 1.2: Update SubmitPurchase Component
**File**: `src/components/Sales/CreateSales/SubmitPurchase.vue`

**Changes**:
- Add payment method dropdown
- Add payment amount input
- Add document type selector
- Connect notes textarea
- Add remaining amount display

**New Props**:
```typescript
props: {
  grandTotal: Number,
  isSubmitting: Boolean,
  paymentMethod: String,  // ADD
  paidAmount: Number,      // ADD
  documentType: Number,   // ADD
  notes: String,          // ADD
}
```

**New Emits**:
```typescript
emits: ['submit', 'update:paymentMethod', 'update:paidAmount', 'update:documentType', 'update:notes']
```

**UI Additions**:
```vue
<!-- Payment Section -->
<div class="row mb-25">
  <div class="col-md-6">
    <label class="d-block fs-14 text-black mb-2">Payment Method</label>
    <select 
      :value="paymentMethod"
      @change="$emit('update:paymentMethod', $event.target.value)"
      class="w-100 h-55 bg-white border-0 rounded-1 fs-14"
    >
      <option value="cash">Cash</option>
      <option value="card">Credit Card</option>
      <option value="transfer">Bank Transfer</option>
      <option value="check">Check</option>
      <option value="mobile">Mobile Payment</option>
      <option value="credit">Credit</option>
    </select>
  </div>
  <div class="col-md-6">
    <label class="d-block fs-14 text-black mb-2">Amount Paid</label>
    <input 
      type="number"
      :value="paidAmount"
      @input="$emit('update:paidAmount', parseFloat($event.target.value) || 0)"
      :max="grandTotal"
      step="0.01"
      class="w-100 h-55 bg-white border-0 rounded-1 fs-14"
      :placeholder="`Max: ${grandTotal.toFixed(2)} DA`"
    />
    <small v-if="paidAmount < grandTotal" class="text-warning fs-12">
      Remaining: {{ (grandTotal - paidAmount).toFixed(2) }} DA
    </small>
  </div>
</div>

<!-- Document Type -->
<div class="row mb-25">
  <div class="col-md-6">
    <label class="d-block fs-14 text-black mb-2">Document Type</label>
    <select 
      :value="documentType"
      @change="$emit('update:documentType', parseInt($event.target.value))"
      class="w-100 h-55 bg-white border-0 rounded-1 fs-14"
    >
      <option :value="3">Voucher (Receipt)</option>
      <option :value="1">Invoice</option>
      <option :value="4">Proforma Invoice</option>
    </select>
  </div>
</div>

<!-- Notes (already exists, just need to connect) -->
<div class="form-group mb-25">
  <label class="d-block fs-14 text-black mb-2">Notes</label>
  <textarea
    :value="notes"
    @input="$emit('update:notes', $event.target.value)"
    cols="30"
    rows="10"
    placeholder="Add a note"
    class="d-block w-100 bg-white border-0 rounded-1 resize-none fs-14 text-title"
  ></textarea>
</div>
```

---

### Task 1.3: Update CreateSalesPage Component
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Changes**:
1. Add reactive state for payment fields
2. Pass props to SubmitPurchase
3. Update handleSubmitSale to use new fields

**New Data Properties**:
```typescript
data() {
  return {
    saleDate: new Date().toISOString().slice(0, 10),
    selectedCustomerId: "",
    isAddingCustomer: false,
    newCustomer: { name: "", phone: "" },
    // ADD THESE:
    paymentMethod: "cash",
    paidAmount: 0,  // Will be set to grandTotal in computed
    documentType: 3, // DocumentType.Voucher
    notes: "",
  };
}
```

**Computed Property**:
```typescript
computed: {
  // ... existing computed
  defaultPaidAmount() {
    return this.grandTotal;
  }
}
```

**Watch**:
```typescript
watch: {
  grandTotal(newTotal) {
    // Auto-set paid amount to total when total changes
    if (this.paidAmount === 0 || this.paidAmount > newTotal) {
      this.paidAmount = newTotal;
    }
  }
}
```

**Update SubmitPurchase Usage**:
```vue
<SubmitPurchase
  :grand-total="grandTotal"
  :is-submitting="orderService.isCreatingSale.value"
  :payment-method="paymentMethod"
  :paid-amount="paidAmount"
  :document-type="documentType"
  :notes="notes"
  @submit="handleSubmitSale"
  @update:payment-method="paymentMethod = $event"
  @update:paid-amount="paidAmount = $event"
  @update:document-type="documentType = $event"
  @update:notes="notes = $event"
/>
```

**Update handleSubmitSale**:
```typescript
handleSubmitSale() {
  // ... existing validation
  
  // Validate payment amount
  if (this.paidAmount < 0 || this.paidAmount > this.grandTotal) {
    alert("Payment amount must be between 0 and total amount.");
    return;
  }

  // ... existing line mapping

  this.orderService.createSale({
    lines,
    total: this.grandTotal,
    paid: this.paidAmount,
    reduction: 0,
    payment_method: this.paymentMethod,
    date: orderDate,
    individual_id: this.selectedCustomerId,
    document_type: this.documentType,  // ADD
    notes: this.notes || undefined,      // ADD
  });
}
```

**Update useOrderService.createSale**:
```typescript
// In useOrderService.ts, update orderForm:
const orderForm: Record<string, any> = {
  store_id: store_id,
  user_id: user_id,
  date: saleData.date || new Date().toISOString(),
  document_type: saleData.document_type || DocumentType.Voucher,  // USE FROM DATA
  status: OrderStatus.Confirmed,
  payment_method: saleData.payment_method || 'cash',
  type: 'sale',
  paid_price: saleData.paid ?? saleData.total,
  total_price: saleData.total,
  tva: 0,
  ttc: saleData.total,
  reduction: saleData.reduction || 0,
  client_id: saleData.client_id || null,
  delivery_id: null,
  individual_id: saleData.individual_id || null,
  index: null,
  doc_index: null,
  notes: saleData.notes || null,  // ADD NOTES FIELD
  _synced: false
}
```

---

### Task 1.4: Add Validation
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Add to handleSubmitSale**:
```typescript
// Validate payment method
if (!this.paymentMethod) {
  alert("Please select a payment method.");
  return;
}

// Validate payment amount
if (this.paidAmount < 0) {
  alert("Payment amount cannot be negative.");
  return;
}

if (this.paidAmount > this.grandTotal) {
  alert("Payment amount cannot exceed total amount.");
  return;
}

// Warn if partial payment and document type is Voucher
if (this.paidAmount < this.grandTotal && this.documentType === 3) {
  if (!confirm(`Partial payment detected. Remaining: ${(this.grandTotal - this.paidAmount).toFixed(2)} DA. Continue with Voucher?`)) {
    return;
  }
}
```

---

## Phase 2: Document Type & Print

### Task 2.1: Create Invoice Print Component
**File**: `src/components/Sales/InvoicePrint.vue` (NEW)

**Purpose**: Reusable component for printing invoices/receipts

**Implementation**:
- Reuse logic from `SimplePosContent.vue` print functionality
- Support both Invoice and Voucher formats
- Include order details, customer info, items, totals

**Key Features**:
- Print-friendly CSS
- Order number display
- Payment method and amount
- Remaining balance (if partial payment)
- Store/warehouse information

---

### Task 2.2: Add Print Functionality to CreateSalesPage
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Changes**:
1. Import InvoicePrint component
2. Add print function
3. Show print button after successful sale
4. Store created order data for printing

**New State**:
```typescript
const createdOrder = ref<any>(null);
const createdOrderLines = ref<any[]>([]);
```

**Update Success Watch**:
```typescript
watch(
  () => orderService.isSuccess.value,
  async (isSuccess: boolean) => {
    if (isSuccess) {
      // Get created order data
      const order = orderService.upsertOrdersDb.data.value?.[0];
      const orderLines = orderService.upsertOrderlinesDb.data.value || [];
      
      createdOrder.value = order;
      createdOrderLines.value = orderLines;
      
      // Clear cart
      selectedProducts.value = [];
      saleDate.value = new Date().toISOString().slice(0, 10);
      selectedCustomerId.value = "";
      
      // Ask if user wants to print
      const wantsPrint = confirm("Sale completed successfully!\n\nWould you like to print the invoice?");
      if (wantsPrint && order) {
        await printInvoice(order, orderLines);
      }
    }
  }
);
```

**Print Function**:
```typescript
async function printInvoice(order: any, orderLines: any[]) {
  // Implementation similar to POS print
  // Use InvoicePrint component or direct print logic
}
```

---

### Task 2.3: Update Success UI
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Add Success Section**:
```vue
<!-- Success Message with Print Option -->
<div v-if="createdOrder" class="alert alert-success mb-25">
  <h4>Sale Created Successfully!</h4>
  <p><strong>Order Number:</strong> #{{ createdOrder.index || 'N/A' }}</p>
  <p><strong>Document Type:</strong> {{ getDocumentTypeName(createdOrder.document_type) }}</p>
  <p><strong>Total:</strong> {{ createdOrder.total_price?.toFixed(2) }} DA</p>
  <p v-if="createdOrder.paid_price < createdOrder.total_price">
    <strong>Remaining:</strong> {{ (createdOrder.total_price - createdOrder.paid_price).toFixed(2) }} DA
  </p>
  
  <div class="mt-3">
    <button @click="printInvoice(createdOrder, createdOrderLines)" class="btn btn-primary me-2">
      Print Invoice
    </button>
    <button @click="exportPDF(createdOrder, createdOrderLines)" class="btn btn-secondary me-2">
      Export PDF
    </button>
    <button @click="createdOrder = null" class="btn btn-light">
      Close
    </button>
  </div>
</div>
```

**Helper Function**:
```typescript
function getDocumentTypeName(type: number): string {
  switch (type) {
    case 1: return 'Invoice';
    case 2: return 'Delivery Note';
    case 3: return 'Voucher';
    case 4: return 'Proforma';
    default: return 'Unknown';
  }
}
```

---

## Phase 3: Order Management

### Task 3.1: Display Order Number
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Already covered in Task 2.3** - Order number displayed in success message

**Additional**: Show order number in page header or breadcrumb after creation

---

### Task 3.2: Save Notes to Database
**File**: `src/composables/services/useOrderService.ts`

**Already covered in Task 1.1 and 1.3** - Notes field added to order

**Verify**: Ensure notes field is saved and can be retrieved

---

### Task 3.3: Display Notes in SalesList
**File**: `src/components/Sales/SalesList/SalesList.vue`

**Optional Enhancement**: Show notes in order details modal or tooltip

---

## Phase 4: Discounts & Taxes

### Task 4.1: Make Discount Functional
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Changes**:
1. Add discount input per product (in SelectedProducts)
2. Add order-level discount input (in SubmitPurchase)
3. Update calculations to include discounts
4. Pass discount to order service

**Add to SelectedProducts**:
- Make discount editable (currently hardcoded "0.00")
- Update subtotal when discount changes

**Add to SubmitPurchase**:
- Order-level discount input
- Display total discount

**Update Calculations**:
```typescript
// Product-level discount already handled in updateProductQuantity
// Add order-level discount
const orderDiscount = parseFloat(this.orderDiscount) || 0;
const finalTotal = this.grandTotal - orderDiscount;

this.orderService.createSale({
  // ...
  reduction: orderDiscount,  // Use order-level discount
});
```

---

### Task 4.2: Make Tax Functional
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Changes**:
1. Add tax rate configuration (or input)
2. Calculate tax automatically
3. Display tax in totals
4. Save tax to order (tva field)

**Tax Calculation**:
```typescript
const taxRate = 0.19; // 19% VAT - make configurable
const taxAmount = this.grandTotal * taxRate;
const totalWithTax = this.grandTotal + taxAmount;

// Update order creation
tva: taxAmount,
ttc: totalWithTax,
```

---

## Phase 5: Advanced Features

### Task 5.1: Order Status Management
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Changes**:
- Add "Save as Draft" option
- Create order with Pending status
- Add "Confirm Order" button
- Separate draft orders from confirmed

**New Flow**:
```
Create Order (Pending) → Can Edit → Confirm (Confirmed) → Stock Deducted
```

---

### Task 5.2: Shipping Information
**File**: `src/pages/Sales/CreateSalesPage.vue`

**Changes**:
- Add shipping cost input
- Add delivery address fields
- Connect to delivery_id field

---

## Testing Checklist

### Phase 1 Testing
- [ ] Payment method selection works
- [ ] Payment amount input works
- [ ] Partial payment validation works
- [ ] Document type selection works
- [ ] Notes are saved to database
- [ ] Order created with correct payment info

### Phase 2 Testing
- [ ] Print invoice works
- [ ] Print voucher works
- [ ] Order number displays correctly
- [ ] Success message shows correct info
- [ ] PDF export works (if implemented)

### Phase 3 Testing
- [ ] Notes appear in order details
- [ ] Order number visible in UI

### Phase 4 Testing
- [ ] Product discounts work
- [ ] Order discounts work
- [ ] Tax calculation works
- [ ] Totals are correct

### Phase 5 Testing
- [ ] Draft orders can be created
- [ ] Draft orders can be edited
- [ ] Draft orders can be confirmed
- [ ] Shipping info saves correctly

---

## File Changes Summary

### Files to Modify
1. `src/composables/services/useOrderService.ts` - Add document_type and notes
2. `src/components/Sales/CreateSales/SubmitPurchase.vue` - Add payment fields
3. `src/pages/Sales/CreateSalesPage.vue` - Connect all new fields
4. `src/components/Sales/SalesList/SalesList.vue` - Display order number (optional)

### Files to Create
1. `src/components/Sales/InvoicePrint.vue` - Print component (NEW)

---

## Implementation Order

### Week 1: Core Features
- Day 1: Phase 1 (Payment features)
- Day 2: Phase 2 (Print functionality)
- Day 3: Testing & bug fixes

### Week 2: Enhancements
- Day 1: Phase 3 (Order management)
- Day 2: Phase 4 (Discounts & taxes)
- Day 3: Testing & refinements

### Week 3: Advanced (Optional)
- Day 1-2: Phase 5 (Advanced features)
- Day 3: Final testing

---

## Risk Mitigation

### Potential Issues
1. **Print functionality**: May need browser-specific handling
   - **Solution**: Test in multiple browsers, provide fallback

2. **Partial payment logic**: Need to track remaining amounts
   - **Solution**: Use existing `paid_price` and `total_price` fields

3. **Document type validation**: Need to ensure correct type for payment method
   - **Solution**: Add validation rules (e.g., credit sales should use Invoice)

4. **Notes field**: Just add to code - CouchDB/PouchDB accepts any fields
   - **Solution**: Add `notes` field to order document in code (no migration needed)

---

## Success Criteria

### Phase 1 Complete When:
- ✅ User can select payment method
- ✅ User can enter payment amount (partial or full)
- ✅ User can select document type
- ✅ Notes are saved with order
- ✅ All data correctly saved to database

### Phase 2 Complete When:
- ✅ Invoice/receipt can be printed
- ✅ Order number displays after creation
- ✅ Success message shows all relevant info
- ✅ Print works in major browsers

### All Phases Complete When:
- ✅ All features functional
- ✅ All tests passing
- ✅ User documentation updated
- ✅ No critical bugs

---

## Next Steps

1. **Review this plan** with team
2. **Prioritize phases** based on business needs
3. **Start with Phase 1** (Core Payment Features)
4. **Test incrementally** after each phase
5. **Gather feedback** before moving to next phase

---

## Database Schema Notes (CouchDB/PouchDB)

### ✅ All Fields Work in CouchDB/PouchDB

Since CouchDB/PouchDB is schema-less, **all fields can be added directly in code**:

- ✅ `document_type` - Add to order document
- ✅ `payment_method` - Add to order document  
- ✅ `paid_price` - Add to order document
- ✅ `total_price` - Add to order document
- ✅ `reduction` - Add to order document
- ✅ `tva` - Add to order document (Tax field)
- ✅ `ttc` - Add to order document (Total with tax)
- ✅ `index` - Add to order document (Order number)
- ✅ `status` - Add to order document
- ✅ `store_id` - Add to order document (already in code)
- ✅ `user_id` - Add to order document (already in code)
- ✅ `notes` - **Just add to code** - No migration needed!

**No SQL migrations needed** - Just add fields to JavaScript/TypeScript code and they work immediately in CouchDB/PouchDB!

---

## Questions to Resolve

1. **Notes field**: ✅ **Just add to code** - No migration needed for CouchDB/PouchDB
2. **Print format**: What format is required for invoices? (Legal requirements?)
3. **Tax rate**: Is tax rate fixed or configurable per warehouse/store?
4. **Payment methods**: Are all listed payment methods needed, or can we start with fewer?
5. **Partial payments**: Should remaining balance create a payment record or just track in order?

---

Ready to start implementation? Begin with **Phase 1, Task 1.1**!

