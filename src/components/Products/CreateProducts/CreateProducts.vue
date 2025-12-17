<template>
  <form @submit.prevent="submitForm" class="pb-60">
    <div class="row">
      <div class="col-xxl-9 col-xl-8 col-lg-8 pe-xxl-6 mb-md-25">
        <div class="row gx-xxl-6">
          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">Product Name</label>
              <input
                v-model="proxyForm.name"
                type="text"
                class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
                placeholder="Enter Product Name"
                required
              />
              <span class="text-red fs-12 d-none">This field is required!</span>
            </div>
          </div>
          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">Code</label>
              <input
                v-model="proxyForm.code"
                type="text"
                class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
                placeholder="Enter product code"
              />
              <span class="text-red fs-12 d-none">This field is required!</span>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">Code Product</label>
              <input
                v-model="proxyForm.bar_code"
                type="text"
                class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
                placeholder="Scan Code"
              />
              <span class="text-parageaph d-block w-100 fs-12 mt-1 d-none">
                Scan your barcode and select the correct symbology below.
              </span>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">Category</label>
              <input
                list="categories"
                :value="categoryForm.name"
                @input="(e) => handleExistingCategory((e.target as HTMLInputElement)?.value)"
                class="bg-white border-0 rounded-1 fs-14 text-optional"
              />
              <datalist id="categories">
                <option v-for="category in categories" :key="category.id" :value="category.name" />
              </datalist>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">Product Cost</label>
              <input
                v-model="proxyForm.cost_price"
                type="number"
                class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
                placeholder="Enter Product Cost"
                required
              />
              <span class="text-red fs-12 d-none">This field is required!</span>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">Product Price</label>
              <input
                v-model="proxyForm.price"
                type="number"
                class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
                placeholder="Enter Product Price"
                required
              />
              <span class="text-red fs-12 d-none">This field is required!</span>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2"> Product Quantity </label>
              <input
                v-model="proxyForm.init_qty"
                type="number"
                class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
                placeholder="01"
                :readonly="isEdit"
              />
              <span class="text-red fs-12 d-none">This field is required!</span>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">Stock Alert</label>
              <input
                type="number"
                class="w-100 d-block shadow-none fs-14 bg-white rounded-1 text-title"
                placeholder="0"
              />
            </div>
          </div>

          <div class="col-12">
            <button
              class="btn style-one transition border-0 fw-medium text-white rounded-1 fs-md-15 fs-lg-16"
              type="submit"
            >
              Submit Product
            </button>
          </div>
        </div>
      </div>

      <div class="col-xxl-3 col-xl-4 col-lg-4"></div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, reactive, watchEffect } from 'vue'
import useVuelidate from '@vuelidate/core'
import { required, minValue, numeric } from '@vuelidate/validators'

import { useGetProductsCategoriesDb } from '@/composables/db/products/useGetProductsCategoriesDb'

import type { TablesInsert } from '@/types/database.types'

const emits = defineEmits<{
  (e: 'submit'): void
}>()
const props = defineProps<{
  isEdit?: boolean
}>()

const model = defineModel<TablesInsert<'products'>>('product', {
  default: () => ({
    code: '',
    name: '',
    org_id: '',
    category_id: null as string | null,
    init_qty: 0,
    price: 0,
    cost_price: null as number | null,
    bar_code: null as string | null
  })
})

const proxyForm = reactive({
  code: '',
  name: '',
  category_id: '',
  org_id: '',
  init_qty: 0,
  price: 0,
  cost_price: null as number | null,
  bar_code: null as string | null
})

const categoryForm = defineModel<TablesInsert<'products_categories'>>('category', {
  default: () => ({
    name: '',
    org_id: ''
  })
})

const rules = {
  code: { required },
  name: { required },
  init_qty: { required, numeric, minValue: minValue(1) },
  price: { required, numeric, minValue: minValue(1) },
  cost_price: { numeric, minValue: minValue(1) }
}

const $v = useVuelidate(rules, proxyForm)

const { q: categoriesQuery } = useGetProductsCategoriesDb()

const categories = computed(
  () => (categoriesQuery.rows.value || []) as unknown as TablesInsert<'products_categories'>[]
)

const generateRandomNumber = (length: number) => {
  let result = ''
  const characters = '0123456789'
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length))
  }
  return result
}

function handleExistingCategory(item: any) {
  const existingCategory = categories.value.find((c) => c.name === item)
  if (existingCategory) {
    categoryForm.value = { ...existingCategory }
  } else {
    categoryForm.value = {
      name: item,
      org_id: '' // Set appropriate org_id here
    }
  }
}

function submitForm() {
  model.value = { ...proxyForm }
  emits('submit')
}

watchEffect(() => {
  if (model.value) {
    Object.assign(proxyForm, model.value)
  }
})

watchEffect((stop) => {
  const existingCategory = categories.value.find((c) => c.id === proxyForm.category_id)
  if (existingCategory) {
    categoryForm.value = { ...existingCategory }
    stop(() => {})
  }
})
</script>
