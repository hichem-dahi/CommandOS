# Sales Flow Analysis & Missing Features

## Current Sales Flow

### What Happens Now:
```
1. User selects customer (or creates new)
2. User searches/selects products
3. Products added to cart
4. User clicks "Submit Sales"
5. Order created with:
   - document_type: Voucher (receipt)
   - status: Confirmed
   - payment_method: "cash" (hardcoded)
   - paid_price: equals total_price (full payment, hardcoded)
6. Order lines created
7. Stock movements created
8. Success message shown
```

### Current Document Types (from models.ts):
- `Invoice = 1` - Formal invoice document
- `DeliveryNote = 2` - Delivery note
- `Voucher = 3` - Receipt (currently used)
- `Proforma = 4` - Proforma invoice

---

## What's Missing

### 1. ⚠️ **Payment Method Selection** (HIGH PRIORITY)
**Current**: Hardcoded to `"cash"`  
**Missing**: User can't select payment method

**Should Have**:
- Cash
- Credit Card
- Bank Transfer
- Check
- Mobile Payment
- Credit (for later payment)

**Impact**: Can't track different payment methods, can't generate proper invoices for credit sales

---

### 2. ⚠️ **Payment Amount Selection** (HIGH PRIORITY)
**Current**: `paid_price` always equals `total_price` (full payment)  
**Missing**: No partial payment support

**Should Have**:
- Full payment (current behavior)
- Partial payment (customer pays less than total)
- Credit sale (paid = 0, remaining amount tracked)

**Impact**: Can't handle:
- Installments
- Credit sales
- Partial payments
- Customer accounts receivable

---

### 3. ⚠️ **Document Type Selection** (MEDIUM PRIORITY)
**Current**: Always creates `Voucher` (receipt)  
**Missing**: Can't choose between Invoice, Voucher, Proforma, etc.

**Should Have**:
- **Voucher/Receipt**: For cash sales (current)
- **Invoice**: For credit sales, B2B, formal documentation
- **Proforma**: For quotes/estimates
- **Delivery Note**: For deliveries

**Impact**: All sales look the same, can't differentiate between receipt and invoice

---

### 4. ⚠️ **Order Status Management** (MEDIUM PRIORITY)
**Current**: Always `Confirmed` (immediately)  
**Missing**: Can't create pending orders

**Should Have**:
- **Pending**: Order created but not confirmed (can be edited/cancelled)
- **Confirmed**: Order confirmed, stock deducted (current)
- **Cancelled**: Order cancelled, stock restored

**Flow Should Be**:
```
Create Order (Pending) → Confirm Order (Confirmed) → Stock Deducted
```

**Impact**: Can't create draft orders, can't cancel orders properly

---

### 5. ⚠️ **Notes/Comments Field** (LOW PRIORITY)
**Current**: Notes field exists in UI but not saved  
**Missing**: Notes not connected to order

**Should Have**:
- Save notes to order
- Display notes in order details
- Use for internal comments

**Impact**: Can't add order notes/comments

---

### 6. ⚠️ **Invoice/Order Number Display** (MEDIUM PRIORITY)
**Current**: Order has `index` field but not displayed  
**Missing**: No visible order/invoice number

**Should Have**:
- Display order number (from `index` field)
- Generate invoice number
- Show in UI after creation
- Include in print/export

**Impact**: Users can't reference order numbers

---

### 7. ⚠️ **Print/Export Invoice** (HIGH PRIORITY)
**Current**: No print functionality  
**Missing**: Can't print or export invoices/receipts

**Should Have**:
- Print invoice/receipt
- Export as PDF
- Email invoice (future)
- Print receipt (like POS system does)

**Note**: POS system (`SimplePosContent.vue`) has print functionality - can be reused

**Impact**: Can't provide physical/PDF invoices to customers

---

### 8. ⚠️ **Discount/Reduction Application** (MEDIUM PRIORITY)
**Current**: UI exists but hardcoded to 0  
**Missing**: Can't apply discounts

**Should Have**:
- Order-level discount (reduction field)
- Product-level discount (per line item)
- Percentage or fixed amount
- Discount reason/notes

**Impact**: Can't apply discounts to sales

---

### 9. ⚠️ **Tax Calculation** (MEDIUM PRIORITY)
**Current**: UI exists but hardcoded to 0  
**Missing**: Can't calculate taxes

**Should Have**:
- Tax rate configuration
- Tax calculation (percentage of subtotal)
- Tax display in invoice
- Tax included/excluded options

**Impact**: Can't calculate or display taxes

---

### 10. ⚠️ **Shipping/Delivery Information** (LOW PRIORITY)
**Current**: UI shows shipping but hardcoded to 0  
**Missing**: Can't add shipping costs or delivery info

**Should Have**:
- Shipping cost
- Delivery address
- Delivery date
- Delivery notes

**Impact**: Can't track deliveries or shipping costs

---

## Recommended Sales Flow

### Option 1: Simple Flow (Current + Enhancements)
```
1. Select Customer
2. Add Products
3. Apply Discounts/Taxes (optional)
4. Select Payment Method
5. Enter Payment Amount (default: full payment)
6. Add Notes (optional)
7. Select Document Type (Invoice/Voucher/Proforma)
8. Click "Create Sale"
9. Order Created
10. Show Success + Order Number
11. Option to Print/Export Invoice
```

### Option 2: Two-Step Flow (Order → Invoice)
```
Step 1: Create Order
1. Select Customer
2. Add Products
3. Apply Discounts/Taxes
4. Select Document Type
5. Add Notes
6. Click "Create Order" (Status: Pending)
7. Order saved, can be edited

Step 2: Confirm & Invoice
1. Review Order
2. Select Payment Method
3. Enter Payment Amount
4. Click "Confirm & Invoice"
5. Order Status → Confirmed
6. Stock Deducted
7. Invoice Generated
8. Print/Export Invoice
```

**Recommendation**: Start with Option 1 (simpler), add Option 2 later if needed

---

## Implementation Priority

### Phase 1: Critical (Must Have)
1. ✅ Payment Method Selection
2. ✅ Payment Amount (partial payment support)
3. ✅ Print/Export Invoice

### Phase 2: Important (Should Have)
4. ✅ Document Type Selection
5. ✅ Order Number Display
6. ✅ Notes Saving

### Phase 3: Nice to Have
7. ✅ Discount Application
8. ✅ Tax Calculation
9. ✅ Order Status Management (Pending → Confirmed)
10. ✅ Shipping Information

---

## Suggested UI Enhancements

### Payment Section (Add to SubmitPurchase.vue)
```vue
<div class="row mb-40">
  <div class="col-md-6">
    <label>Payment Method</label>
    <select v-model="paymentMethod">
      <option value="cash">Cash</option>
      <option value="card">Credit Card</option>
      <option value="transfer">Bank Transfer</option>
      <option value="check">Check</option>
      <option value="mobile">Mobile Payment</option>
      <option value="credit">Credit</option>
    </select>
  </div>
  <div class="col-md-6">
    <label>Amount Paid</label>
    <input 
      type="number" 
      v-model="paidAmount" 
      :max="grandTotal"
      :placeholder="`Max: ${grandTotal} DA`"
    />
    <small v-if="paidAmount < grandTotal">
      Remaining: {{ (grandTotal - paidAmount).toFixed(2) }} DA
    </small>
  </div>
</div>

<div class="row mb-40">
  <div class="col-md-6">
    <label>Document Type</label>
    <select v-model="documentType">
      <option :value="3">Voucher (Receipt)</option>
      <option :value="1">Invoice</option>
      <option :value="4">Proforma Invoice</option>
    </select>
  </div>
</div>
```

### After Sale Success
```vue
<div v-if="createdOrder" class="success-section">
  <h3>Sale Created Successfully!</h3>
  <p>Order Number: #{{ createdOrder.index }}</p>
  <p>Document Type: {{ getDocumentTypeName(createdOrder.document_type) }}</p>
  
  <div class="button-group">
    <button @click="printInvoice">Print Invoice</button>
    <button @click="exportPDF">Export PDF</button>
    <button @click="viewOrder">View Order</button>
  </div>
</div>
```

---

## Database Fields Already Available

✅ **Already in Order Model**:
- `payment_method` (string) - Just needs UI
- `paid_price` (number) - Just needs UI
- `total_price` (number) - Working
- `reduction` (number) - Just needs UI
- `tva` (number) - Tax field, needs calculation
- `document_type` (enum) - Just needs UI
- `status` (enum) - Just needs management
- `index` (number) - Order number, needs display

✅ **Already in Order Lines**:
- All necessary fields present

---

## Next Steps

1. **Add Payment Method Selection** - High priority
2. **Add Payment Amount Input** - High priority  
3. **Add Print Functionality** - High priority (reuse POS print code)
4. **Add Document Type Selection** - Medium priority
5. **Connect Notes Field** - Low priority
6. **Display Order Number** - Medium priority

Would you like me to implement any of these features?


