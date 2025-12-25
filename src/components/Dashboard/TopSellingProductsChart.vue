<template>
  <apexchart
    type="polarArea"
    width="100%"
    :options="chartOptions"
    :series="series"
  ></apexchart>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus } from '@/models/models'
import self from '@/composables/localStore/useSelf'

const { q: ordersQuery } = useOrdersQuery()

// Get all confirmed sales with their order lines (filtered by store)
const salesWithOrderLines = computed(() => {
  const orders = ordersQuery.rows.value || []
  const store_id = self.value.current_store?.id
  
  return orders.filter((order: any) => 
    order.type === 'sale' && 
    order.status === OrderStatus.Confirmed &&
    order.store_id === store_id &&
    order.order_lines &&
    order.order_lines.length > 0
  )
})

// Aggregate product sales by quantity sold
const productSales = computed(() => {
  const productMap = new Map<string, { name: string; quantity: number; revenue: number }>()
  
  salesWithOrderLines.value.forEach((order: any) => {
    order.order_lines?.forEach((line: any) => {
      const productId = line.product_id
      const productName = line.product?.name || 'Unknown Product'
      const quantity = line.qte || 0
      const revenue = line.total_price || 0
      
      if (productMap.has(productId)) {
        const existing = productMap.get(productId)!
        existing.quantity += quantity
        existing.revenue += revenue
      } else {
        productMap.set(productId, {
          name: productName,
          quantity,
          revenue
        })
      }
    })
  })
  
  // Sort by quantity sold and take top 5
  return Array.from(productMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
})

const series = computed(() => 
  productSales.value.map(item => item.quantity)
)

const chartOptions = computed(() => ({
  chart: {
    width: "100%",
    type: "polarArea",
    offsetX: 0,
    offsetY: 0
  },
  stroke: {
    width: 0,
    colors: undefined
  },
  yaxis: {
    show: false
  },
  fill: {
    opacity: 1
  },
  colors: ["#B142E1", "#EA5BE6", "#7A2CB2", "#7E32C4", "#FC7483"],
  labels: productSales.value.map(item => item.name),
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
      colors: "#838A95"
    },
    markers: {
      width: 16,
      height: 16,
      radius: 2,
      offsetX: 0,
      offsetY: 0
    }
  },
  plotOptions: {
    polarArea: {
      rings: {
        strokeWidth: 0
      },
      spokes: {
        strokeWidth: 0
      }
    }
  },
  tooltip: {
    y: {
      formatter: (val: number, opts: any) => {
        const index = opts.seriesIndex
        const item = productSales.value[index]
        return `${item.quantity} units (${item.revenue.toFixed(2)} DA)`
      }
    }
  }
}))
</script>