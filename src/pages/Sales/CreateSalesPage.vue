<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden mx-auto">
    <BreadcrumbMenu pageTitle="Create Sales" />

    <SimplePosContent v-model:order="order" v-model:orderlines="orderlines">
      <template #top>
        <div class="mb-3">
          <label class="fw-medium mb-2 d-block">Document Type</label>

          <div class="d-flex gap-4">
            <div
              v-for="doc in documentTypes"
              :key="doc.value"
              class="checkbox style-two position-relative"
            >
              <input
                class="form-check-input"
                type="radio"
                name="document_type"
                :id="doc.label"
                :value="doc.value"
                v-model="order.document_type"
                :disabled="!isClientSelected && doc.value !== DocumentType.Voucher"
              />

              <label
                class="form-check-label"
                :for="doc.label"
                data-bs-toggle="tooltip"
                data-bs-placement="top"
                :title="
                  !isClientSelected && doc.value !== DocumentType.Voucher
                    ? 'Select a client to enable this document'
                    : ''
                "
              >
                {{ doc.label }}
              </label>
            </div>
          </div>
          {{ order.document_type }}
          <!-- Delivery form, required for Delivery Note -->
          <div v-if="order.document_type === DocumentType.DeliveryNote" class="mt-4">
            <DeliveryForm v-model:delivery="deliveryForm" />
          </div>
        </div>
      </template>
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
    <div class="flex-grow-1 mt-5"></div>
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

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'
import SimplePosContent from '@/components/Sales/Pos/SimplePosContent.vue'
import DeliveryForm from '@/components/Sales/Pos/DeliveryForm.vue'

import { useOrderService } from '@/composables/services/useOrderService'
import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'
import { clientForm, defaultOrderForm } from '@/views/OrdersView/CreateOrderStepper/state'

import type { TablesInsert, Tables } from '@/types/database.types'
import { DocumentType } from '@/models/models'

const router = useRouter()
const orderService = useOrderService()
const upsertDeliveriesDb = useUpsertDataDb<Tables<'deliveries'>>('deliveries')

const orderlines = ref<TablesInsert<'order_lines'>[]>([])
const order = ref<TablesInsert<'orders'>>(defaultOrderForm())

const showPrintModal = ref(false)

const deliveryForm = ref({
  driver_name: '',
  phone: '',
  license_plate: '',
  destination: ''
})

const documentTypes = [
  { label: 'Voucher', value: DocumentType.Voucher },
  { label: 'Delivery Note', value: DocumentType.DeliveryNote },
  { label: 'Invoice', value: DocumentType.Invoice }
]

const isClientSelected = computed(() => !!order.value.client_id)

const currentDocLabel = computed(() => {
  const doc = documentTypes.find((d) => d.value === order.value.document_type)
  return doc?.label || 'Voucher'
})

const printDisabled = computed(() => {
  const type = order.value.document_type
  const needsClient = type === DocumentType.Invoice || type === DocumentType.DeliveryNote
  return needsClient && !isClientSelected.value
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
  // If Delivery Note, upsert delivery first then create order with delivery_id
  if (order.value.document_type === DocumentType.DeliveryNote) {
    const { driver_name, phone, destination } = deliveryForm.value
    if (!driver_name || !phone || !destination) {
      alert('Please fill in all delivery information before submitting.')
      return
    }

    upsertDeliveriesDb
      .execute([
        {
          driver_name,
          phone,
          license_plate: deliveryForm.value.license_plate || '',
          destination,
          org_id: order.value.org_id,
          _synced: false
        }
      ])
      ?.then((result) => {
        const created = result?.data?.rows?.[0]
        const deliveryId = created?.id
        createSaleWithDelivery(deliveryId || null)
      })
  } else {
    createSaleWithDelivery(null)
  }
}

function createSaleWithDelivery(deliveryId: string | null) {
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
    client_id: order.value.client_id || null,
    delivery_id: deliveryId,
    document_type: order.value.document_type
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
