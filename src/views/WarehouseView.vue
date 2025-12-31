<template>
  <div class="d-flex align-end justify-space-between flex-wrap ga-8 pa-4">
    <div class="d-flex align-center ga-8 flex-wrap">
      <v-btn class="my-5" variant="tonal" size="small" :append-icon="mdiPlus" @click="toggleDialog">
        {{ $t('add-product') }}
      </v-btn>
      <v-dialog max-width="400px" v-model="dialog">
        <ProductForm v-model:product="form" v-model:category="categoryForm">
          <template v-slot:actions>
            <v-btn block :loading="upsertProductsDb.isLoading.value" @click="submitForm">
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
import { useLiveQuery } from '@electric-sql/pglite-vue'
import { useVuelidate } from '@vuelidate/core'
import { mdiPlus } from '@mdi/js'

import self from '@/composables/localStore/useSelf'

import { useProductsQuery, type ProductData } from '@/composables/db/products/useGetProductsDb'
import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'

import ProductForm from '@/views/WarehouseView/ProductForm.vue'
import ProductCard from '@/views/WarehouseView/ProductCard.vue'
import FilterBar from './WarehouseView/FilterBar.vue'

import type { Tables, TablesInsert } from '@/types/database.types'

const $v = useVuelidate()

const { q: productsQuery } = useProductsQuery()

const products = computed(() => (productsQuery.rows.value || []) as unknown as ProductData[])

const upsertProductsCategoriesDb =
  useUpsertDataDb<Tables<'products_categories'>>('products_categories')
const upsertProductsDb = useUpsertDataDb<Tables<'products'>>('products')

const dialog = ref(false)

const filters = reactive({
  name: '',
  barcode: ''
})

const defaultProductForm = () => ({
  code: '',
  name: '',
  category_id: '',
  org_id: '',
  init_qty: 0,
  price: 0,
  unit: null,
  cost_price: null as number | null,
  bar_code: null as string | null
})

const form = ref(defaultProductForm())

const categoryForm = ref<TablesInsert<'products_categories'>>({
  name: '',
  org_id: ''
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

const quantitiesQuery = useLiveQuery(
  'SELECT SUM(qty) AS total_quantities FROM public.products_qty pq WHERE pq.org_id = $1',
  [self.value.current_org?.id]
)

const totalCostPriceQuery = useLiveQuery(
  `SELECT SUM((COALESCE(p.cost_price, 0) * COALESCE(pq.qty, 0))) AS total_cost_price
    FROM public.products p
    JOIN public.products_qty pq ON p.id = pq.id
    WHERE pq.qty > 0 AND pq.org_id = $1;`,
  [self.value.current_org?.id]
)

function toggleDialog() {
  dialog.value = !dialog.value
}

async function submitForm() {
  $v.value.$touch()
  if (!$v.value.$invalid) {
    await upsertProductsCategories({
      ...categoryForm.value,
      _synced: false
    })

    const category_id = upsertProductsCategoriesDb.data.value?.[0].id || categoryForm.value.id
    await upsertProducts({ ...form.value, category_id })
    form.value = defaultProductForm()
    dialog.value = false
  }
}

async function upsertProductsCategories(categoryData: TablesInsert<'products_categories'>) {
  await upsertProductsCategoriesDb.execute([{ ...categoryData, _synced: false }])
}

async function upsertProducts(productData: TablesInsert<'products'>) {
  await upsertProductsDb.execute([{ ...productData, _synced: false }])
}
</script>
