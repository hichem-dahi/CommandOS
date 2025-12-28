<template>
  <div class="simple-pos-container d-flex flex-column h-100">
    <!-- Search Bar -->
    <div class="search-bar-section mb-4">
      <div class="position-relative" style="width: 50%;">
        <UInput
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          :placeholder="$t('scan-barcode-placeholder')"
          @input="onSearchInput"
          @keydown.enter.prevent="handleEnterKey"
          autofocus
        />

        <!-- Suggestions Dropdown -->
        <div v-if="showSuggestions && filteredProducts.length > 0" class="suggestions-dropdown">
          <div
            v-for="product in filteredProducts"
            :key="product.id"
            class="suggestion-item"
            @click="addProduct(product)"
          >
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <div class="fw-semibold">{{ product.name }}</div>
                <div class="text-muted small">
                  <span v-if="product.bar_code">{{ product.bar_code }}</span>
                  <span v-else-if="product.code">{{ product.code }}</span>
                </div>
              </div>
              <div class="fw-bold text-success">{{ formatMoney(product.price) }} DA</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Products Table -->
    <div class="flex-grow-1 d-flex flex-column bg-white rounded shadow-sm table-container">
      <div class="table-responsive flex-grow-1 d-flex flex-column">
        <table class="pos-table text-nowrap align-middle mb-0 w-100">
          <thead>
            <tr>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0 ls-1 text-center">{{ $t('product-col') }}</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1 text-center">{{ $t('product-code-col') }}</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1 text-center">{{ $t('price-col') }}</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1 text-center">{{ $t('quantity-col') }}</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1 text-center">{{ $t('subtotal-col') }}</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1 text-center pe-0">
                {{ $t('delete-col') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr 
              v-for="line in cartLines" 
              :key="line.product_id" 
              :ref="el => setRowRef(el, line.product_id)"
              :class="['table-row', { 'focused-row': focusedProductId === line.product_id }]"
            >
              <td class="product-cell text-center">
                <div class="product-name">{{ line.name }}</div>
              </td>
              <td class="code-cell text-center">
                <div class="product-code">{{ line.code }}</div>
              </td>
              <td class="price-cell text-center">
                <div class="price-value">{{ formatMoney(line.unit_price) }} <span class="currency">DA</span></div>
              </td>
              <td class="quantity-cell text-center">
                <div class="d-flex justify-content-center">
                  <QuantityCounter
                    :model-value="line.qte"
                    :min="1"
                    @update:modelValue="(val) => updateQuantity(line.product_id, val)"
                  />
                </div>
              </td>
              <td class="subtotal-cell text-center">
                <div class="subtotal-value">{{ formatMoney(line.total_price) }} <span class="currency">DA</span></div>
              </td>
              <td class="action-cell text-center">
                <button
                  type="button"
                  class="delete-btn-pos"
                  @click="removeProduct(line.product_id)"
                  :title="$t('remove-item')"
                >
                  <i class="ri-delete-bin-line"></i>
                </button>
              </td>
            </tr>
            <tr v-if="cartLines.length === 0" class="empty-state-row">
              <td colspan="6" class="text-center py-5">
                <div class="empty-cart-state">
                  <div class="empty-cart-icon">🛒</div>
                  <p class="empty-cart-text">{{ $t('cart-empty') }}</p>
                  <p class="empty-cart-subtext">{{ $t('cart-empty-subtext') }}</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <!-- Total Display - Bottom Right of table container -->
      <div class="d-flex justify-content-end mt-4">
        <div class="total-display-container">
          <div class="total-display">
            <div class="total-label">TOTAL</div>
            <div class="total-amount">{{ formatMoney(grandTotal) }} DA</div>
            <button
              class="btn-submit-sale"
              type="button"
              @click="handleSubmit"
              :disabled="cartLines.length === 0 || orderService.isCreatingSale.value"
            >
              Submit Sale
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'

import { useProductsQuery } from '../../../composables/db/products/useGetProductsDb'
import { useOrderService } from '../../../composables/services/useOrderService'
import self from '@/composables/localStore/useSelf'

import QuantityCounter from './QuantityCounter.vue'
import UInput from '@/components/UI/UInput.vue'

type Product = {
  id: string
  name: string
  code: string
  bar_code: string | null
  price: number
  cost_price: number | null
}

type CartLine = {
  product_id: string
  name: string
  code: string
  unit_price: number
  unit_cost_price: number | null
  qte: number
  total_price: number
}

// Initialize services
const { q: productsQuery } = useProductsQuery()
const orderService = useOrderService()

// Refs
const searchQuery = ref('')
const cartLines = ref<CartLine[]>([])
const showSuggestions = ref(false)
const focusedProductId = ref<string | null>(null)
const rowRefs = ref<Map<string, HTMLElement>>(new Map())
const searchInputRef = ref<HTMLElement | null>(null)
const barcodeBuffer = ref('')
const barcodeTimer = ref<number | null>(null)
// Computed - Get products from database
const products = computed<Product[]>(() => {
  if (!productsQuery.rows.value) return []

  return productsQuery.rows.value.map((p: any) => ({
    id: p.id,
    name: p.name || '',
    code: p.code || '',
    bar_code: p.bar_code || null,
    price: Number(p.price || 0),
    cost_price: p.cost_price ? Number(p.cost_price) : null
  }))
})

// Computed - Filter products based on search query
const filteredProducts = computed(() => {
  if (!searchQuery.value.trim()) return []

  const query = searchQuery.value.toLowerCase().trim()
  return products.value
    .filter((p) => {
      return (
        p.name.toLowerCase().includes(query) ||
        p.code.toLowerCase().includes(query) ||
        (p.bar_code && p.bar_code.toLowerCase().includes(query))
      )
    })
    .slice(0, 10)
})

// Computed - Calculate grand total
const grandTotal = computed(() => {
  return cartLines.value.reduce((sum, line) => sum + line.total_price, 0)
})

// Methods
const formatMoney = (amount: number) => {
  return Number(amount || 0).toFixed(2)
}

const onSearchInput = () => {
  showSuggestions.value = searchQuery.value.trim().length > 0
}

const handleEnterKey = () => {
  // Always try to add product first when Enter is pressed in search
  if (searchQuery.value.trim()) {
    // Try to find exact match by barcode or code first
    const exactMatch = products.value.find(
      (p) =>
        (p.bar_code && p.bar_code.toLowerCase() === searchQuery.value.toLowerCase().trim()) ||
        p.code.toLowerCase() === searchQuery.value.toLowerCase().trim()
    )
    
    if (exactMatch) {
      addProduct(exactMatch)
      return
    }
    
    // Otherwise, add first filtered product if available
    if (filteredProducts.value.length > 0) {
      addProduct(filteredProducts.value[0])
      return
    }
  }
  
  // Only submit sale if search is empty and cart has items
  // This allows Enter to submit when explicitly intended
  if (cartLines.value.length > 0 && !searchQuery.value.trim()) {
    handleSubmit()
  }
}

const setRowRef = (el: any, productId: string) => {
  if (el) {
    rowRefs.value.set(productId, el)
  } else {
    rowRefs.value.delete(productId)
  }
}

const scrollToRow = (productId: string) => {
  nextTick(() => {
    const rowElement = rowRefs.value.get(productId)
    if (rowElement) {
      rowElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  })
}

const addProduct = (product: Product) => {
  const existingLine = cartLines.value.find((l) => l.product_id === product.id)

  if (existingLine) {
    updateQuantity(product.id, existingLine.qte + 1)
  } else {
    cartLines.value.push({
      product_id: product.id,
      name: product.name,
      code: product.code,
      unit_price: product.price,
      unit_cost_price: product.cost_price,
      qte: 1,
      total_price: product.price
    })
  }

  // Focus on the added/updated product
  focusedProductId.value = product.id
  scrollToRow(product.id)

  searchQuery.value = ''
  showSuggestions.value = false
}

const updateQuantity = (productId: string, newQty: number) => {
  const qty = Math.max(1, Number(newQty || 1))
  cartLines.value = cartLines.value.map((line) => {
    if (line.product_id === productId) {
      return {
        ...line,
        qte: qty,
        total_price: line.unit_price * qty
      }
    }
    return line
  })
}

const adjustFocusedQuantity = (delta: number) => {
  if (!focusedProductId.value) return
  
  const focusedLine = cartLines.value.find(l => l.product_id === focusedProductId.value)
  if (focusedLine) {
    const newQty = Math.max(1, focusedLine.qte + delta)
    updateQuantity(focusedProductId.value, newQty)
  }
}

const navigateFocus = (direction: 'up' | 'down') => {
  if (cartLines.value.length === 0) return
  
  const currentIndex = cartLines.value.findIndex(l => l.product_id === focusedProductId.value)
  
  if (currentIndex === -1) {
    // No focus, set to first or last
    focusedProductId.value = direction === 'down' 
      ? cartLines.value[0].product_id 
      : cartLines.value[cartLines.value.length - 1].product_id
  } else {
    let newIndex: number
    if (direction === 'down') {
      newIndex = currentIndex < cartLines.value.length - 1 ? currentIndex + 1 : 0
    } else {
      newIndex = currentIndex > 0 ? currentIndex - 1 : cartLines.value.length - 1
    }
    focusedProductId.value = cartLines.value[newIndex].product_id
  }
  
  if (focusedProductId.value) {
    scrollToRow(focusedProductId.value)
  }
}

const handleBarcodeInput = (event: KeyboardEvent) => {
  // If user is typing in the search input, let it handle normally
  if (event.target instanceof HTMLInputElement && event.target.type === 'text') {
    // Reset buffer when user manually types
    if (barcodeTimer.value) {
      clearTimeout(barcodeTimer.value)
      barcodeTimer.value = null
    }
    barcodeBuffer.value = ''
    return false
  }
  
  // Detect barcode scanner input (rapid character input followed by Enter)
  // Barcode scanners typically send characters very quickly (within 50-100ms)
  
  if (event.key === 'Enter' && barcodeBuffer.value.trim()) {
    // Barcode scan detected - add product
    event.preventDefault()
    const barcode = barcodeBuffer.value.trim()
    
    // Find product by barcode or code
    const product = products.value.find(
      (p) =>
        (p.bar_code && p.bar_code.toLowerCase() === barcode.toLowerCase()) ||
        p.code.toLowerCase() === barcode.toLowerCase()
    )
    
    if (product) {
      addProduct(product)
    } else {
      // If no product found, set it in search input for user to see
      searchQuery.value = barcode
      if (searchInputRef.value) {
        const input = searchInputRef.value.querySelector('input') as HTMLInputElement
        if (input) {
          input.focus()
        }
      }
    }
    
    // Clear buffer
    barcodeBuffer.value = ''
    if (barcodeTimer.value) {
      clearTimeout(barcodeTimer.value)
      barcodeTimer.value = null
    }
    return true
  }
  
  // If it's a printable character and not in an input, capture for barcode
  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    barcodeBuffer.value += event.key
    
    // Clear buffer after 200ms of no input (normal typing would be slower)
    // Barcode scanners send all characters within 50-100ms
    if (barcodeTimer.value) {
      clearTimeout(barcodeTimer.value)
    }
    barcodeTimer.value = window.setTimeout(() => {
      barcodeBuffer.value = ''
    }, 200)
    
    // Focus search input and show the barcode being scanned
    if (searchInputRef.value) {
      const input = searchInputRef.value.querySelector('input') as HTMLInputElement
      if (input) {
        input.focus()
        input.value = barcodeBuffer.value
        searchQuery.value = barcodeBuffer.value
      }
    }
  }
  
  return false
}

const handleKeyDown = (event: KeyboardEvent) => {
  // Handle barcode input first
  if (handleBarcodeInput(event)) {
    return
  }
  
  // Don't handle navigation keys if user is typing in input (except when it's barcode)
  if (event.target instanceof HTMLInputElement && event.target.type === 'text') {
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (event.shiftKey || event.ctrlKey) {
      // Adjust quantity up
      adjustFocusedQuantity(1)
    } else {
      // Navigate up
      navigateFocus('up')
    }
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (event.shiftKey || event.ctrlKey) {
      // Adjust quantity down
      adjustFocusedQuantity(-1)
    } else {
      // Navigate down
      navigateFocus('down')
    }
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    // Increase quantity
    adjustFocusedQuantity(1)
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    // Decrease quantity
    adjustFocusedQuantity(-1)
  } else if (event.key === 'Enter') {
    // Only submit if explicitly pressing Enter (not from barcode scanner)
    // and not in an input field
    if (!(event.target instanceof HTMLInputElement)) {
      event.preventDefault()
      if (cartLines.value.length > 0 && !orderService.isCreatingSale.value) {
        handleSubmit()
      }
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  // Auto-focus search input on mount
  nextTick(() => {
    if (searchInputRef.value) {
      const input = searchInputRef.value.querySelector('input') as HTMLInputElement
      if (input) {
        input.focus()
      }
    }
  })
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
  if (barcodeTimer.value) {
    clearTimeout(barcodeTimer.value)
  }
})

const removeProduct = (productId: string) => {
  cartLines.value = cartLines.value.filter((l) => l.product_id !== productId)
  
  // If removed product was focused, focus on another one
  if (focusedProductId.value === productId) {
    if (cartLines.value.length > 0) {
      focusedProductId.value = cartLines.value[cartLines.value.length - 1].product_id
    } else {
      focusedProductId.value = null
    }
  }
}

const handleSubmit = () => {
  if (cartLines.value.length === 0) {
    alert('Please add products before completing the sale')
    return
  }

  if (orderService.isCreatingSale.value) return

  orderService.createSale({
    lines: cartLines.value.map((line) => ({
      product_id: line.product_id,
      qte: line.qte,
      unit_price: line.unit_price,
      total_price: line.total_price,
      unit_cost_price: line.unit_cost_price
    })),
    total: grandTotal.value,
    paid: grandTotal.value,
    reduction: 0,
    payment_method: 'cash'
  })
}

// Store cart data for receipt printing after sale
const savedCartForReceipt = ref<{
  lines: CartLine[]
  total: number
  orderId?: string
  orderDate?: string
} | null>(null)

// Watch for successful sale creation
watch(
  () => orderService.upsertOrderlinesDb.isSuccess.value,
  async (isSuccess: boolean) => {
    if (isSuccess) {
      // Get the created order information
      const order = orderService.upsertOrdersDb.data.value?.[0]
      const orderId = order?.id
      const orderDate = order?.date

      // Save cart data for receipt before clearing
      savedCartForReceipt.value = {
        lines: [...cartLines.value],
        total: grandTotal.value,
        orderId,
        orderDate
      }

      // Clear cart and reset
      cartLines.value = []
      searchQuery.value = ''
      focusedProductId.value = null

      // Ask if user wants to print receipt
      const wantsReceipt = confirm('Sale completed successfully!\n\nWould you like to print the receipt?')
      
      if (wantsReceipt && savedCartForReceipt.value) {
        // Print receipt with saved cart data
        await printReceiptWithData(savedCartForReceipt.value)
        savedCartForReceipt.value = null
      }
    }
  }
)

const printReceiptWithData = async (receiptData: {
  lines: CartLine[]
  total: number
  orderId?: string
  orderDate?: string
}) => {
  // Create receipt HTML
  const store = self.value.current_store
  const warehouse = self.value.current_warehouse
  const currentUser = self.value.current_user
  
  const receiptDate = receiptData.orderDate
    ? new Date(receiptData.orderDate).toLocaleString('en-US', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit', 
        hour: '2-digit', 
        minute: '2-digit' 
      })
    : new Date().toLocaleString('en-US', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit', 
        hour: '2-digit', 
        minute: '2-digit' 
      })

  const receiptNumber = receiptData.orderId
    ? `#${receiptData.orderId.substring(0, 8).toUpperCase()}`
    : `#${Date.now().toString().substring(5)}`

  const storeName = store?.name || warehouse?.name || 'Store'
  const storeAddress = store?.address || warehouse?.address || ''
  const storePhone = store?.phone || warehouse?.phone || ''
  const cashierName = currentUser?.name || 'Cashier'

  let receiptHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Receipt</title>
      <style>
        @media print {
          @page {
            size: 80mm auto;
            margin: 0;
          }
          body {
            margin: 0;
            padding: 10px;
          }
        }
        body {
          font-family: 'Courier New', monospace;
          font-size: 12px;
          width: 70mm;
          margin: 0 auto;
          padding: 10px;
          background: white;
        }
        .receipt-header {
          text-align: center;
          border-bottom: 1px dashed #000;
          padding-bottom: 10px;
          margin-bottom: 10px;
        }
        .receipt-title {
          font-size: 18px;
          font-weight: bold;
          margin-bottom: 5px;
        }
        .receipt-info {
          font-size: 10px;
          margin: 3px 0;
        }
        .receipt-section {
          margin: 10px 0;
          border-bottom: 1px dashed #000;
          padding-bottom: 10px;
        }
        .receipt-items {
          margin: 10px 0;
        }
        .receipt-item {
          margin: 8px 0;
          font-size: 11px;
        }
        .item-name {
          font-weight: bold;
          margin-bottom: 2px;
        }
        .item-details {
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          color: #666;
        }
        .receipt-total {
          text-align: right;
          margin-top: 10px;
          padding-top: 10px;
          border-top: 2px solid #000;
        }
        .total-line {
          margin: 5px 0;
          font-size: 12px;
        }
        .total-amount {
          font-size: 16px;
          font-weight: bold;
          margin-top: 5px;
        }
        .receipt-footer {
          text-align: center;
          margin-top: 20px;
          padding-top: 10px;
          border-top: 1px dashed #000;
          font-size: 10px;
        }
        .divider {
          border-top: 1px dashed #000;
          margin: 10px 0;
        }
      </style>
    </head>
    <body>
      <div class="receipt-header">
        <div class="receipt-title">${storeName}</div>
        ${storeAddress ? `<div class="receipt-info">${storeAddress}</div>` : ''}
        ${storePhone ? `<div class="receipt-info">Tel: ${storePhone}</div>` : ''}
      </div>

      <div class="receipt-section">
        <div class="receipt-info"><strong>Receipt:</strong> ${receiptNumber}</div>
        <div class="receipt-info"><strong>Date:</strong> ${receiptDate}</div>
        <div class="receipt-info"><strong>Cashier:</strong> ${cashierName}</div>
      </div>

      <div class="receipt-items">
        <div class="divider"></div>
        ${receiptData.lines.map(line => `
          <div class="receipt-item">
            <div class="item-name">${line.name}</div>
            <div class="item-details">
              <span>${line.qte} x ${formatMoney(line.unit_price)} DA</span>
              <span>${formatMoney(line.total_price)} DA</span>
            </div>
          </div>
        `).join('')}
        <div class="divider"></div>
      </div>

      <div class="receipt-total">
        <div class="total-line">
          <strong>Total: ${formatMoney(receiptData.total)} DA</strong>
        </div>
        <div class="total-line" style="font-size: 10px; color: #666;">
          Payment: Cash
        </div>
      </div>

      <div class="receipt-footer">
        <div>Thank you for your purchase!</div>
        <div style="margin-top: 5px;">Please come again</div>
      </div>
    </body>
    </html>
  `

  // Create a hidden iframe for printing
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  // Write HTML to iframe
  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document
  if (!iframeDoc) {
    alert('Unable to print receipt. Please check your browser settings.')
    document.body.removeChild(iframe)
    return
  }

  iframeDoc.open()
  iframeDoc.write(receiptHTML)
  iframeDoc.close()

  // Wait for content to load, then print
  iframe.onload = () => {
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } catch (error) {
        console.error('Print error:', error)
        alert('Unable to print receipt. Please check your browser settings.')
      }
      
      // Clean up iframe after printing
      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe)
        }
      }, 1000)
    }, 100)
  }

  // Fallback: if onload doesn't fire, try printing after a delay
  setTimeout(() => {
    if (iframe.parentNode) {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } catch (error) {
        console.error('Print error:', error)
      }
      
      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe)
        }
      }, 1000)
    }
  }, 500)
}
</script>

<style scoped>
.simple-pos-container {
  width: 100%;
  height: 100%;
  padding: 1rem;
}

.search-bar-section {
  flex-shrink: 0;
}

.suggestions-dropdown {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 1000;
  max-height: 400px;
  overflow-y: auto;
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 4px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.suggestion-item {
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
}

.suggestion-item:last-child {
  border-bottom: none;
}

.suggestion-item:hover {
  background-color: #f8f9fa;
}

.table-container {
  border: 1px solid #e0e0e0;
  padding: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.table-responsive {
  width: 100%;
  height: 100%;
  overflow: auto;
  min-height: 0;
  flex: 1 1 auto;
}

.pos-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  display: table;
}

.pos-table thead {
  background: linear-gradient(135deg, #0d9488 0%, #14b8a6 100%);
  position: sticky;
  top: 0;
  z-index: 10;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.pos-table thead th {
  padding: 8px 16px;
  border-bottom: none;
  font-weight: 600;
  color: #ffffff;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  font-size: 12px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.pos-table thead th:nth-child(1) {
  width: 25%;
}

.pos-table thead th:nth-child(2) {
  width: 15%;
}

.pos-table thead th:nth-child(3) {
  width: 12%;
}

.pos-table thead th:nth-child(4) {
  width: 15%;
}

.pos-table thead th:nth-child(5) {
  width: 15%;
}

.pos-table thead th:nth-child(6) {
  width: 8%;
}

.pos-table tbody {
  display: table-row-group;
  background-color: #ffffff;
}

.pos-table tbody tr {
  border-bottom: 1px solid #f0f0f0;
  transition: all 0.2s ease;
  display: table-row;
  background-color: #ffffff;
}

.pos-table tbody tr.table-row:hover {
  background-color: #f8f9ff;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.1);
}

.pos-table tbody tr.focused-row {
  background-color: #e6f3ff !important;
  border-left: 4px solid #0d9488;
  box-shadow: 0 2px 8px rgba(13, 148, 136, 0.15);
}

.pos-table tbody tr.focused-row:hover {
  background-color: #d6e9ff !important;
}

.pos-table tbody tr:last-child {
  border-bottom: none;
}

.pos-table tbody td {
  padding: 8px 16px;
  vertical-align: middle;
  overflow: hidden;
  text-overflow: ellipsis;
}

.product-cell .product-name {
  font-weight: 600;
  color: #212529;
  font-size: 15px;
  line-height: 1.4;
}

.code-cell .product-code {
  color: #6c757d;
  font-size: 13px;
  font-family: 'Courier New', monospace;
  background: #f8f9fa;
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-block;
}

.price-cell .price-value {
  font-weight: 700;
  color: #495057;
  font-size: 15px;
}

.price-cell .currency {
  font-size: 12px;
  color: #6c757d;
  font-weight: 500;
}

.subtotal-cell .subtotal-value {
  font-weight: 700;
  color: #667eea;
  font-size: 16px;
}

.subtotal-cell .currency {
  font-size: 13px;
  color: #667eea;
  font-weight: 600;
}

.action-cell {
  padding: 12px !important;
}

.delete-btn-pos {
  background: #fee;
  border: none;
  border-radius: 8px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #dc3545;
  font-size: 18px;
  padding: 0;
}

.delete-btn-pos:hover {
  background: #fcc;
  transform: scale(1.1);
  box-shadow: 0 2px 8px rgba(220, 53, 69, 0.3);
}

.delete-btn-pos:active {
  transform: scale(0.95);
}

.empty-state-row td {
  padding: 60px 20px !important;
}

.empty-cart-state {
  padding: 40px 20px;
}

.empty-cart-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-cart-text {
  font-size: 18px;
  font-weight: 600;
  color: #495057;
  margin-bottom: 8px;
}

.empty-cart-subtext {
  font-size: 14px;
  color: #6c757d;
  margin: 0;
}

.total-display-container {
  min-width: 280px;
}

.total-display {
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 20px 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  text-align: center;
}

.total-label {
  font-size: 11px;
  font-weight: 600;
  color: #6c757d;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}

.total-amount {
  font-size: 90px !important;
  font-weight: 700;
  color: #dc3545;
  margin-bottom: 16px;
  line-height: 1.2;
}

.btn-submit-sale {
  width: 100%;
  padding: 12px 24px;
  background-color: #212529;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.btn-submit-sale:hover:not(:disabled) {
  background-color: #000000;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

.btn-submit-sale:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.btn-submit-sale:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background-color: #6c757d;
}

.btn-print-receipt {
  padding: 12px 24px;
  background-color: #0d9488;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-print-receipt:hover:not(:disabled) {
  background-color: #14b8a6;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(13, 148, 136, 0.3);
}

.btn-print-receipt:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.btn-print-receipt:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background-color: #6c757d;
}

.btn-print-receipt i {
  font-size: 16px;
}

@media only screen and (max-width: 767px) {
  .total-display-container {
    width: 100%;
    min-width: auto;
  }

  .total-display {
    padding: 16px 20px;
  }

  .total-amount {
    font-size: 24px;
  }

  .pos-table thead th,
  .pos-table tbody td {
    padding: 12px 8px;
    font-size: 13px;
  }
}
</style>
