<template>
  <MainHeader />
  <MainSidebar />
  <div
    class="main-content bg_gray d-flex flex-column transition overflow-hidden"
  >
    <BreadcrumbMenu pageTitle="Products List" />
    <FilterContent
      v-model:search="search"
      btnText="Product"
      btnLink="/create-product"
      required-permission="create_product"
      :export-data="exportData"
      :export-columns="exportColumns"
      export-title="Products List"
      export-filename="products"
    />
    <ProductsList :products="filteredProducts" ref="productsListRef" />

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useProductsQuery, type ProductData } from '@/composables/db/products/useGetProductsDb'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import FilterContent from '../../components/Common/FilterContent.vue'
import ProductsList from '../../components/Products/ProductsList/ProductsList.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

const { q: productsQuery } = useProductsQuery()
const productsListRef = ref()
const search = ref('')

const products = computed(() => (productsQuery.rows.value || []) as unknown as ProductData[])

const filteredProducts = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return products.value

  return products.value.filter((p) => {
    const name = (p.name || '').toLowerCase()
    const code = (p.code || '').toLowerCase()
    return name.includes(term) || code.includes(term)
  })
})

const exportColumns = [
  { key: 'name', label: 'Name' },
  { key: 'code', label: 'Code' },
  { key: 'price', label: 'Price' },
  { key: 'cost_price', label: 'Cost Price' },
  { key: 'qty', label: 'Quantity' },
  { key: 'stock_alert', label: 'Stock Alert' }
]

const exportData = computed(() => {
  return products.value.map((p) => ({
    name: p.name || '',
    code: p.code || '',
    price: Number(p.price || 0).toFixed(2),
    cost_price: p.cost_price ? Number(p.cost_price).toFixed(2) : '',
    qty: p.qty || 0,
    stock_alert: p.alert_qty ?? p.stock_alert ?? 10
  }))
})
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