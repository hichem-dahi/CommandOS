<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <BreadcrumbMenu pageTitle="Edit Products" />
    <CreateProducts
      v-if="form.id"
      v-model:product="form"
      v-model:category="categoryForm"
      @submit="submitForm"
      :isEdit="true"
    />
    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clone, isString } from 'lodash'
import useVuelidate from '@vuelidate/core'

import { useProductsQuery, type ProductData } from '@/composables/db/products/useGetProductsDb'
import { useProductService } from '@/composables/services/useProductService'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import CreateProducts from '../../components/Products/CreateProducts/CreateProducts.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

import type { TablesInsert } from '@/types/database.types'

const route = useRoute()
const router = useRouter()

const $v = useVuelidate()

const productQuery = useProductsQuery()
const productService = useProductService()

const defaultProductForm = () => ({
  id: '',
  code: '',
  name: '',
  org_id: '',
  category_id: null as string | null,
  init_qty: 0,
  price: 0,
  cost_price: null as number | null,
  bar_code: null as string | null
})

const form = ref(defaultProductForm())

if (isString(route.params.id)) productQuery.product_id.value = route.params.id

const product = computed<ProductData | undefined>(() => productQuery.q.rows.value?.[0])

const categoryForm = ref<TablesInsert<'products_categories'>>({
  name: '',
  org_id: ''
})

async function submitForm() {
  $v.value.$touch()
  if (!$v.value.$invalid && form.value) {
    await productService.upsertProduct(form.value, categoryForm.value)
  }
}

// Watch for success and navigate
watch(
  () => productService.isSuccess.value,
  (isSuccess) => {
    if (isSuccess) {
      router.push({ name: 'ProductsListPage' })
    }
  }
)

watch(
  product,
  (p) => {
    if (!p) return
    const { category, qty, ...productForm } = p
    form.value = { ...clone(productForm) }
  },
  { immediate: true }
)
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
