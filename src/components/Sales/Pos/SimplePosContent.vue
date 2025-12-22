<template>
  <div class="simple-pos-container rounded p-4">
    <!-- Search Bar -->
    <div class="mb-4">
      <div class="form-group d-flex align-items-end gap-2 mb-3">
        <div class="flex-grow-1">
          <label class="d-block fs-16 fw-semibold mb-3">Client</label>

          <select class="form-select bg-white border-0 fs-14" v-model="order.client_id">
            <option value="">Walk-in client</option>
            <option v-for="client in clients" :key="client.id" :value="client.id">
              {{ client.name }}
            </option>
          </select>
        </div>

        <button
          type="button"
          class="btn style-one d-inline-flex align-items-center gap-2"
          data-bs-toggle="modal"
          data-bs-target="#clientModal"
        >
          Add
          <img src="@/assets/img/icons/add-circle.svg" alt="Image" />
        </button>
      </div>

      <AddClientModal
        class="modal fade"
        id="clientModal"
        tabindex="-1"
        aria-labelledby="clientModalLabel"
        aria-hidden="true"
      />

      <label class="d-block fs-16 fw-semibold mb-3">Scan / Search Product</label>
      <div class="position-relative">
        <UInput
          v-model="searchQuery"
          type="text"
          placeholder="Scan barcode or search product by name/code..."
          @input="onSearchInput"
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
                  <span v-if="product.code">{{ product.code }}</span>
                  <span v-else-if="product.bar_code">{{ product.bar_code }}</span>
                </div>
              </div>
              <div class="fw-bold text-success">{{ formatMoney(product.price) }} DA</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Products Table -->
    <div class="mt-5 bg-white p-4 rounded shadow-sm">
      <h3 class="mb-5">Selected Products</h3>

      <div v-if="orderlinesItems.length === 0" class="alert alert-info">
        No products added yet. Search or scan to add products.
      </div>

      <div v-else>
        <div class="table-responsive">
          <table class="table text-nowrap align-middle w-100">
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
              <tr v-for="line in orderlinesItems" :key="line.product_id">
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
                      class="bg-transparent border-0 pt-0 py-0 px-2"
                      @click="removeProduct(line.product_id)"
                    >
                      <img src="../../../assets/img/icons/close.svg" alt="Image" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
    <div class="row mb-40 mt-4">
      <div class="col-xxl-10 col-lg-8 pe-xxl-8">
        <div class="row">
          <div class="col-md-6">
            <div class="form-group mb-25">
              <UInput
                label="Paye"
                v-model.number="order.paid_price"
                type="number"
                placeholder="Paid Amount"
              />
              <span
                class="percent-sign position-absolute rounded-1 text-center d-flex flex-column justify-content-center fw-semibold fs-16"
              >
                $
              </span>
            </div>
            <span v-if="$v.order.paid_price.$invalid" class="text-danger fs-12">
              Paid price must be between 0 and total price
            </span>
          </div>
          <div class="col-md-6">
            <div class="form-group mb-25">
              <UInput
                label="Reduction"
                v-model.number="order.reduction"
                type="number"
                placeholder="Reduction Amount"
              />
              <span
                class="percent-sign position-absolute rounded-1 text-center d-flex flex-column justify-content-center fw-semibold fs-16"
              >
                -$
              </span>
            </div>
            <span v-if="$v.order.reduction.$invalid" class="text-danger fs-12">
              Reduction must be between 0 and total price
            </span>
          </div>
        </div>
      </div>
      <div class="col-xxl-2 col-lg-4">
        <div class="card border-0 rounded-1 w-xxl-5 pt-4">
          <table class="table style-two">
            <tbody>
              <tr>
                <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">REDUCTION:</th>
                <td class="fs-14 fw-semibold lh-1 text-optional text-end">
                  {{ formatMoney(order.reduction || 0) }} DA
                </td>
              </tr>
              <tr>
                <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">PAYE:</th>
                <td class="fs-14 fw-semibold lh-1 text-green text-end">
                  {{ formatMoney(order.paid_price || 0) }} DA
                </td>
              </tr>

              <tr v-if="order.total_price - order.paid_price - (order.reduction || 0) > 0">
                <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">RESTANT:</th>
                <td class="fs-14 fw-semibold lh-1 text-red text-end">
                  {{ formatMoney(order.total_price - order.paid_price - (order.reduction || 0)) }}
                  DA
                </td>
              </tr>
              <tr>
                <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-semibold">TOTAL:</th>
                <td class="fs-14 fw-bold lh-1 text-purple text-end">
                  {{ formatMoney(order.total_price) }} DA
                </td>
              </tr>
            </tbody>
          </table>

          <slot name="action" :v="$v"> </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import useVuelidate from '@vuelidate/core'
import { minValue, maxValue, required } from '@vuelidate/validators'
import { useLiveQuery } from '@electric-sql/pglite-vue'

import { useProductsQuery } from '@/composables/db/products/useGetProductsDb'

import QuantityCounter from './QuantityCounter.vue'
import UInput from '@/components/UI/UInput.vue'
import AddClientModal from './AddClientModal.vue'

import {
  defaultOrderForm,
  clientForm,
  orderlinesForm
} from '@/views/OrdersView/CreateOrderStepper/state'

import self from '@/composables/localStore/useSelf'

import type { Tables, TablesInsert } from '@/types/database.types'

const order = defineModel<TablesInsert<'orders'>>('order', { default: defaultOrderForm })
const orderlines = defineModel<TablesInsert<'order_lines'>[]>('orderlines', { default: () => [] })

// Load clients for POS selector
const clientsQuery = useLiveQuery<Tables<'organizations'>>(
  'SELECT * FROM public.organizations WHERE _deleted = false AND org_id = $1;',
  [self.value.current_org?.id]
)
const clients = computed(() => clientsQuery.rows.value || [])

// Initialize services
const { q: productsQuery } = useProductsQuery()
// Computed - Calculate grand total

const rules = computed(() => ({
  order: {
    reduction: {
      required,
      minValue: minValue(0),
      maxValue: maxValue(order.value.total_price - (order.value?.paid_price ?? 0))
    },
    paid_price: {
      required,
      minValue: minValue(0),
      maxValue: maxValue(order.value.total_price - (order.value?.reduction ?? 0))
    }
  }
}))

const $v = useVuelidate(rules, { order })

// Refs
const searchQuery = ref('')
const showSuggestions = ref(false)
const lastBarcode = ref('')
const buffer = ref('')

// Computed - Get products from database
const products = computed(() => productsQuery.rows.value || [])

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

const orderlinesItems = computed(() => {
  return (
    orderlines.value?.map((line) => {
      const product = products.value.find((p) => p.id === line.product_id)

      return {
        ...line,
        name: product?.name || '',
        code: product?.code || ''
      }
    }) || []
  )
})

// Methods
const formatMoney = (amount: number) => {
  return Number(amount || 0).toFixed(2)
}

const onSearchInput = () => {
  showSuggestions.value = searchQuery.value.trim().length > 0
}

function scanProduct(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    if (buffer.value) {
      lastBarcode.value = buffer.value
      const product = products.value.find((p) => p.bar_code === lastBarcode.value)
      if (product) addProduct(product)
    }
    buffer.value = ''
    return
  }

  if (event.key.length === 1) {
    buffer.value += event.key
  }
}

onMounted(() => {
  document.addEventListener('keydown', scanProduct)
})

onUnmounted(() => {
  document.removeEventListener('keydown', scanProduct)
})

const addProduct = (product: Tables<'products'>) => {
  const existingLine = orderlines.value.find((l) => l.product_id === product.id)

  if (existingLine) {
    updateQuantity(product.id, existingLine.qte + 1)
  } else {
    orderlines.value = [
      ...orderlines.value,
      {
        product_id: product.id,
        unit_price: product.price,
        org_id: order.value.org_id,
        order_id: order.value.id || '',
        unit_cost_price: product.cost_price,
        qte: 1,
        total_price: product.price
      }
    ]
  }

  searchQuery.value = ''
  showSuggestions.value = false
}

const updateQuantity = (productId: string, newQty: number) => {
  const qty = Math.max(1, Number(newQty || 1))
  orderlines.value = orderlines.value.map((line) => {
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
  orderlines.value = orderlines.value.filter((l) => l.product_id !== productId)
}

watch(
  orderlines,
  (orderlines) => {
    order.value.total_price = Number(
      orderlines.reduce((sum, line) => sum + line.total_price, 0) || 0
    )
  },
  { deep: true }
)

watch(
  () => order.value.total_price,
  (newVal, oldVal) => {
    order.value.paid_price = Number(order.value.paid_price) + Number(newVal) - Number(oldVal)
  }
)
watch(
  () => order.value.reduction,
  (newVal) => {
    order.value.paid_price = order.value.total_price - Number(newVal)
  }
)
watch(clientForm, (newVal) => {
  order.value.client_id = newVal.id
})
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
</style>
