<template>
  <MainHeader />
  <MainSidebar />
  <div
    class="main-content bg_gray d-flex flex-column transition overflow-hidden"
  >
    <BreadcrumbMenu pageTitle="Sales List" />
    <FilterContent
      btnText="Sales"
      btnLink="/create-sales"
      required-permission="create_sale"
      :export-data="exportData"
      :export-columns="exportColumns"
      export-title="Sales List"
      export-filename="sales"
    />
    <SalesList />
    <SalesDetails />

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>

  <div
    class="delete-popup offcanvas offcanvas-end border-0"
    tabindex="-1"
    id="deletePopup"
  >
    <div class="offcanvas-body p-0">
      <div class="delete-success">
        <img src="../../assets/img/icons/tick-circle.svg" alt="Image" />
        <span class="text-white fw-medium">
          Your product is deleted from the list.
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { format } from 'date-fns'
import { useOrdersQuery, type OrderData } from '@/composables/db/orders/useGetOrdersDb'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import FilterContent from '../../components/Common/FilterContent.vue'
import SalesList from '../../components/Sales/SalesList/SalesList.vue'
import SalesDetails from '../../components/Sales/SalesList/SalesDetails.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

const { q: ordersQuery, isReady, params } = useOrdersQuery()

// Set filters for sales only
onMounted(() => {
  isReady.value = true
  params.type = 'sale'
})

const sales = computed(() => (ordersQuery.rows.value || []) as unknown as OrderData[])

const getCustomerName = (order: any) => {
  return order.individual?.name || order.client?.name || 'Walk-in'
}

const getRemainingAmount = (sale: any) => {
  const total = sale.total_price ?? 0
  const paid = sale.paid_price ?? 0
  const reduction = sale.reduction ?? 0
  return total - paid - reduction
}

const exportColumns = [
  { key: 'date', label: 'Date' },
  { key: 'customer', label: 'Customer' },
  { key: 'status', label: 'Status' },
  { key: 'total', label: 'Total' },
  { key: 'paid', label: 'Paid' },
  { key: 'remaining', label: 'Remaining' }
]

const exportData = computed(() => {
  return sales.value.map((sale) => ({
    date: format(new Date(sale.date), 'dd/MM/yyyy HH:mm'),
    customer: getCustomerName(sale),
    status: sale.status || '',
    total: Number(sale.total_price || 0).toFixed(2),
    paid: Number(sale.paid_price || 0).toFixed(2),
    remaining: getRemainingAmount(sale).toFixed(2)
  }))
})
</script>