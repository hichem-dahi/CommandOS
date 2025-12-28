<template>
  <div class="card border-0 shadow-none rounded-1 mb-25">
    <div class="card-body p-xl-40">
      <div class="table-responsive">
        <table class="table text-nowrap align-middle mb-0">
          <thead>
            <tr>
              <th
                v-for="column in columns"
                :key="column.key"
                scope="col"
                :class="[
                  'text-title fw-normal fs-14 pt-0',
                  column.align === 'end' && 'pe-0 text-end'
                ]"
              >
                {{ column.label }}
                <img v-if="column.sortable" class="ms-2" :src="icons.sort" alt="Sort" />
              </th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="product in products" :key="product.id">
              <td
                v-for="column in dataColumns"
                :key="column.key"
                class="shadow-none lh-1 fs-14 fw-normal text-paragraph"
              >
                <template v-if="column.key === 'price' || column.key === 'cost_price'">
                  {{ formatCurrency(product[column.key]) }}
                </template>
                <template v-else-if="column.key === 'stock_alert'">
                  {{ getStockAlertValue(product) }}
                </template>
                <template v-else>
                  {{ product[column.key] ?? '-' }}
                </template>
              </td>

              <!-- Actions -->
              <td class="shadow-none lh-1 text-end pe-0">
                <div class="button-group d-flex flex-wrap align-items-center">
                  <router-link
                    :to="{ name: 'ProductDetailsPage', params: { id: product.id } }"
                    title="View"
                  >
                    <img :src="icons.view" alt="View" />
                  </router-link>

                  <router-link
                    v-if="can(PERMISSIONS.EDIT_PRODUCT)"
                    :to="{ name: 'EditProductsPage', params: { id: product.id } }"
                    title="Edit"
                  >
                    <img :src="icons.edit" alt="Edit" />
                  </router-link>

                  <a
                    v-if="can(PERMISSIONS.DELETE_PRODUCT)"
                    class="delete-btn"
                    data-bs-toggle="offcanvas"
                    href="#deletePopup"
                    role="button"
                    aria-controls="deletePopup"
                    @click="deleteProduct(product.id)"
                  >
                    <img :src="icons.delete" alt="Delete" />
                  </a>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
  <div class="row pb-45 align-items-center">
    <div class="col-sm-6">
      <div
        class="d-flex flex-wrap align-items-center justify-content-center justify-content-sm-start page-unit"
      >
        <span class="fs-13">Showing product per page</span>
        <select class="text-title border-0 fs-14 bg-transparent">
          <option value="0">10</option>
          <option value="1">20</option>
          <option value="2">30</option>
        </select>
      </div>
    </div>
    <div class="col-sm-6 text-sm-end text-center">
      <ul class="page-nav list-style">
        <li>
          <a href="#">
            <img src="../../../assets/img/icons/left-arrow-purple.svg" alt="Image" />
          </a>
        </li>
        <li><a href="#" class="active">1</a></li>
        <li><a href="#">2</a></li>
        <li><a href="#">3</a></li>
        <li>
          <a href="#">
            <img src="../../../assets/img/icons/right-arrow-purple.svg" alt="Image" />
          </a>
        </li>
      </ul>
    </div>
  </div>
  <div class="delete-popup offcanvas offcanvas-end border-0" tabindex="-1" id="deletePopup">
    <div class="offcanvas-body p-0">
      <div class="delete-success">
        <img src="../../../assets/img/icons/tick-circle.svg" alt="Image" />
        <span class="text-white fw-medium"> Your product is deleted from the list. </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ProductData } from '@/composables/db/products/useGetProductsDb'
import { useProductService } from '@/composables/services/useProductService'
import { usePermissions } from '@/composables/permissions/usePermissions'
import { PERMISSIONS } from '@/composables/permissions/permissionConfig'

const { t } = useI18n()
const { can } = usePermissions()

type ColumnKey = keyof ProductData | 'actions' | 'stock_alert'

interface Column {
  key: ColumnKey
  label: string
  sortable?: boolean
  align?: 'start' | 'end'
}

const icons = {
  sort: new URL('../../../assets/img/icons/up-down-aroow.svg', import.meta.url).href,
  view: new URL('../../../assets/img/icons/eye.svg', import.meta.url).href,
  edit: new URL('../../../assets/img/icons/edit.svg', import.meta.url).href,
  delete: new URL('../../../assets/img/icons/close.svg', import.meta.url).href
}

const columns: Column[] = [
  { key: 'name', label: t('name-col'), sortable: true },
  { key: 'code', label: t('code-col'), sortable: true },
  { key: 'price', label: t('price-col'), sortable: true },
  { key: 'cost_price', label: t('cost-price-col'), sortable: true },
  { key: 'qty', label: t('quantity-col'), sortable: true },
  { key: 'stock_alert', label: t('stock-alert'), sortable: true },
  { key: 'actions', label: t('action'), align: 'start' }
]

// Columns that map directly to product fields (including computed fields like stock_alert)
const dataColumns = computed(() =>
  columns.filter((c) => c.key !== 'actions')
)

const props = defineProps<{
  products: ProductData[]
}>()

const productService = useProductService()

const products = computed(() => props.products || [])

function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(2)
}

// Get stock alert value - default to 10 if not set
function getStockAlertValue(product: ProductData): string {
  // If product has alert_qty field, use it, otherwise default to 10
  const alertQty = product.alert_qty ?? product.stock_alert ?? 10
  return String(alertQty)
}

async function deleteProduct(id: string) {
  await productService.deleteProduct(id)
}
</script>
