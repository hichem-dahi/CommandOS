<template>
  <apexchart
    type="bar"
    height="350"
    :options="chartOptions"
    :series="series"
  ></apexchart>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus } from '@/models/models'
import { format, startOfWeek, eachDayOfInterval } from 'date-fns'
import self from '@/composables/localStore/useSelf'

const { q: ordersQuery } = useOrdersQuery()

// Get this week's date range
const weekStart = computed(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
const weekDays = computed(() => 
  eachDayOfInterval({
    start: weekStart.value,
    end: new Date()
  })
)

// Get sales and purchases from this week (filtered by store)
const thisWeekOrders = computed(() => {
  const orders = ordersQuery.rows.value || []
  const weekStartDate = weekStart.value
  const store_id = self.value.current_store?.id
  
  return orders.filter((order: any) => {
    const orderDate = new Date(order.date)
    return orderDate >= weekStartDate && 
           order.store_id === store_id &&
           (order.status === OrderStatus.Confirmed || order.status === OrderStatus.Pending)
  })
})

// Group sales by day of week
const dailySales = computed(() => {
  const salesByDay = new Map<string, number>()
  
  // Initialize all days with 0
  weekDays.value.forEach(day => {
    salesByDay.set(format(day, 'yyyy-MM-dd'), 0)
  })
  
  // Add actual sales
  thisWeekOrders.value
    .filter((order: any) => order.type === 'sale')
    .forEach((order: any) => {
      const dayKey = format(new Date(order.date), 'yyyy-MM-dd')
      const current = salesByDay.get(dayKey) || 0
      salesByDay.set(dayKey, current + (order.total_price || 0))
    })
  
  return weekDays.value.map(day => {
    const dayKey = format(day, 'yyyy-MM-dd')
    return salesByDay.get(dayKey) || 0
  })
})

const series = computed(() => [
  {
    name: "Sales",
    data: dailySales.value.map(val => Number(val.toFixed(2)))
  }
])

const chartOptions = computed(() => ({
  chart: {
    type: "bar",
    height: 350,
    toolbar: {
      show: false
    }
  },
  colors: ["#4F46E5"],
  plotOptions: {
    bar: {
      horizontal: false,
      columnWidth: "60%",
      endingShape: "rounded"
    }
  },
  dataLabels: {
    enabled: false
  },
  stroke: {
    show: true,
    width: 1,
    colors: ["transparent"]
  },
  xaxis: {
    categories: weekDays.value.map(day => format(day, 'EEE')),
    labels: {
      style: {
        colors: "#838A95"
      }
    }
  },
  yaxis: {
    title: {
      text: "Revenue (DA)",
      style: {
        color: "#838A95"
      }
    },
    labels: {
      style: {
        colors: "#838A95"
      },
      formatter: (val: number) => `${val.toFixed(0)} DA`
    }
  },
  grid: {
    show: true,
    borderColor: "#EEF3FA",
    strokeDashArray: 0,
    position: "back"
  },
  legend: {
    show: true,
    position: "top",
    horizontalAlign: "right",
    floating: false,
    fontSize: "16px",
    fontWeight: 500,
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
  fill: {
    opacity: 1
  },
  tooltip: {
    y: {
      formatter: (val: number) => `${val.toFixed(2)} DA`
    }
  }
}))
</script>