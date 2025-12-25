<template>
  <div class="card-body p-xl-40">
    <h6 class="card-title fw-semiBold fs-18 mb-30">Recent Invoices</h6>
    <div v-if="recentInvoices.length === 0" class="text-center py-4">
      <p class="text-paragraph fs-14">No recent invoices</p>
    </div>
    <div v-else class="table-responsive style-four">
      <table class="table text-nowrap align-middle mb-0">
        <thead>
          <tr>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0 ls-1">
              REF. CODE
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
              CUSTOMER
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
              AMOUNT
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
              STATUS
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="invoice in recentInvoices" :key="invoice.id">
            <th class="shadow-none lh-1 fw-bold ps-0" :class="{ 'border-0': invoice === recentInvoices[recentInvoices.length - 1] }">
              <router-link
                :to="`/sales-report`"
                class="text-light-purple text-decoration-underline fs-14 fw-semibold"
              >
                {{ invoice.index || invoice.id.slice(0, 8) }}
              </router-link>
            </th>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ invoice.customerName }}
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ invoice.totalPrice.toFixed(2) }} DA
            </td>
            <td class="shadow-none lh-1 fw-medium">
              <span 
                :class="invoice.isPaid 
                  ? 'badge badge-outline-green style-two fs-14 fw-medium'
                  : 'badge badge-outline-red style-two fs-14 fw-medium'"
              >
                {{ invoice.isPaid ? 'Paid' : 'Due' }}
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
import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus, DocumentType } from '@/models/models'
import self from '@/composables/localStore/useSelf'

const { q: ordersQuery } = useOrdersQuery()

// Get recent sales (invoices) - last 5 (filtered by store and document type)
const recentInvoices = computed(() => {
  const orders = ordersQuery.rows.value || []
  const store_id = self.value.current_store?.id
  
  const sales = orders
    .filter((order: any) => 
      order.type === 'sale' && 
      order.status === OrderStatus.Confirmed &&
      order.store_id === store_id &&
      order.document_type === DocumentType.Invoice
    )
    .sort((a: any, b: any) => {
      const dateA = new Date(a.date).getTime()
      const dateB = new Date(b.date).getTime()
      return dateB - dateA
    })
    .slice(0, 5)
    .map((order: any) => {
      // Use paid_price field instead of payments array
      const totalPaid = order.paid_price || 0
      const totalPrice = order.total_price || 0
      const isPaid = totalPaid >= totalPrice
      
      // Get customer name
      let customerName = 'Walk-In Customer'
      if (order.individual) {
        customerName = order.individual.name || 'Unknown'
      } else if (order.client) {
        customerName = order.client.name || 'Unknown'
      }
      
      return {
        id: order.id,
        index: order.index,
        customerName,
        totalPrice,
        isPaid,
        date: order.date
      }
    })
  
  return sales
})
</script>