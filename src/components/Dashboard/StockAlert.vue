<template>
  <div class="card-body p-xl-40">
    <h6 class="card-title fw-semiBold fs-18 mb-30">Stock Alert</h6>
    <div v-if="lowStockProducts.length === 0" class="text-center py-4">
      <p class="text-paragraph fs-14">No products with low stock</p>
    </div>
    <div v-else class="table-responsive style-five">
      <table class="table text-nowrap align-middle mb-0">
        <thead>
          <tr>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0">
              CODE
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">PRODUCT</th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">
              WAREHOUSE
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0">
              QUANTITY
            </th>
            <th scope="col" class="text-title fw-normal fs-14 pt-0 pe-0">
              ALERT QUANTITY
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in lowStockProducts" :key="product.id">
            <td class="shadow-none fw-normal text-black title ps-0">
              <span class="text-optional fs-14">{{ product.code || 'N/A' }}</span>
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ product.name }}
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              {{ warehouseName }}
            </td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">{{ product.qty }}</td>
            <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
              <span class="text-red fw-bold">{{ alertThreshold }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useProductsQuery } from '@/composables/db/products/useGetProductsDb'
import self from '@/composables/localStore/useSelf'

const { q: productsQuery } = useProductsQuery()

// Alert threshold - products with quantity <= this will be shown
const alertThreshold = 10

// Get products with low stock (filtered by store)
const lowStockProducts = computed(() => {
  const products = productsQuery.rows.value || []
  const store_id = self.value.current_store?.id
  
  return products
    .filter((product: any) => {
      // Filter by store if product has store_id, or show all if no store_id filter needed
      const matchesStore = !store_id || product.store_id === store_id
      const qty = product.qty ?? 0
      return matchesStore && qty <= alertThreshold
    })
    .sort((a: any, b: any) => (a.qty ?? 0) - (b.qty ?? 0))
    .slice(0, 10) // Show top 10 low stock items
})

const warehouseName = computed(() => {
  return self.value.current_warehouse?.name || 'N/A'
})
</script>