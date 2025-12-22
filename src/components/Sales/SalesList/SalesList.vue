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
                CUSTOMER
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">ORDER DETAILS</th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                STATUS
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                TOTAL
                <img class="ms-2" src="../../../assets/img/icons/up-down-aroow.svg" alt="Image" />
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0">
                REDUCTION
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
              <td colspan="8" class="text-center py-4">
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
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <span :class="`badge ${getStatusBadge(sale.status).class} fs-14 fw-normal`">
                  {{ getStatusBadge(sale.status).label }}
                </span>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ formatMoney(sale.total_price) }}
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ formatMoney(sale.reduction) }}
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
                    title="View"
                    data-bs-toggle="modal"
                    data-bs-target="#detailsModal"
                  >
                    <img src="../../../assets/img/icons/eye.svg" alt="Image" />
                  </a>
                  <router-link :to="`/edit-sales/${sale.id}`" title="Edit">
                    <img src="../../../assets/img/icons/edit.svg" alt="Image" />
                  </router-link>
                  <a
                    class="delete-btn"
                    href="javascript:void(0)"
                    title="Delete"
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
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { format } from 'date-fns'
import { useOrdersQuery, type OrderData } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus } from '@/models/models'
import { useSoftDeleteOrdersDb } from '@/composables/db/orders/useSoftDeleteOrdersDb'

const { q: ordersQuery, isReady, params } = useOrdersQuery()
const softDeleteOrdersDb = useSoftDeleteOrdersDb()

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
      return { label: 'Confirmed', class: 'badge-success' }
    case OrderStatus.Pending:
      return { label: 'Pending', class: 'badge-danger' }
    case OrderStatus.Cancelled:
      return { label: 'Cancelled', class: 'badge-alert' }
    default:
      return { label: status, class: 'badge-success' }
  }
}

const getCustomerName = (order: any) => {
  return order.individual?.name || order.client?.name || 'Walk-in'
}

async function deleteSale(id: string) {
  if (!confirm('Are you sure you want to delete this sale?')) return
  softDeleteOrdersDb.ids.value = [id]
  await softDeleteOrdersDb.execute()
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
</style>
