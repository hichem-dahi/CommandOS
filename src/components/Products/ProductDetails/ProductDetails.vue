<template>
  <div class="card border-0 shadow-none rounded-1 mb-40">
    <div class="card-body p-xl-60">
      <div class="row gx-xxl-6">
        <div class="col-xl-4 col-lg-5 pe-xxl-1">
          <div class="single-product-img">
            <BarcodeView
              v-if="product"
              v-model:barcode="barcode"
              :product="product"
              density="compact"
            />
          </div>
        </div>
        <div class="col-xl-8 col-lg-7 ps-xxl-6">
          <table class="table single-product-table mb-60">
            <tbody>
              <tr>
                <th scope="row">Product Code</th>
                <td>{{ product?.code }}</td>
              </tr>
              <tr>
                <th scope="row">Product name</th>
                <td>{{ product?.name }}</td>
              </tr>
              <tr>
                <th scope="row">Category</th>
                <td>{{ product?.category }}</td>
              </tr>

              <tr>
                <th scope="row">Price</th>
                <td>{{ product?.price }}</td>
              </tr>
              <tr>
                <th scope="row">Cost</th>
                <td>{{ product?.cost_price }}</td>
              </tr>

              <tr>
                <th scope="row">Stock Alert</th>
                <td>
                  <span class="badge badge-outline-green fs-14 fw-semibold">{{}}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import BarcodeView from '@/views/WarehouseView/modals/BarcodeView.vue'

import type { ProductData } from '@/composables/db/products/useGetProductsDb'

const props = defineProps<{
  product: ProductData | undefined
}>()

const barcode = ref<string | null>(props.product?.bar_code || null)

// Update barcode when product changes
watch(
  () => props.product?.bar_code,
  (newBarcode) => {
    barcode.value = newBarcode || null
  },
  { immediate: true }
)
</script>
