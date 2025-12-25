# Order vs Invoice - Understanding the Difference

## Key Concepts

### **Order** (Commande)
- A **request** or **commitment** to purchase
- Created when customer wants to buy
- Can be **pending** (not yet confirmed)
- Can be **cancelled** or **modified** before confirmation
- Stock is **NOT deducted** until confirmed
- Example: Customer says "I want to buy these items"

### **Invoice** (Facture)
- A **bill** or **formal document** requesting payment
- Created when order is **confirmed**
- Represents a **legal obligation** to pay
- Stock is **deducted** when invoice is created
- Can be for:
  - **Cash sales**: Paid immediately (receipt/voucher)
  - **Credit sales**: Payment due later (invoice)
- Example: "Here's your bill, please pay X amount"

### **Voucher/Receipt** (Bon)
- A **proof of payment**
- Created when payment is **received**
- Used for cash transactions
- Example: "You paid, here's your receipt"

---

## Current System Behavior

```
CreateSalesPage
    ↓
User fills form
    ↓
Click "Submit Sales"
    ↓
Order Created IMMEDIATELY with:
  - document_type: Voucher (3)
  - status: Confirmed
  - payment_method: "cash" (hardcoded)
  - paid_price: total_price (full payment, hardcoded)
    ↓
Stock Deducted IMMEDIATELY
    ↓
Done!
```

**Problem**: No distinction between order and invoice. Everything is treated as a completed sale.

---

## Recommended Flow Options

### Option A: Simple (Current + Enhancements)
**Best for**: Small businesses, retail stores

```
1. Create Sale Form
   - Customer
   - Products
   - Discounts/Taxes
   - Payment Method ← ADD THIS
   - Payment Amount ← ADD THIS
   - Document Type ← ADD THIS (Invoice/Voucher)
   
2. Submit
   - Order Created (Confirmed)
   - Invoice/Voucher Generated
   - Stock Deducted
   - Print Option ← ADD THIS
```

**When to use Invoice vs Voucher**:
- **Voucher**: Cash payment, immediate payment
- **Invoice**: Credit sale, B2B, payment due later

---

### Option B: Two-Step (Order → Invoice)
**Best for**: Businesses that need order management

```
Step 1: Create Order
   - Customer
   - Products
   - Discounts/Taxes
   - Notes
   - Status: PENDING
   - Stock NOT deducted
   - Can edit/cancel

Step 2: Confirm & Invoice
   - Review order
   - Select payment method
   - Enter payment amount
   - Generate Invoice
   - Status: CONFIRMED
   - Stock deducted
   - Print invoice
```

**Benefits**:
- Can create draft orders
- Can modify before confirmation
- Better for B2B sales
- Better inventory control

---

## What Your System Needs

### Immediate Needs (High Priority)

1. **Payment Method Selection**
   ```
   Current: payment_method = "cash" (hardcoded)
   Needed: User selects from dropdown
   ```

2. **Payment Amount Input**
   ```
   Current: paid_price = total_price (always full payment)
   Needed: User can enter partial payment
   ```

3. **Document Type Selection**
   ```
   Current: document_type = Voucher (3) (hardcoded)
   Needed: User selects Invoice or Voucher
   ```

4. **Print/Export Functionality**
   ```
   Current: No print option
   Needed: Print invoice/receipt (like POS system)
   ```

### Future Enhancements

5. **Order Status Management** (Pending → Confirmed)
6. **Notes Field** (connect to database)
7. **Discount Application** (make functional)
8. **Tax Calculation** (make functional)

---

## Example Scenarios

### Scenario 1: Cash Sale (Current - Works)
```
Customer pays cash immediately
→ Create Voucher (receipt)
→ Payment: Full, Method: Cash
→ Stock deducted
→ Print receipt
```

### Scenario 2: Credit Sale (Missing)
```
Customer wants to pay later
→ Create Invoice
→ Payment: 0, Method: Credit
→ Stock deducted
→ Print invoice
→ Track in accounts receivable
```

### Scenario 3: Partial Payment (Missing)
```
Customer pays part now, part later
→ Create Invoice
→ Payment: Partial amount
→ Remaining tracked
→ Stock deducted
→ Print invoice showing balance
```

### Scenario 4: B2B Sale (Missing)
```
Business customer, formal invoice needed
→ Create Invoice (not voucher)
→ Payment: Credit or partial
→ Formal invoice document
→ Print/email invoice
```

---

## Database Support

Your database **already supports** all these features:

```typescript
Order {
  document_type: 1 (Invoice) | 3 (Voucher) | 4 (Proforma)
  status: 0 (Pending) | 1 (Confirmed) | 2 (Cancelled)
  payment_method: "cash" | "card" | "transfer" | etc.
  paid_price: number (can be less than total_price)
  total_price: number
  reduction: number (discount)
  tva: number (tax)
  index: number (order/invoice number)
}
```

**You just need to add the UI controls!**

---

## Quick Implementation Guide

### 1. Add Payment Section to SubmitPurchase.vue

```vue
<!-- Payment Method -->
<div class="form-group mb-25">
  <label>Payment Method</label>
  <select v-model="paymentMethod" class="form-control">
    <option value="cash">Cash</option>
    <option value="card">Credit Card</option>
    <option value="transfer">Bank Transfer</option>
    <option value="credit">Credit</option>
  </select>
</div>

<!-- Payment Amount -->
<div class="form-group mb-25">
  <label>Amount Paid</label>
  <input 
    type="number" 
    v-model.number="paidAmount" 
    :max="grandTotal"
    step="0.01"
    class="form-control"
  />
  <small v-if="paidAmount < grandTotal" class="text-warning">
    Remaining: {{ (grandTotal - paidAmount).toFixed(2) }} DA
  </small>
</div>

<!-- Document Type -->
<div class="form-group mb-25">
  <label>Document Type</label>
  <select v-model="documentType" class="form-control">
    <option :value="3">Voucher (Receipt)</option>
    <option :value="1">Invoice</option>
  </select>
</div>
```

### 2. Update CreateSalesPage to Pass These Values

```typescript
this.orderService.createSale({
  lines,
  total: this.grandTotal,
  paid: this.paidAmount, // ← Use input value
  reduction: 0,
  payment_method: this.paymentMethod, // ← Use selection
  date: orderDate,
  individual_id: this.selectedCustomerId,
  document_type: this.documentType, // ← Add to interface
});
```

### 3. Add Print Functionality (Reuse POS Code)

The POS system already has print functionality. You can reuse that code!

---

## Summary

**Current State**: Creates vouchers only, hardcoded payment method and amount

**What's Missing**:
1. Payment method selection
2. Payment amount input (partial payment)
3. Document type selection (Invoice vs Voucher)
4. Print/export functionality
5. Notes saving

**Database**: Already supports everything, just needs UI!

**Recommendation**: Start with payment method, payment amount, and document type. These are the most critical missing features.


