<template>
  <form @submit.prevent="submitForm" class="pb-60">
    <div class="row">
      <div class="col-xxl-9 col-xl-8 col-lg-8 pe-xxl-6 mb-md-25">
        <div class="row gx-xxl-6 gy-4">
          <div class="col-lg-6">
            <UInput
              v-model="proxyForm.name"
              :label="$t('product-name')"
              :placeholder="$t('enter-product-name')"
              required
            />
          </div>
          <div class="col-lg-6">
            <UInput
              v-model="proxyForm.code"
              :label="$t('code')"
              :placeholder="$t('enter-product-code')"
              required
            />
          </div>

          <div class="col-lg-6">
            <UInput v-model="proxyForm.bar_code" :label="$t('code-product')" :placeholder="$t('scan-code')" />
          </div>

          <div class="col-lg-6">
            <div class="form-group mb-25">
              <label class="d-block fs-14 text-black mb-2">{{ $t('category') }}</label>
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
            <UInput
              v-model="proxyForm.cost_price"
              :label="$t('product-cost')"
              :placeholder="$t('enter-product-cost')"
              required
            />
          </div>

          <div class="col-lg-6">
            <UInput
              v-model="proxyForm.price"
              :label="$t('product-price')"
              :placeholder="$t('enter-product-price')"
              required
            />
          </div>

          <div class="col-lg-6">
            <UInput
              v-model="proxyForm.init_qty"
              :label="$t('product-quantity')"
              placeholder="01"
              :readonly="isEdit"
            />
          </div>

          <div class="col-lg-6">
            <UInput :label="$t('stock-alert-label')" placeholder="0" type="number" />
          </div>

          <div class="col-12">
            <button
              class="btn style-one border-0 fw-medium text-white rounded-1 fs-md-15 fs-lg-16"
              type="submit"
            >
              {{ $t('submit-product') }}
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
import { useI18n } from 'vue-i18n'
import useVuelidate from '@vuelidate/core'
import { required, minValue, numeric } from '@vuelidate/validators'

import { useGetProductsCategoriesDb } from '@/composables/db/products/useGetProductsCategoriesDb'
import self from '@/composables/localStore/useSelf'

import UInput from '@/components/UI/UInput.vue'

const { t } = useI18n()

const emits = defineEmits<{
  (e: 'submit'): void
}>()
const props = defineProps<{
  isEdit?: boolean
}>()

const model = defineModel<Record<string, any>>('product', {
  default: () => ({
    code: '',
    name: '',
    warehouse_id: self.value.current_warehouse?.id || '',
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
  warehouse_id: self.value.current_warehouse?.id || '',
  init_qty: 0,
  price: 0,
  cost_price: null as number | null,
  bar_code: null as string | null
})

const categoryForm = defineModel<Record<string, any>>('category', {
  default: () => ({
    name: '',
    warehouse_id: self.value.current_warehouse?.id || ''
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
  () => (categoriesQuery.rows.value || []) as unknown as Record<string, any>[]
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
      warehouse_id: self.value.current_warehouse?.id || ''
    }
  }
}

function submitForm() {
  model.value = {
    ...proxyForm,
    warehouse_id: proxyForm.warehouse_id || self.value.current_warehouse?.id || '',
    category_id: proxyForm.category_id || null
  }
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
