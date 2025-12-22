<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <StatusContent :total="total" :benefits="totalBenefits" :total-cost="totalCost" />
    <div class="chart-wrapper style-one d-flex">
      <div class="card border-0 rounded-1 mb-20">
        <div class="card-body p-xl-40">
          <h6 class="card-title fw-semiBold fs-18 mb-30">
            Top Selling Products ({{ new Date().getFullYear() }})
          </h6>
          <div class="chart-body">
            <ProductsChart
              v-if="productLabels.length"
              :data="countsByProduct.map((c) => c.count)"
              :labels="productLabels"
            />
          </div>
        </div>
      </div>
      <div class="card border-0 rounded-1 mb-20">
        <div class="card-body p-xl-40">
          <h6 class="card-title fw-semiBold fs-18 mb-30">This Weeks Sales</h6>
          <SalesChart :series="salesSeries" :labels="labels" />
        </div>
      </div>
    </div>
    <div class="chart-wrapper style-two d-flex">
      <div class="card border-0 rounded-1 mb-20">
        <StockAlert />
      </div>
      <div class="card border-0 rounded-1 mb-20">
        <TopCustomerChart />
      </div>
    </div>
    <div class="chart-wrapper style-three d-flex flex-wrap">
      <div class="card border-0 rounded-1 mb-20">
        <SalesTargetChart />
      </div>
      <div class="card border-0 rounded-1 mb-20">
        <PaymentSentReceivedChart />
      </div>
      <div class="card border-0 shadow-none rounded-1 mb-20">
        <RecentInvoices />
      </div>
    </div>
    <div class="card border-0 shadow-none rounded-1 mb-40">
      <RecentSales />
    </div>

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
  <BannerBar />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { groupBy, sum } from 'lodash'
import { useOrdersQuery, type OrderData } from '@/composables/db/orders/useGetOrdersDb'

// Components
import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import StatusContent from '../../components/Dashboard/StatusContent.vue'
import ProductsChart from '../../components/Dashboard/ProductsChart.vue'
import SalesChart from '../../components/Dashboard/SalesChart.vue'
import StockAlert from '../../components/Dashboard/StockAlert.vue'
import TopCustomerChart from '../../components/Dashboard/TopCustomerChart.vue'
import SalesTargetChart from '../../components/Dashboard/SalesTargetChart.vue'
import PaymentSentReceivedChart from '../../components/Dashboard/PaymentSentReceivedChart.vue'
import RecentInvoices from '../../components/Dashboard/RecentInvoices.vue'
import RecentSales from '../../components/Dashboard/RecentSales.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'
import BannerBar from '@/views/HomeView/BannerBar.vue'

// Today
const today = new Date()

// 7 days ago
const sevenDaysAgo = new Date()
sevenDaysAgo.setDate(today.getDate() - 7)

const salesQuery = useOrdersQuery()
salesQuery.params.date_gte = sevenDaysAgo.toISOString() // greater than or equal 7 days ago
salesQuery.params.date_lte = today.toISOString() // less than or equal toda
salesQuery.isReady.value = true

const sales = computed(() => (salesQuery.q.rows.value as unknown as OrderData[]) || [])
const orderlines = computed(() => sales.value.flatMap((s) => s.order_lines || []))

const salesGroupedByDate = computed(() =>
  groupBy(sales.value, (sale) => new Date(sale.date).toISOString().split('T')[0])
)
const orderlinesGroupedByProduct = computed(() => groupBy(orderlines.value, 'product_id'))

const daysCount = 7 // last 7 days

const labels = ref<string[]>([])
labels.value = Array.from({ length: daysCount }, (_, i) => {
  const d = new Date()
  d.setDate(d.getDate() - (daysCount - 1 - i))
  return d.toISOString().split('T')[0]
})

const salesSeries = computed(() => {
  return [
    {
      name: 'Sales',
      data: labels.value.map((date) => salesGroupedByDate.value[date]?.length || 0)
    }
  ]
})

const countsByProduct = computed(() =>
  Object.entries(orderlinesGroupedByProduct.value).map(([productId, lines]) => {
    return {
      productName: lines[0]?.product.name,
      count: sum(lines.map((l) => l?.qte))
    }
  })
)

const productLabels = computed(
  () => countsByProduct.value.map((c) => c.productName).filter((name): name is string => !!name) // filter out undefined, null, or empty strings
)

const total = computed(() =>
  sales.value.reduce(
    (sum, line) => sum + Number((line.total_price - (line.reduction || 0)).toFixed(2)),
    0
  )
)

const totalCost = computed(() =>
  orderlines.value.reduce(
    (sum, line) => sum + Number(((line.unit_cost_price || 0) * line.qte).toFixed(2)),
    0
  )
)

const totalBenefits = computed(() => Number((total.value - totalCost.value).toFixed(2)))
</script>

<style lang="scss" scoped>
.chart-wrapper {
  margin: 0 -10px;
  .card {
    margin-left: 10px;
    margin-right: 10px;
  }
}
</style>

<style lang="scss" scoped>
.chart-wrapper {
  margin: 0 -10px;
  .card {
    margin-left: 10px;
    margin-right: 10px;
  }
}
</style>
