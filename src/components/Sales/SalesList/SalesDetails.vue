<template>
  <div
    class="modal fade"
    id="detailsModal"
    tabindex="-1"
    aria-labelledby="detailsModalLabel"
    aria-hidden="true"
    @hidden="onModalHidden"
  >
    <div
      class="modal-dialog modal-lg modal-xxl modal-dialog-centered modal-dialog-scrollable"
    >
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title text-title" id="detailsModalLabel">
            Sales Details
          </h5>
          <button
            type="button"
            class="btn-close p-0"
            @click="closeModal"
            aria-label="Close"
          >
            <img
              src="../../../assets/img/icons/close-circle-2.svg"
              alt="Image"
            />
          </button>
        </div>
        <div class="modal-body pb-40" v-if="sale">
          <div class="row">
            <div class="col-lg-4">
              <h6 class="fs-16 fw-bold text-title mb-20">Order Details:</h6>
              <ul class="details-title list-style mb-40">
                <li class="fs-14 fw-medium text-title lh-1">
                  DATE :<span class="fw-semibold ms-1">{{ orderDate }}</span>
                </li>
                <li class="fs-14 fw-medium text-title lh-1">
                  TIME :<span class="fw-semibold ms-1">{{ orderTime }}</span>
                </li>
                <li class="fs-14 fw-medium text-title lh-1">
                  ORDER # :<span class="fw-semibold ms-1">{{ orderNumber }}</span>
                </li>
                <li class="fs-14 fw-medium text-title lh-1">
                  DOC TYPE :<span class="fw-semibold ms-1">{{ getDocumentTypeName(sale.document_type) }}</span>
                </li>
                <li class="fs-14 fw-medium text-title lh-1">
                  STATUS :<span class="fw-semibold ms-1">{{ getStatusName(sale.status) }}</span>
                </li>
                <li class="fs-14 fw-medium text-title lh-1">
                  PAYMENT METHOD :<span class="fw-semibold ms-1">{{ sale.payment_method || 'N/A' }}</span>
                </li>
                <li class="fs-14 fw-medium text-title lh-1">
                  PAYMENT STATUS :<span
                    :class="`badge ${getPaymentStatus(sale) === 'Paid' ? 'badge-outline-green' : getPaymentStatus(sale) === 'Partial' ? 'badge-warning' : 'badge-danger'} fw-semibold ms-1 fs-14`"
                    >{{ getPaymentStatus(sale) }}</span
                  >
                </li>
              </ul>
            </div>
            <div class="col-lg-4 ps-xxl-6">
              <h6 class="fs-16 fw-bold text-title mb-20">Customer info:</h6>
              <ul class="details-title list-style mb-40">
                <li class="fs-14 fw-semibold text-title lh-1">
                  NAME :<span class="ms-1 text-optional">{{ customerName }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1" v-if="customerPhone !== 'N/A'">
                  PHONE :<span class="text-optional ms-1">{{ customerPhone }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1" v-if="customerAddress !== 'N/A'">
                  ADDRESS :<span class="text-optional ms-1">{{ customerAddress }}</span>
                </li>
              </ul>
            </div>
            <div class="col-lg-4 ps-xxl-6">
              <h6 class="fs-16 fw-bold text-title mb-20">Financial Summary:</h6>
              <ul class="details-title list-style mb-40">
                <li class="fs-14 fw-semibold text-title lh-1">
                  SUBTOTAL :<span class="ms-1 text-optional">{{ formatMoney((sale.total_price || 0) - (sale.tva || 0) - (sale.shipping_cost || 0)) }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1" v-if="sale.tva">
                  TAX :<span class="text-optional ms-1">{{ formatMoney(sale.tva) }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1" v-if="sale.shipping_cost">
                  SHIPPING :<span class="text-optional ms-1">{{ formatMoney(sale.shipping_cost) }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1" v-if="sale.reduction">
                  DISCOUNT :<span class="text-optional ms-1">{{ formatMoney(sale.reduction) }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1">
                  TOTAL :<span class="ms-1 text-title fw-bold">{{ formatMoney(sale.total_price) }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1">
                  PAID :<span class="ms-1 text-success">{{ formatMoney(sale.paid_price) }}</span>
                </li>
                <li class="fs-14 fw-semibold text-title lh-1" v-if="remainingAmount > 0">
                  REMAINING :<span class="ms-1 text-warning">{{ formatMoney(remainingAmount) }}</span>
                </li>
              </ul>
              <div v-if="sale.notes" class="mt-3">
                <h6 class="fs-14 fw-bold text-title mb-2">Notes:</h6>
                <p class="fs-14 text-optional">{{ sale.notes }}</p>
              </div>
            </div>
          </div>

          <div class="table-responsive style-two">
            <table class="table text-nowrap align-middle mb-0 border-0">
              <thead>
                <tr class="bg_mild">
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    NO.
                  </th>
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    PRODUCT
                  </th>
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    CODE
                  </th>
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    UNIT PRICE
                  </th>
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    QUANTITY
                  </th>
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    DISCOUNT
                  </th>
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    TAX
                  </th>
                  <th
                    scope="col"
                    class="text-title fw-normal fs-14 lh-1 bg_mild"
                  >
                    SUBTOTAL
                  </th>
                </tr>
              </thead>
              <tbody v-if="sale && sale.order_lines && sale.order_lines.length > 0">
                <tr v-for="(line, index) in sale.order_lines" :key="line.id || index" class="br-s-1">
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ index + 1 }}
                  </td>
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ line.product?.name || 'Unknown Product' }}
                  </td>
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ line.product?.code || line.product?.bar_code || 'N/A' }}
                  </td>
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ formatMoney(line.unit_price) }}
                  </td>
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ line.qte || 0 }}
                  </td>
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ formatMoney(0) }}
                  </td>
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ formatMoney(0) }}
                  </td>
                  <td
                    class="shadow-none lh-1 fs-14 fw-semibold text-paragraph border-0"
                  >
                    {{ formatMoney(line.total_price) }}
                  </td>
                </tr>
              </tbody>
              <tbody v-else>
                <tr>
                  <td colspan="8" class="text-center py-4">
                    <span class="text-optional fs-14">No items found</span>
                  </td>
                </tr>
              </tbody>
              <tbody v-if="sale">
                <tr v-if="sale.tva">
                  <td colspan="7" class="shadow-none lh-1 fs-14 fw-normal text-title text-end br-s-1">
                    TAX
                  </td>
                  <td class="shadow-none lh-1 fs-14 fw-semibold text-paragraph">
                    {{ formatMoney(sale.tva) }}
                  </td>
                </tr>
                <tr v-if="sale.reduction">
                  <td colspan="7" class="shadow-none lh-1 fs-14 fw-normal text-title text-end br-s-1">
                    DISCOUNT
                  </td>
                  <td class="shadow-none lh-1 fs-14 fw-semibold text-paragraph">
                    {{ formatMoney(sale.reduction) }}
                  </td>
                </tr>
                <tr v-if="sale.shipping_cost">
                  <td colspan="7" class="shadow-none lh-1 fs-14 fw-normal text-title text-end br-s-1">
                    SHIPPING
                  </td>
                  <td class="shadow-none lh-1 fs-14 fw-semibold text-paragraph">
                    {{ formatMoney(sale.shipping_cost) }}
                  </td>
                </tr>
                <tr>
                  <td colspan="7" class="shadow-none lh-1 fs-14 fw-bold text-title text-end br-s-1 br-1">
                    GRAND TOTAL
                  </td>
                  <td class="shadow-none lh-1 fs-14 fw-bold text-purple br-1">
                    {{ formatMoney(sale.total_price) }}
                  </td>
                </tr>
                <tr>
                  <td colspan="7" class="shadow-none lh-1 fs-14 fw-normal text-title text-end br-s-1">
                    PAID
                  </td>
                  <td class="shadow-none lh-1 fs-14 fw-semibold text-success br-1">
                    {{ formatMoney(sale.paid_price) }}
                  </td>
                </tr>
                <tr v-if="remainingAmount > 0">
                  <td colspan="7" class="shadow-none lh-1 fs-14 fw-normal text-title text-end br-s-1 br-1">
                    DUE
                  </td>
                  <td class="shadow-none lh-1 fs-14 fw-semibold text-warning br-1">
                    {{ formatMoney(remainingAmount) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div
          class="modal-footer pt-25 pb-35 d-flex flex-wrap justify-content-end me-xxl-3"
          v-if="sale"
        >
          <button 
            class="btn style-five upload-btn px-xxl-6"
            @click="handlePrint"
          >
            Print {{ getDocumentTypeName(sale.document_type) }}
            <img src="../../../assets/img/icons/download.svg" alt="Image" />
          </button>
        </div>
        <div
          class="modal-footer pt-25 pb-35 d-flex flex-wrap justify-content-center me-xxl-3"
          v-else
        >
          <p class="text-muted">No sale selected</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { format } from 'date-fns'
import { DocumentType, OrderStatus } from '@/models/models'
import { printDocument } from '@/utils/printDocument'

const props = defineProps<{
  sale?: any | null
}>()

const emit = defineEmits<{
  close: []
}>()

const formatMoney = (amount: number | null | undefined) => {
  return `${Number(amount || 0).toFixed(2)} DA`
}

const getDocumentTypeName = (docType?: DocumentType | number) => {
  const type = typeof docType === 'number' ? docType : docType
  switch (type) {
    case DocumentType.Invoice:
    case 1:
      return 'Invoice'
    case DocumentType.DeliveryNote:
    case 2:
      return 'Delivery Note'
    case DocumentType.Voucher:
    case 3:
      return 'Receipt'
    case DocumentType.Proforma:
    case 4:
      return 'Proforma Invoice'
    default:
      return 'Document'
  }
}

const getStatusName = (status: OrderStatus) => {
  switch (status) {
    case OrderStatus.Pending:
      return 'Pending'
    case OrderStatus.Confirmed:
      return 'Confirmed'
    case OrderStatus.Cancelled:
      return 'Cancelled'
    default:
      return 'Unknown'
  }
}

const getPaymentStatus = (sale: any) => {
  if (!sale) return 'N/A'
  const total = sale.total_price ?? 0
  const paid = sale.paid_price ?? 0
  const remaining = total - paid
  if (remaining <= 0) return 'Paid'
  if (paid > 0) return 'Partial'
  return 'Unpaid'
}

const orderDate = computed(() => {
  if (!props.sale?.date) return 'N/A'
  return format(new Date(props.sale.date), 'dd/MM/yyyy')
})

const orderTime = computed(() => {
  if (!props.sale?.date) return 'N/A'
  return format(new Date(props.sale.date), 'HH:mm')
})

const orderNumber = computed(() => {
  if (!props.sale) return 'N/A'
  if (props.sale.id) {
    return `#${props.sale.id.substring(0, 8).toUpperCase()}`
  }
  if (props.sale.index) {
    return `#${props.sale.index}`
  }
  return 'N/A'
})

const customerName = computed(() => {
  if (!props.sale) return 'N/A'
  return props.sale.individual?.name || props.sale.client?.name || 'Walk-in'
})

const customerPhone = computed(() => {
  if (!props.sale) return 'N/A'
  return props.sale.individual?.phone || props.sale.client?.phone || 'N/A'
})

const customerAddress = computed(() => {
  if (!props.sale) return 'N/A'
  return props.sale.individual?.address || props.sale.client?.address || 'N/A'
})

const remainingAmount = computed(() => {
  if (!props.sale) return 0
  const total = props.sale.total_price ?? 0
  const paid = props.sale.paid_price ?? 0
  return Math.max(0, total - paid)
})

async function handlePrint() {
  if (!props.sale) return
  
  // Prepare print data
  const lines = (props.sale.order_lines || []).map((line: any) => ({
    name: line.product?.name || 'Unknown Product',
    qte: line.qte || 0,
    unit_price: line.unit_price || 0,
    total_price: line.total_price || 0,
  }))

  await printDocument({
    lines,
    total: props.sale.total_price || 0,
    paid: props.sale.paid_price || 0,
    orderId: props.sale.id,
    orderDate: props.sale.date,
    documentType: props.sale.document_type,
    paymentMethod: props.sale.payment_method,
    customerName: customerName.value !== 'N/A' ? customerName.value : undefined,
    customerPhone: customerPhone.value !== 'N/A' ? customerPhone.value : undefined,
    notes: props.sale.notes,
  })
}

function closeModal() {
  const modalElement = document.getElementById('detailsModal')
  if (modalElement) {
    if ((window as any).bootstrap) {
      const modal = (window as any).bootstrap.Modal.getInstance(modalElement)
      if (modal) {
        modal.hide()
      } else {
        // If no instance, create one and hide
        const newModal = new (window as any).bootstrap.Modal(modalElement)
        newModal.hide()
      }
    } else {
      // Fallback: manually close
      modalElement.classList.remove('show')
      modalElement.style.display = 'none'
      document.body.classList.remove('modal-open')
      const backdrop = document.getElementById('modalBackdrop')
      if (backdrop) {
        backdrop.remove()
      }
      emit('close')
    }
  }
}

function onModalHidden() {
  // Clear selected sale when modal is hidden (closed by clicking outside, ESC, etc.)
  emit('close')
}

// Listen for Bootstrap modal events
onMounted(() => {
  const modalElement = document.getElementById('detailsModal')
  if (modalElement) {
    modalElement.addEventListener('hidden.bs.modal', onModalHidden)
  }
})

onUnmounted(() => {
  const modalElement = document.getElementById('detailsModal')
  if (modalElement) {
    modalElement.removeEventListener('hidden.bs.modal', onModalHidden)
  }
})
</script>