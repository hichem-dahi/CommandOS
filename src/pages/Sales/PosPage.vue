<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition">
    <div class="pos-content p-4" style="overflow-y: auto">
      <SimplePosContent v-model:order="order" v-model:orderlines="orderlines">
        <template #action="{ v }">
          <button
            class="btn style-one d-inline-block transition border-0 fw-medium text-white rounded-1 fs-lg-16"
            type="submit"
            @click="handleSubmit(v)"
            :disabled="orderService.isCreatingSale.value"
          >
            Submit Sale
          </button>
        </template>
      </SimplePosContent>
    </div>
    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
  <!-- Print choice modal -->
  <div
    v-if="showPrintModal"
    class="modal fade show d-block"
    tabindex="-1"
    role="dialog"
    aria-modal="true"
  >
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title text-title">Print Document</h5>
          <button type="button" class="btn-close" @click="closePrintModal"></button>
        </div>
        <div class="modal-body">
          <p class="mb-3">Sale created successfully.</p>
          <p class="mb-3">What would you like to print for this sale?</p>

          <div class="d-flex flex-column gap-2">
            <button
              type="button"
              class="btn style-one w-100"
              :disabled="printDisabled"
              @click="handlePrint()"
            >
              Print {{ currentDocLabel }}
            </button>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn style-four" @click="closePrintModal">Close</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Backdrop -->
  <div v-if="showPrintModal" class="modal-backdrop fade show"></div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { type Validation } from '@vuelidate/core'

import { useOrderService } from '@/composables/services/useOrderService'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import SimplePosContent from '../../components/Sales/Pos/SimplePosContent.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

import { clientForm, defaultOrderForm } from '@/views/OrdersView/CreateOrderStepper/state'

import type { TablesInsert } from '@/types/database.types'
import { DocumentType } from '@/models/models'

const documentTypes = [
  { label: 'Voucher', value: DocumentType.Voucher },
  { label: 'Delivery Note', value: DocumentType.DeliveryNote },
  { label: 'Invoice', value: DocumentType.Invoice }
]

const router = useRouter()
const orderService = useOrderService()

const showPrintModal = ref(false)
const orderlines = ref<TablesInsert<'order_lines'>[]>([])
const order = ref<TablesInsert<'orders'>>(defaultOrderForm())

const currentDocLabel = computed(() => {
  const doc = documentTypes.find((d) => d.value === order.value.document_type)
  return doc?.label || 'Voucher'
})

const handleSubmit = (v: Validation) => {
  v.order.$touch()
  if (v.order.$invalid) {
    return
  }

  if (orderlines.value.length === 0) {
    alert('Please add products before completing the sale')
    return
  }

  if (orderService.isCreatingSale.value) return

  orderService.createSale({
    lines:
      orderlines.value.map((line) => ({
        product_id: line.product_id,
        qte: line.qte,
        unit_price: line.unit_price,
        total_price: line.total_price,
        unit_cost_price: line.unit_cost_price
      })) || [],
    total: order.value.total_price,
    paid: order.value.paid_price,
    reduction: order.value.reduction || 0,
    payment_method: 'cash',
    client_id: order.value.client_id || null
  })
}

function handlePrint() {
  const order = orderService.upsertOrdersDb.data.value?.[0]
  const orderId = order?.id as string | undefined

  if (!orderId) {
    showPrintModal.value = false
    return
  }

  if (order.document_type === DocumentType.Invoice) {
    router.push({ name: 'invoice', params: { order_id: orderId } })
  } else if (order.document_type === DocumentType.Voucher) {
    router.push({ name: 'voucher', params: { order_id: orderId } })
  } else if (order.document_type === DocumentType.DeliveryNote) {
    if (clientForm.value.rc) {
      router.push({ name: 'invoice', params: { order_id: orderId } })
    } else router.push({ name: 'voucher', params: { order_id: orderId } })
  }
  showPrintModal.value = false
}

function closePrintModal() {
  showPrintModal.value = false
}

watch(
  () => orderService.upsertOrderlinesDb.isSuccess.value,
  (isSuccess: boolean) => {
    if (isSuccess) {
      // Clear cart and reset
      orderlines.value = []
      order.value = defaultOrderForm()
      showPrintModal.value = true
    }
  }
)
</script>
