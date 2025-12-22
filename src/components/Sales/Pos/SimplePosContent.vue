<template>
  <div class="simple-pos-container rounded p-4">
    <!-- Search Bar -->
    <div class="mb-4">
      <div class="position-relative" style="width: 50%;">
        <UInput
          v-model="searchQuery"
          type="text"
          placeholder="Scan barcode or search product by name/code..."
          @input="onSearchInput"
          @keydown.enter.prevent="handleEnterKey"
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
    <div class="mt-5 bg-white pa-4 rounded shadow-sm">
      <div class="table-responsive">
        <table class="table text-nowrap align-middle mb-0 w-100">
          <thead>
            <tr>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0 ls-1">PRODUCT</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">PRODUCT CODE</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">PRICE</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">QUANTITY</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">SUBTOTAL</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1 text-end pe-0">
                DELETE
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in cartLines" :key="line.product_id">
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph ps-0">
                {{ line.name }}
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ line.code }}
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ formatMoney(line.unit_price) }}
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <QuantityCounter
                  :model-value="line.qte"
                  :min="1"
                  @update:modelValue="(val) => updateQuantity(line.product_id, val)"
                />
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ formatMoney(line.total_price) }}
              </td>
              <td class="shadow-none lh-1 text-end pe-0">
                <div class="button-group style-two ms-auto d-flex flex-wrap align-items-center">
                  <button
                    type="button"
                    class="delete-btn"
                    @click="removeProduct(line.product_id)"
                  >
                    <img src="../../../assets/img/icons/close.svg" alt="Image" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="cartLines.length === 0">
              <td colspan="6" class="text-center text-muted py-5">
                <!-- Empty state - table header still visible -->
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <!-- Total Display - Bottom Right of table container -->
      <div class="d-flex justify-content-end mt-3">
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
import { ref, computed, watch } from 'vue'

import { useProductsQuery } from '../../../composables/db/products/useGetProductsDb'
import { useOrderService } from '../../../composables/services/useOrderService'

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
  // If cart has items, submit the sale
  if (cartLines.value.length > 0) {
    handleSubmit()
    return
  }
  
  // Otherwise, add product from search if available
  if (filteredProducts.value.length === 1) {
    addProduct(filteredProducts.value[0])
  } else if (filteredProducts.value.length > 0) {
    addProduct(filteredProducts.value[0])
  }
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

const removeProduct = (productId: string) => {
  cartLines.value = cartLines.value.filter((l) => l.product_id !== productId)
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

// Watch for successful sale creation
watch(
  () => orderService.upsertOrderlinesDb.isSuccess.value,
  (isSuccess: boolean) => {
    if (isSuccess) {
      // Clear cart and reset
      cartLines.value = []
      searchQuery.value = ''

      alert('Sale completed successfully!')
    }
  }
)
</script>

<style scoped>
.simple-pos-container {
  max-width: 1400px;
  margin: 0 auto;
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

.table-responsive {
  width: 100%;
  overflow-x: auto;
}

.table {
  min-width: 100%;
  table-layout: auto;
}

.total-display-container {
  /* No special positioning - part of normal flow */
}

.total-display {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  padding: 12px 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  min-width: 200px;
  text-align: center;
}

.total-label {
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
}

.total-amount {
  font-size: 24px;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 10px;
  line-height: 1.2;
}

.btn-submit-sale {
  width: 100%;
  padding: 8px 16px;
  background-color: #ffffff;
  color: #667eea;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.btn-submit-sale:hover:not(:disabled) {
  background-color: #f0f0f0;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.btn-submit-sale:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media only screen and (max-width: 767px) {
  .total-display-container {
    width: 100%;
    margin-top: 16px;
  }

  .total-display {
    min-width: auto;
    padding: 10px 14px;
  }

  .total-amount {
    font-size: 20px;
  }
}
</style>
