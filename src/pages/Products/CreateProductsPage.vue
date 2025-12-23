<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <BreadcrumbMenu pageTitle="Create Products" />
    <CreateProducts @submit="submitForm" v-model:product="form" v-model:category="categoryForm" />

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useVuelidate } from '@vuelidate/core'

import CreateProducts from '@/components/Products/CreateProducts/CreateProducts.vue'
import BreadcrumbMenu from '@/components/Common/BreadcrumbMenu.vue'
import MainHeader from '@/components/Layouts/MainHeader.vue'
import MainSidebar from '@/components/Layouts/MainSidebar.vue'
import MainFooter from '@/components/Layouts/MainFooter.vue'

import { useProductService } from '@/composables/services/useProductService'
import self from '@/composables/localStore/useSelf'

import type { TablesInsert } from '@/types/database.types'

const router = useRouter()
const $v = useVuelidate()

const productService = useProductService()

const defaultProductForm = () => ({
  code: '',
  name: '',
  warehouse_id: self.value.current_warehouse?.id || '',
  category_id: null as string | null,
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

async function submitForm() {
  $v.value.$touch()
  if (!$v.value.$invalid) {
    await productService.upsertProduct(form.value, categoryForm.value)
    router.back()
  }
}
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
