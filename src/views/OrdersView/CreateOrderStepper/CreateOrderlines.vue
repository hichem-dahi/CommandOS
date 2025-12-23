<template>
  <div class="py-2">
    <!-- Quick Search/Scan Input -->
    <div class="mb-4 position-relative">
      <v-text-field
        v-model="quickSearchQuery"
        density="compact"
        variant="outlined"
        :label="$t('product')"
        placeholder="Scan barcode or search product by name/code..."
        prepend-inner-icon="mdi-magnify"
        clearable
        hide-details
        @input="onQuickSearchInput"
        @keydown.enter.prevent="handleQuickSearchEnter"
      />
      
      <!-- Suggestions Dropdown -->
      <v-card
        v-if="showQuickSuggestions && filteredQuickProducts.length > 0"
        class="position-absolute mt-1"
        style="z-index: 1000; width: 100%; max-height: 300px; overflow-y: auto"
        elevation="4"
      >
        <v-list density="compact">
          <v-list-item
            v-for="product in filteredQuickProducts"
            :key="product.id"
            @click="selectProductFromQuickSearch(product)"
            class="cursor-pointer"
          >
            <template v-slot:prepend>
              <v-icon>mdi-package-variant</v-icon>
            </template>
            <v-list-item-title>{{ product.name }}</v-list-item-title>
            <v-list-item-subtitle>
              {{ product.code }}{{ product.bar_code ? ' • ' + product.bar_code : '' }}
            </v-list-item-subtitle>
            <template v-slot:append>
              <div class="d-flex flex-column align-end">
                <span class="text-success font-weight-bold">{{ formatPrice(product.price) }} DA</span>
                <span v-if="product.qty !== undefined" class="text-caption text-medium-emphasis">
                  Stock: {{ product.qty }}
                </span>
              </div>
            </template>
          </v-list-item>
        </v-list>
      </v-card>
    </div>

    <OrderlineForm
      v-for="(line, i) in orderlinesForm"
      :key="line.id || i"
      class="my-4"
      v-model="orderlinesForm[i]"
      :is-new="i === 0"
      :products="products"
      :availableProducts="availableProducts"
      @delete="deleteOrderline"
    />

    <v-btn
      class="mt-6"
      size="small"
      block
      variant="text"
      :text="$t('add')"
      :append-icon="mdiPlus"
      @click="addEmptyOrderline"
    />
  </div>
  <slot name="actions" :v="$v"></slot>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import useVuelidate from '@vuelidate/core'
import { mdiPlus } from '@mdi/js'

import self from '@/composables/localStore/useSelf'

import { useProductsQuery, type ProductData } from '@/composables/db/products/useGetProductsDb'

import OrderlineForm from '@/views/OrdersView/OrderlineForm.vue'

import { orderlinesForm } from './state'
import type { Tables } from '@/types/database.types'

const $v = useVuelidate()

const { q: productsQuery } = useProductsQuery()

const products = computed(() => (productsQuery?.rows.value || []) as unknown as ProductData[])

const availableProducts = computed(() =>
  products.value.filter((e) => {
    const alreadySelected = orderlinesForm.value?.map((ol) => ol.product_id)
    return !alreadySelected?.includes(e.id)
  })
)

// Quick search functionality
const quickSearchQuery = ref('')
const showQuickSuggestions = ref(false)

const filteredQuickProducts = computed(() => {
  if (!quickSearchQuery.value.trim()) return []
  
  const query = quickSearchQuery.value.toLowerCase().trim()
  return availableProducts.value
    .filter((product) => {
      const nameMatch = product.name?.toLowerCase().includes(query) || false
      const codeMatch = product.code?.toLowerCase().includes(query) || false
      const barcodeMatch = product.bar_code?.toLowerCase().includes(query) || false
      return nameMatch || codeMatch || barcodeMatch
    })
    .slice(0, 10) // Limit to 10 suggestions
})

function onQuickSearchInput() {
  showQuickSuggestions.value = quickSearchQuery.value.trim().length > 0
}

function handleQuickSearchEnter() {
  if (filteredQuickProducts.value.length > 0) {
    selectProductFromQuickSearch(filteredQuickProducts.value[0])
  }
}

function selectProductFromQuickSearch(product: ProductData) {
  // Check if product is already in orderlines
  const existingLine = orderlinesForm.value?.find((ol) => ol.product_id === product.id)
  
  if (existingLine) {
    // Increment quantity if product already exists
    existingLine.qte = (existingLine.qte || 0) + 1
    existingLine.total_price = (existingLine.unit_price || 0) * (existingLine.qte || 0)
  } else {
    // Find empty orderline or create new one
    const emptyOrderline = orderlinesForm.value?.find((ol) => !ol.product_id)
    
    const newOrderline = {
      product_id: product.id,
      qte: 1,
      unit_price: Number(product.price || 0),
      unit_cost_price: product.cost_price ? Number(product.cost_price) : null,
      total_price: Number(product.price || 0),
      order_id: '',
      store_id: self.value.current_store?.id || ''
    }
    
    if (emptyOrderline) {
      Object.assign(emptyOrderline, newOrderline)
    } else {
      orderlinesForm.value?.push(newOrderline)
    }
  }
  
  // Clear search
  quickSearchQuery.value = ''
  showQuickSuggestions.value = false
}

function formatPrice(price: number | null | undefined): string {
  if (!price) return '0.00'
  return Number(price).toFixed(2)
}

function addEmptyOrderline() {
  orderlinesForm.value.push({
    product_id: '',
    qte: 0,
    unit_price: 0,
    total_price: 0,
    order_id: '',
    store_id: self.value.current_store?.id || '',
    unit_cost_price: null
  })
}

function deleteOrderline(orderLine: Tables<'order_lines'>) {
  const index = orderlinesForm.value?.indexOf(orderLine) || 0
  orderlinesForm.value?.splice(index, 1)
}

// Close suggestions when clicking outside
function handleClickOutside(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (!target.closest('.position-relative')) {
    showQuickSuggestions.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.cursor-pointer {
  cursor: pointer;
}

.cursor-pointer:hover {
  background-color: rgba(0, 0, 0, 0.04);
}
</style>
