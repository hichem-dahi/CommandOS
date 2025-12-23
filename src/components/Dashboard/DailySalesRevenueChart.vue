<template>
  <apexchart
    type="line"
    height="350"
    :options="chartOptions"
    :series="series"
  ></apexchart>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus } from '@/models/models'
import { format, subDays, startOfDay, eachDayOfInterval, isAfter } from 'date-fns'

const { q: ordersQuery } = useOrdersQuery()

// Get sales from the last 30 days
const sales = computed(() => {
  const orders = ordersQuery.rows.value || []
  const thirtyDaysAgo = startOfDay(subDays(new Date(), 30))
  
  return orders.filter((order: any) => {
    const orderDate = new Date(order.date)
    return (
      order.type === 'sale' &&
      order.status === OrderStatus.Confirmed &&
      isAfter(orderDate, thirtyDaysAgo)
    )
  })
})

// Group sales by day
const dailySales = computed(() => {
  const days = eachDayOfInterval({
    start: subDays(new Date(), 30),
    end: new Date()
  })

  const salesByDay = new Map<string, number>()
  
  // Initialize all days with 0
  days.forEach(day => {
    salesByDay.set(format(day, 'yyyy-MM-dd'), 0)
  })

  // Add actual sales
  sales.value.forEach((order: any) => {
    const dayKey = format(new Date(order.date), 'yyyy-MM-dd')
    const current = salesByDay.get(dayKey) || 0
    salesByDay.set(dayKey, current + (order.total_price || 0))
  })

  return Array.from(salesByDay.entries())
    .map(([date, amount]) => ({
      date,
      amount
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
})

const series = computed(() => [
  {
    name: 'Sales Revenue',
    data: dailySales.value.map(d => Number(d.amount.toFixed(2)))
  }
])

const chartOptions = computed(() => ({
  chart: {
    type: 'line',
    height: 350,
    toolbar: {
      show: false
    },
    zoom: {
      enabled: false
    }
  },
  colors: ['#4F46E5'],
  stroke: {
    curve: 'smooth',
    width: 3
  },
  dataLabels: {
    enabled: false
  },
  xaxis: {
    categories: dailySales.value.map(d => format(new Date(d.date), 'MMM dd')),
    labels: {
      style: {
        colors: '#838A95'
      }
    }
  },
  yaxis: {
    title: {
      text: 'Revenue ($)',
      style: {
        color: '#838A95'
      }
    },
    labels: {
      style: {
        colors: '#838A95'
      },
      formatter: (val: number) => `$${val.toFixed(0)}`
    }
  },
  grid: {
    show: true,
    borderColor: '#EEF3FA',
    strokeDashArray: 0,
    position: 'back'
  },
  tooltip: {
    y: {
      formatter: (val: number) => `$${val.toFixed(2)}`
    }
  }
}))
</script>

