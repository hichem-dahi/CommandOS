<template>
  <div class="card-body p-xl-40">
    <h6 class="fs-18 mb-35 text-title fw-semibold">{{ $t('recent-sales') }}</h6>
    <div v-if="recentSales.length === 0" class="text-center py-4">
      <p class="text-paragraph fs-14">{{ $t('no-recent-sales') }}</p>
    </div>
    <div v-else class="table-responsive style-one">
      <table class="table text-nowrap align-middle mb-0">
        <thead>
          <tr>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0">
              {{ $t('reference') }}
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">
              {{ $t('customer') }}
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">{{ $t('status').toUpperCase() }}</th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">
              {{ $t('grand-total') }}
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">{{ $t('paid').toUpperCase() }}</th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">{{ $t('due') }}</th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 pe-0">
              {{ $t('payment-status') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="sale in recentSales" :key="sale.id">
            <td class="shadow-none fw-normal text-black title ps-0">
              <router-link
                :to="`/sales-report`"
                class="text-light-purple text-decoration-underline fs-14 fw-semibold"
              >
                {{ sale.index || sale.id.slice(0, 8) }}
              </router-link>
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ sale.customerName }}
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              <span 
                :class="sale.status === 'Completed' 
                  ? 'badge badge-success fs-14 fw-normal'
                  : sale.status === 'Incomplete'
                  ? 'badge badge-danger fs-14 fw-normal'
                  : 'badge badge-warning fs-14 fw-normal'"
              >
                {{ sale.status }}
              </span>
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ sale.grandTotal.toFixed(2) }} DA
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ sale.paid.toFixed(2) }} DA
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ sale.due.toFixed(2) }} DA
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              <span
                :class="sale.isPaid 
                  ? 'badge badge-outline-green style-two fs-14 fw-normal fw-medium'
                  : 'badge badge-outline-red style-two fs-14 fw-normal fw-medium'"
              >
                {{ sale.isPaid ? $t('paid') : $t('due') }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus } from '@/models/models'
import self from '@/composables/localStore/useSelf'

const { t } = useI18n()

const { q: ordersQuery } = useOrdersQuery()

// Get recent sales - last 5 (filtered by store)
const recentSales = computed(() => {
  const orders = ordersQuery.rows.value || []
  const store_id = self.value.current_store?.id
  
  const sales = orders
    .filter((order: any) => order.type === 'sale' && order.store_id === store_id)
    .sort((a: any, b: any) => {
      const dateA = new Date(a.date).getTime()
      const dateB = new Date(b.date).getTime()
      return dateB - dateA
    })
    .slice(0, 5)
    .map((order: any) => {
      // Use paid_price field instead of payments array
      const grandTotal = order.total_price || 0
      const paid = order.paid_price || 0
      const due = Math.max(0, grandTotal - paid)
      const isPaid = due === 0
      
      // Determine status
      let status = t('pending')
      if (order.status === OrderStatus.Confirmed) {
        status = isPaid ? t('completed') : t('incomplete')
      } else if (order.status === OrderStatus.Cancelled) {
        status = t('cancelled')
      }
      
      // Get customer name
      let customerName = t('walk-in-customer')
      if (order.individual) {
        customerName = order.individual.name || t('unknown') || 'Unknown'
      } else if (order.client) {
        customerName = order.client.name || t('unknown') || 'Unknown'
      }
      
      return {
        id: order.id,
        index: order.index,
        customerName,
        grandTotal,
        paid,
        due,
        isPaid,
        status,
        date: order.date
      }
    })
  
  return sales
})
</script>