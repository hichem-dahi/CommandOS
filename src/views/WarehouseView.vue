<template>
  <div class="d-flex align-end justify-space-between flex-wrap ga-8 pa-4">
    <div class="d-flex align-center ga-8 flex-wrap">
      <v-btn class="my-5" variant="tonal" size="small" :append-icon="mdiPlus" @click="toggleDialog">
        {{ $t('add-product') }}
      </v-btn>
      <v-dialog max-width="400px" v-model="dialog">
        <ProductForm v-model:product="form" v-model:category="categoryForm">
          <template v-slot:actions>
            <v-btn block :loading="productService.isLoading.value" @click="submitForm">
              {{ $t('add') }}
            </v-btn>
          </template>
        </ProductForm>
      </v-dialog>
      <v-divider v-if="!$vuetify.display.mobile" vertical />
      <FilterBar v-model="filters" />
    </div>
    <div class="details text-medium-emphasis text-body-2">
      <div>
        {{ $t('nmb-products-exist') }}:
        <span class="font-weight-bold">{{ products.length }}</span>
      </div>

      <div>
        {{ $t('nmb-qty') }}:
        <span class="font-weight-bold">{{ quantitiesQuery.rows.value?.[0].total_quantities }}</span>
      </div>

      <div>
        {{ $t('total-cost-price') }}:
        <span class="font-weight-bold">
          {{ totalCostPriceQuery.rows.value?.[0].total_cost_price }} {{ $t('DA') }}
        </span>
      </div>
    </div>
  </div>
  <v-container>
    <v-row>
      <v-col v-for="product in filteredProducts" :key="product.id" cols="12" md="3">
        <ProductCard :product="product" />
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useLiveQueryCustom } from '@/composables/pouchdb/useLiveQuery'
import { useVuelidate } from '@vuelidate/core'
import { mdiPlus } from '@mdi/js'
import { queryDocs } from '@/pouchdb/queries'

import self from '@/composables/localStore/useSelf'

import { useProductsQuery, type ProductData } from '@/composables/db/products/useGetProductsDb'
import { useProductService } from '@/composables/services/useProductService'

import ProductForm from '@/views/WarehouseView/ProductForm.vue'
import ProductCard from '@/views/WarehouseView/ProductCard.vue'
import FilterBar from './WarehouseView/FilterBar.vue'

import type { TablesInsert } from '@/types/database.types'

const $v = useVuelidate()

const { q: productsQuery } = useProductsQuery()

const products = computed(() => (productsQuery.rows.value || []) as unknown as ProductData[])

const productService = useProductService()

const dialog = ref(false)

const filters = reactive({
  name: '',
  barcode: ''
})

const defaultProductForm = () => ({
  code: '',
  name: '',
  category_id: '',
  warehouse_id: self.value.current_warehouse?.id || '',
  init_qty: 0,
  price: 0,
  cost_price: null as number | null,
  bar_code: null as string | null
})

const form = ref(defaultProductForm())

const categoryForm = ref<TablesInsert<'products_categories'>>({
  name: '',
  warehouse_id: self.value.current_warehouse?.id || ''
})

const filteredProducts = computed(() =>
  products.value?.filter((product) => {
    const productStr = JSON.stringify(Object.values(product)).toLowerCase()
    const matchesName = productStr.includes(filters.name.toLowerCase() || '')
    const matchesBarcode =
      filters.barcode && product.bar_code ? product.bar_code == filters.barcode : true

    return matchesName && matchesBarcode
  })
)

const quantitiesQuery = useLiveQueryCustom<{ total_quantities: number }>(async () => {
  const storeId = self.value.current_store?.id
  if (!storeId) return [{ total_quantities: 0 }]

  const quantities = await queryDocs('products_qty', {
    selector: {
      store_id: storeId,
      _deleted: { $ne: true }
    } as any
  })

  const total = quantities.reduce((sum, q) => sum + q.qty, 0)
  return [{ total_quantities: total }]
})

const totalCostPriceQuery = useLiveQueryCustom<{ total_cost_price: number }>(async () => {
  const storeId = self.value.current_store?.id
  if (!storeId) return [{ total_cost_price: 0 }]

  const quantities = await queryDocs('products_qty', {
    selector: {
      store_id: storeId,
      qty: { $gt: 0 },
      _deleted: { $ne: true }
    } as any
  })

  const productIds = quantities.map((q) => q.id)
  const products = await Promise.all(
    productIds.map((id) => queryDocs('products', {
      selector: {
        id: id,
        _deleted: { $ne: true }
      } as any
    }))
  ).then((results) => results.flat())

  const productMap = new Map(products.map((p) => [p.id, p]))
  const total = quantities.reduce((sum, q) => {
    const product = productMap.get(q.id)
    const costPrice = product?.cost_price || 0
    return sum + costPrice * q.qty
  }, 0)

  return [{ total_cost_price: total }]
})

function toggleDialog() {
  dialog.value = !dialog.value
}

async function submitForm() {
  $v.value.$touch()
  if (!$v.value.$invalid) {
    await productService.upsertProduct(form.value, categoryForm.value)
    form.value = defaultProductForm()
    categoryForm.value = {
      name: '',
      warehouse_id: self.value.current_warehouse?.id || ''
    }
    dialog.value = false
  }
}
</script>
