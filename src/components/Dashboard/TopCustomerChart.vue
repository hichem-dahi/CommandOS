<template>
  <div class="card-body p-xl-40">
    <h6 class="card-title fw-semiBold fs-18 mb-30">
      Top 05 Customers
    </h6>
    <div v-if="topCustomers.length === 0" class="text-center py-4">
      <p class="text-paragraph fs-14">No customer data available</p>
    </div>
    <div v-else class="chart-body">
      <apexchart
        type="donut"
        width="90%"
        :options="topCustomerChart"
        :series="customerSeries"
      ></apexchart>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch, ref } from 'vue'
import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus } from '@/models/models'
import { getDoc } from '@/pouchdb/queries'
import self from '@/composables/localStore/useSelf'

const { q: ordersQuery } = useOrdersQuery()

// Store customer names
const customerNamesMap = ref(new Map<string, string>())

// Get all confirmed sales (filtered by store)
const sales = computed(() => {
  const orders = ordersQuery.rows.value || []
  const store_id = self.value.current_store?.id
  
  return orders.filter((order: any) => 
    order.type === 'sale' && 
    order.status === OrderStatus.Confirmed &&
    order.store_id === store_id
  )
})

// Load customer names when orders change
watch(() => ordersQuery.rows.value, async (orders) => {
  if (!orders || orders.length === 0) return
  
  const individualIds = [...new Set(orders.map((o: any) => o.individual_id).filter(Boolean))]
  const clientIds = [...new Set(orders.map((o: any) => o.client_id).filter(Boolean))]
  
  // Fetch individuals
  for (const id of individualIds) {
    if (!customerNamesMap.value.has(id)) {
      const individual = await getDoc('individuals', id)
      if (individual) {
        customerNamesMap.value.set(id, individual.name || 'Unknown')
      }
    }
  }
  
  // Fetch organizations (clients)
  for (const id of clientIds) {
    if (!customerNamesMap.value.has(id)) {
      const org = await getDoc('organizations', id)
      if (org) {
        customerNamesMap.value.set(id, org.name || 'Unknown')
      }
    }
  }
}, { immediate: true })

// Aggregate customer sales
const customerSales = computed(() => {
  const customerMap = new Map<string, { id: string; name: string; revenue: number }>()
  
  sales.value.forEach((order: any) => {
    const customerId = order.individual_id || order.client_id
    if (!customerId) return
    
    // Try to get name from order data first, then from map
    let customerName = 'Walk-In Customer'
    if (order.individual) {
      customerName = order.individual.name || 'Unknown'
    } else if (order.client) {
      customerName = order.client.name || 'Unknown'
    } else {
      customerName = customerNamesMap.value.get(customerId) || 'Walk-In Customer'
    }
    
    const revenue = order.total_price || 0
    
    if (customerMap.has(customerId)) {
      const existing = customerMap.get(customerId)!
      existing.revenue += revenue
    } else {
      customerMap.set(customerId, {
        id: customerId,
        name: customerName,
        revenue
      })
    }
  })
  
  // Sort by revenue and take top 5
  return Array.from(customerMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
})

const topCustomers = computed(() => customerSales.value)

const customerSeries = computed(() => 
  topCustomers.value.map(c => Number(c.revenue.toFixed(2)))
)

const topCustomerChart = computed(() => ({
  chart: {
    type: "donut",
    width: "90%",
  },
  toolbar: {
    show: false,
  },
  labels: topCustomers.value.map(c => c.name),
  colors: ["#7F26C6", "#BBBCF1", "#4F46E5", "#FAB134", "#FB5264"],
  legend: {
    show: true,
    position: "bottom",
    horizontalAlign: "center",
    floating: false,
    fontSize: "14px",
    fontWeight: 500,
    inverseOrder: false,
    offsetX: 0,
    offsetY: 0,
    labels: {
      colors: "#838A95",
    },
    markers: {
      width: 16,
      height: 16,
      radius: 2,
      offsetX: 0,
      offsetY: 0,
    },
  },
  stroke: {
    width: 0,
    colors: undefined,
  },
  tooltip: {
    y: {
      formatter: (val: number, opts: any) => {
        const index = opts.seriesIndex
        const customer = topCustomers.value[index]
        return customer ? `${customer.revenue.toFixed(2)} DA` : `${val.toFixed(2)} DA`
      }
    }
  },
  responsive: [
    {
      breakpoint: 480,
      options: {
        chart: {
          width: 300,
        },
        legend: {
          position: "bottom",
          fontSize: "10px",
        },
      },
    },
  ],
}))
</script>

<style lang="scss" scoped>
@media only screen and (max-width: 380px) {
}
</style>