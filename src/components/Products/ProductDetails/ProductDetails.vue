<template>
  <div class="card border-0 shadow-none rounded-1 mb-40">
    <div class="card-body p-xl-60">
      <!-- Product Details Table Row -->
      <div class="row mb-4">
        <div class="col-12">
          <h5 class="mb-3">Product Details</h5>
          <div class="table-responsive">
            <table class="table single-product-table">
              <thead>
                <tr>
                  <th scope="col">Product Code</th>
                  <th scope="col">Product Name</th>
                  <th scope="col">Category</th>
                  <th scope="col">Price</th>
                  <th scope="col">Cost</th>
                  <th scope="col">Current Stock</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{{ product?.code }}</td>
                  <td>{{ product?.name }}</td>
                  <td>{{ product?.category }}</td>
                  <td>{{ product?.price }}</td>
                  <td>{{ product?.cost_price }}</td>
                  <td>
                    <span
                      class="badge fs-14 fw-semibold"
                      :class="(product?.qty || 0) > 0 ? 'badge-success' : 'badge-danger'"
                    >
                      {{ product?.qty || 0 }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Stock Movements Table Row -->
      <div class="row mb-4">
        <div class="col-12">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="mb-0">Stock Movement History</h5>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              data-bs-toggle="modal"
              data-bs-target="#stockAdjustmentModal"
            >
              <i class="ri-add-line me-1"></i>
              Adjust Stock
            </button>
          </div>
          <div class="table-responsive">
            <table class="table table-hover">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Change</th>
                  <th>Order #</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!stockMovements || stockMovements.length === 0">
                  <td colspan="4" class="text-center text-muted">No stock movements found</td>
                </tr>
                <tr v-for="movement in stockMovements" :key="movement.id">
                  <td>{{ formatDate(movement.date) }}</td>
                  <td>
                    <span
                      class="badge"
                      :class="movement.qte_change > 0 ? 'bg-success' : 'bg-danger'"
                    >
                      {{ movement.qte_change > 0 ? '+' : '' }}{{ movement.qte_change }}
                    </span>
                  </td>
                  <td>
                    <router-link
                      v-if="movement.order_id && movement.order_index"
                      :to="`/edit-sales/${movement.order_id}`"
                      class="text-decoration-none"
                    >
                      #{{ movement.order_index }}
                    </router-link>
                    <span v-else>-</span>
                  </td>
                  <td>
                    <span class="badge bg-secondary">
                      {{ movement.qte_change > 0 ? 'Stock In' : 'Sale' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Stock Adjustment Modal -->
  <div
    class="modal fade"
    id="stockAdjustmentModal"
    tabindex="-1"
    aria-labelledby="stockAdjustmentModalLabel"
    aria-hidden="true"
  >
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title" id="stockAdjustmentModalLabel">Adjust Stock</h5>
          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>
        <div class="modal-body">
          <div class="mb-3">
            <label class="form-label">Product</label>
            <input type="text" class="form-control" :value="product?.name" disabled />
          </div>
          <div class="mb-3">
            <label class="form-label">Current Stock</label>
            <input type="text" class="form-control" :value="product?.qty || 0" disabled />
          </div>
          <div class="mb-3">
            <label class="form-label">Adjustment Type</label>
            <select v-model="adjustmentType" class="form-select">
              <option value="add">Stock In (+)</option>
              <option value="remove">Stock Out (-)</option>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">Quantity</label>
            <input
              v-model.number="adjustmentQuantity"
              type="number"
              class="form-control"
              placeholder="Enter quantity"
              min="1"
            />
          </div>
          <div v-if="adjustmentError" class="alert alert-danger">{{ adjustmentError }}</div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            @click="handleStockAdjustment"
            :disabled="isAdjusting || !adjustmentQuantity || adjustmentQuantity <= 0"
          >
            <span v-if="isAdjusting">
              <span class="spinner-border spinner-border-sm me-2"></span>
              Adjusting...
            </span>
            <span v-else>Confirm Adjustment</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Barcode Modal -->
  <div
    class="modal fade"
    id="barcodeModal"
    tabindex="-1"
    aria-labelledby="barcodeModalLabel"
    aria-hidden="true"
  >
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title" id="barcodeModalLabel">Product Barcode</h5>
          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>
        <div class="modal-body">
          <div class="d-flex justify-content-center p-4">
            <BarcodeView
              v-if="product"
              v-model:barcode="barcode"
              :product="product"
              density="compact"
            />
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
          <button type="button" class="btn btn-primary" @click="printBarcode">
            <i class="ri-printer-line me-2"></i>
            Print
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { format } from 'date-fns'

import BarcodeView from '@/views/WarehouseView/modals/BarcodeView.vue'

import type { ProductData } from '@/composables/db/products/useGetProductsDb'
import { useStockMovementsQuery } from '@/composables/db/stockMovements/useGetStockMovementsDb'
import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'
import { useUpdateProductsQtyDb } from '@/composables/db/products/useUpdateProductsQtyDb'
import { createStockMovement } from '@/composables/useStockManage'
import type { Tables } from '@/types/database.types'

const props = defineProps<{
  product: ProductData | undefined
}>()

const barcode = ref<string | null>(props.product?.bar_code || null)

// Stock adjustment state
const adjustmentType = ref<'add' | 'remove'>('add')
const adjustmentQuantity = ref<number | null>(null)
const isAdjusting = ref(false)
const adjustmentError = ref<string | null>(null)

const upsertStockMovementsDb = useUpsertDataDb<Tables<'stock_movements'>>('stock_movements')
const updateProductsQtyDb = useUpdateProductsQtyDb()

// Get stock movements for this product
const { q: stockMovementsQuery, product_id } = useStockMovementsQuery()

// Update product_id when product changes
watch(
  () => props.product?.id,
  (newId) => {
    product_id.value = newId || null
  },
  { immediate: true }
)

// Compute stock movements
const stockMovements = computed(() => {
  return stockMovementsQuery.rows.value || []
})

// Update barcode when product changes
watch(
  () => props.product?.bar_code,
  (newBarcode) => {
    barcode.value = newBarcode || null
  },
  { immediate: true }
)

// Format date helper
const formatDate = (date: string) => {
  return format(new Date(date), 'dd/MM/yyyy HH:mm')
}

// Print barcode
const printBarcode = () => {
  window.print()
}

// Set up stock movement success handler
upsertStockMovementsDb.onSuccess((movements) => {
  console.log('Stock movements created:', movements)

  if (movements && movements.length > 0) {
    // Update product quantity
    const ids = movements.map((s) => s.id)
    console.log('Updating product quantities with IDs:', ids)
    updateProductsQtyDb.stockMovementsIds.value = ids
    updateProductsQtyDb.execute()
  }
})

// Set up product quantity update success handler
updateProductsQtyDb.onSuccess(() => {
  console.log('Product quantities updated successfully')

  // Reset form
  adjustmentQuantity.value = null
  adjustmentType.value = 'add'
  isAdjusting.value = false

  // Close modal - use setTimeout to ensure DOM is ready
  setTimeout(() => {
    const modal = document.getElementById('stockAdjustmentModal')
    if (modal) {
      const bsModal = (window as any).bootstrap.Modal.getInstance(modal)
      if (bsModal) {
        bsModal.hide()
      } else {
        // If no instance exists, create one and hide
        const newModal = new (window as any).bootstrap.Modal(modal)
        newModal.hide()
      }
    }
  }, 100)
})

// Handle stock adjustment
const handleStockAdjustment = async () => {
  if (!props.product || !adjustmentQuantity.value || adjustmentQuantity.value <= 0) {
    adjustmentError.value = 'Please enter a valid quantity'
    return
  }

  isAdjusting.value = true
  adjustmentError.value = null

  try {
    // Calculate the actual quantity change based on type
    const qteChange =
      adjustmentType.value === 'add' ? adjustmentQuantity.value : -adjustmentQuantity.value

    console.log('Creating stock movement:', { productId: props.product.id, qteChange })

    // Create stock movement
    const stockMovement = createStockMovement(props.product.id, qteChange)

    await upsertStockMovementsDb.execute([
      {
        ...stockMovement,
        _synced: false
      }
    ])
  } catch (error) {
    console.error('Error adjusting stock:', error)
    adjustmentError.value = 'Failed to adjust stock. Please try again.'
    isAdjusting.value = false
  }
}
</script>

<style scoped>
@media print {
  body * {
    visibility: hidden;
  }
  #barcodeModal,
  #barcodeModal * {
    visibility: visible;
  }
  #barcodeModal {
    position: absolute;
    left: 0;
    top: 0;
  }
}
</style>
