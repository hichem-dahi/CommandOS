<template>
  <div class="card border-0 shadow-none rounded-1 mb-25">
    <div class="card-body p-xl-40">
      <div class="table-responsive style-three">
        <table class="table text-nowrap align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0">
                <div class="form-check checkbox">
                  <input class="form-check-input" type="checkbox" id="test_1" />
                  <label class="form-check-label" for="test_1">
                    DATE
                    <img
                      class="ms-2"
                      src="../../../assets/img/icons/up-down-aroow.svg"
                      alt="Image"
                    />
                  </label>
                </div>
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                ORDER #
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                CUSTOMER
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">ORDER DETAILS</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                DOC TYPE
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                STATUS
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                TOTAL
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                PAID
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                RESTANT
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 pe-0">ACTION</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="sales.length === 0">
              <td colspan="9" class="text-center py-4">
                <span class="text-optional fs-14">No sales found</span>
              </td>
            </tr>
            <tr v-for="sale in sales" :key="sale.id">
              <td class="shadow-none fw-normal text-black title ps-0">
                <div class="d-flex align-items-center">
                  <div class="form-check checkbox style-three">
                    <input class="form-check-input" type="checkbox" :id="`sale_${sale.id}`" />
                    <label class="form-check-label text-optional" :for="`sale_${sale.id}`"> </label>
                  </div>
                  <div>
                    <div class="text-optional fs-14 ms-2">
                      {{ format(new Date(sale.date), 'dd/MM/yyyy') }}
                    </div>
                    <div class="text-optional fs-14 ms-2">
                      {{ format(new Date(sale.date), 'HH:mm') }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <div class="order-number">
                  {{ getOrderNumber(sale) }}
                </div>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ getCustomerName(sale) }}
              </td>
              <td class="shadow-none fs-14 fw-normal text-paragraph">
                <div v-if="sale.order_lines && sale.order_lines.length > 0" class="order-details">
                  <div v-for="line in sale.order_lines" :key="line.id" class="mb-1">
                    <span class="text-muted">{{ line.qte }}x</span>
                    <span class="ms-1">{{ line.product?.name || 'Unknown' }}</span>
                  </div>
                </div>
                <span v-else class="text-muted">No items</span>
                <div v-if="sale.notes" class="notes-indicator mt-1" :title="sale.notes">
                  <span class="text-muted fs-12">
                    <img src="../../../assets/img/icons/edit.svg" alt="Notes" class="notes-icon" />
                    Notes
                  </span>
                </div>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <span :class="`badge ${getDocumentTypeBadge(sale.document_type).class} fs-12 fw-normal`" :title="`Type: ${sale.document_type} (${typeof sale.document_type})`">
                  {{ getDocumentTypeBadge(sale.document_type).label }}
                </span>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <span :class="`badge ${getStatusBadge(sale.status).class} fs-14 fw-normal`">
                  {{ getStatusBadge(sale.status).label }}
                </span>
                <div class="payment-status mt-1">
                  <span :class="getPaymentStatusClass(sale)" class="fs-12">
                    {{ getPaymentStatus(sale) }}
                  </span>
                </div>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ formatMoney(sale.total_price) }}
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ formatMoney(sale.paid_price) }}
              </td>
              <td
                class="shadow-none lh-1 fs-14 fw-normal text-paragraph text-warning"
                :class="{ 'text-warning': getRemainingAmount(sale) > 0 }"
              >
                {{ formatMoney(getRemainingAmount(sale)) }}
              </td>
              <td class="shadow-none lh-1 text-end pe-0">
                <div class="button-group d-flex flex-wrap align-items-center">
                  <a
                    href="javascript:void(0)"
                    :title="$t('view')"
                    @click="openSaleDetails(sale)"
                  >
                    <img src="../../../assets/img/icons/eye.svg" alt="Image" />
                  </a>
                  <router-link 
                    v-if="sale.status === OrderStatus.Pending && can(PERMISSIONS.EDIT_SALE)"
                    :to="`/edit-sales/${sale.id}`" 
                    :title="$t('edit')"
                  >
                    <img src="../../../assets/img/icons/edit.svg" alt="Image" />
                  </router-link>
                  <button
                    v-if="sale.status === OrderStatus.Pending"
                    class="btn btn-sm btn-success ms-2"
                    :title="$t('confirm-order')"
                    @click="confirmOrder(sale.id)"
                  >
                    {{ $t('confirm') }}
                  </button>
                  <a
                    v-if="can(PERMISSIONS.DELETE_SALE)"
                    class="delete-btn"
                    href="javascript:void(0)"
                    :title="$t('delete')"
                    @click="deleteSale(sale.id)"
                  >
                    <img src="../../../assets/img/icons/close.svg" alt="Image" />
                  </a>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="row pb-45 align-items-center">
    <div class="col-sm-6">
      <div
        class="d-flex flex-wrap align-items-center justify-content-center justify-content-sm-start page-unit"
      >
        <span class="fs-13">Showing product per page</span>
        <select class="text-title border-0 fs-14 bg-transparent">
          <option value="0">10</option>
          <option value="1">20</option>
          <option value="2">30</option>
        </select>
      </div>
    </div>
    <div class="col-sm-6 text-sm-end text-center">
      <ul class="page-nav list-style">
        <li>
          <a href="#">
            <img src="../../../assets/img/icons/left-arrow-purple.svg" alt="Image" />
          </a>
        </li>
        <li><a href="#" class="active">1</a></li>
        <li><a href="#">2</a></li>
        <li><a href="#">3</a></li>
        <li>
          <a href="#">
            <img src="../../../assets/img/icons/right-arrow-purple.svg" alt="Image" />
          </a>
        </li>
      </ul>
    </div>
  </div>

  <!-- Sales Details Modal -->
  <SalesDetails :sale="selectedSale" @close="selectedSale = null" />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { format } from 'date-fns'
import { useOrdersQuery, type OrderData } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus, DocumentType } from '@/models/models'
import { useSoftDeleteOrdersDb } from '@/composables/db/orders/useSoftDeleteOrdersDb'
import { useOrderService } from '@/composables/services/useOrderService'
import { usePermissions } from '@/composables/permissions/usePermissions'
import { PERMISSIONS } from '@/composables/permissions/permissionConfig'
import SalesDetails from './SalesDetails.vue'

const { t } = useI18n()
const { can } = usePermissions()

const { q: ordersQuery, isReady, params } = useOrdersQuery()
const softDeleteOrdersDb = useSoftDeleteOrdersDb()
const orderService = useOrderService()

// Selected sale for details modal
const selectedSale = ref<any>(null)

// Function to open sale details modal
const openSaleDetails = (sale: any) => {
  selectedSale.value = sale
  // Use nextTick to ensure DOM is updated, then open modal
  nextTick(() => {
    const modalElement = document.getElementById('detailsModal')
    if (modalElement) {
      // Check if Bootstrap is available
      if ((window as any).bootstrap) {
        const modal = new (window as any).bootstrap.Modal(modalElement)
        modal.show()
      } else {
        // Fallback: use data attributes if Bootstrap isn't loaded yet
        modalElement.classList.add('show')
        modalElement.style.display = 'block'
        document.body.classList.add('modal-open')
        const backdrop = document.createElement('div')
        backdrop.className = 'modal-backdrop fade show'
        backdrop.id = 'modalBackdrop'
        document.body.appendChild(backdrop)
      }
    }
  })
}

// Set filters for sales only
onMounted(() => {
  isReady.value = true
  params.type = 'sale'
})

const sales = computed(() => ordersQuery.rows.value || [])

const formatMoney = (amount: number | null | undefined) => {
  return `${Number(amount || 0).toFixed(2)} DA`
}

const getRemainingAmount = (sale: any) => {
  const total = sale.total_price ?? 0
  const paid = sale.paid_price ?? 0
  const reduction = sale.reduction ?? 0

  return total - paid - reduction
}

const getStatusBadge = (status: OrderStatus) => {
  switch (status) {
    case OrderStatus.Confirmed:
      return { label: t('confirmed'), class: 'badge-success' }
    case OrderStatus.Pending:
      return { label: t('pending'), class: 'badge-danger' }
    case OrderStatus.Cancelled:
      return { label: t('cancelled'), class: 'badge-alert' }
    default:
      return { label: status, class: 'badge-success' }
  }
}

const getCustomerName = (order: any) => {
  return order.individual?.name || order.client?.name || t('walk-in')
}

const getOrderNumber = (order: any) => {
  if (order.id) {
    return `#${order.id.substring(0, 8).toUpperCase()}`
  }
  if (order.index) {
    return `#${order.index}`
  }
  return 'N/A'
}

const getDocumentTypeBadge = (docType?: DocumentType | number | string) => {
  // Handle enum, numeric, and string values
  // Convert to number if it's a string
  let type: number
  
  // Debug: log the incoming value
  if (docType !== undefined && docType !== null) {
    console.log('Document type received:', docType, 'Type:', typeof docType)
  }
  
  if (typeof docType === 'string') {
    type = parseInt(docType, 10)
    if (isNaN(type)) {
      // Try to match string values
      const lower = docType.toLowerCase()
      if (lower.includes('invoice') && !lower.includes('proforma')) {
        type = 1
      } else if (lower.includes('proforma')) {
        type = 4
      } else if (lower.includes('voucher') || lower.includes('receipt')) {
        type = 3
      } else if (lower.includes('delivery')) {
        type = 2
      }
    }
  } else if (typeof docType === 'number') {
    type = docType
  } else if (docType !== undefined && docType !== null) {
    type = docType as number
  } else {
    return { label: t('na'), class: 'badge-secondary' }
  }

  // Handle NaN case
  if (isNaN(type)) {
    console.warn('Invalid document type:', docType, 'Type:', typeof docType)
    return { label: t('na'), class: 'badge-secondary' }
  }

  switch (type) {
    case DocumentType.Invoice:
    case 1:
      return { label: t('invoice'), class: 'badge-primary' }
    case DocumentType.DeliveryNote:
    case 2:
      return { label: t('delivery'), class: 'badge-warning' }
    case DocumentType.Voucher:
    case 3:
      return { label: t('receipt'), class: 'badge-success' }
    case DocumentType.Proforma:
    case 4:
      return { label: t('proforma'), class: 'badge-info' }
    default:
      console.warn('Unknown document type:', type, 'Original:', docType, 'Type:', typeof docType)
      return { label: `${t('type')} ${type}`, class: 'badge-secondary' }
  }
}

const getPaymentStatus = (sale: any) => {
  const total = sale.total_price ?? 0
  const paid = sale.paid_price ?? 0
  const remaining = total - paid

  if (remaining <= 0) {
    return t('paid')
  } else if (paid > 0) {
    return t('partial') || 'Partial'
  } else {
    return t('unpaid') || 'Unpaid'
  }
}

const getPaymentStatusClass = (sale: any) => {
  const status = getPaymentStatus(sale)
  switch (status) {
    case 'Paid':
      return 'text-success'
    case 'Partial':
      return 'text-warning'
    case 'Unpaid':
      return 'text-danger'
    default:
      return 'text-muted'
  }
}

async function deleteSale(id: string) {
  if (!confirm('Are you sure you want to delete this sale?')) return
  softDeleteOrdersDb.ids.value = [id]
  await softDeleteOrdersDb.execute()
}

async function confirmOrder(orderId: string) {
  if (!confirm('Are you sure you want to confirm this order? Stock will be deducted.')) return
  const result = await orderService.confirmOrder(orderId)
  if (result.success) {
    alert('Order confirmed successfully! Stock has been deducted.')
    // Refresh the list
    isReady.value = false
    setTimeout(() => {
      isReady.value = true
    }, 100)
  } else {
    alert(`Failed to confirm order: ${result.error || 'Unknown error'}`)
  }
}
</script>

<style scoped>
.order-details {
  max-height: 100px;
  overflow-y: auto;
  line-height: 1.5;
}

.order-details::-webkit-scrollbar {
  width: 4px;
}

.order-details::-webkit-scrollbar-thumb {
  background: #cbd5e0;
  border-radius: 2px;
}

.order-details::-webkit-scrollbar-thumb:hover {
  background: #a0aec0;
}

.order-number {
  font-weight: 600;
  color: #6366f1;
  font-family: monospace;
}

.notes-indicator {
  cursor: help;
}

.notes-icon {
  width: 12px;
  height: 12px;
  opacity: 0.6;
  margin-right: 2px;
}

.payment-status {
  display: block;
  margin-top: 4px;
}
</style>
