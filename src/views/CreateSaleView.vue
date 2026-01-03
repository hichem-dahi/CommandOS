<template>
  <v-container fluid class="pa-6 bg-white border rounded-lg">
    <h2 class="mb-15">{{ $t('add-sale') }}</h2>

    <!-- Sale type -->
    <div class="mb-5">
      <v-btn-toggle v-model="form.type" mandatory divided color="primary">
        <v-btn value="sale"> {{ $t('sale') }} </v-btn>
        <v-btn value="order"> {{ $t('order') }} </v-btn>
      </v-btn-toggle>
    </div>

    <v-row>
      <!-- MAIN CONTENT -->
      <v-col md="8">
        <!-- Client -->
        <v-row align="center">
          <v-col cols="9">
            <v-select
              :placeholder="$t('add-client')"
              variant="outlined"
              density="compact"
              :items="clients"
              :item-props="itemProps"
              item-value="id"
              hide-details
              :prepend-inner-icon="mdiAccountOutline"
              v-model="form.client_id"
              clearable
            >
            </v-select>
          </v-col>
          <v-col>
            <v-btn size="small" variant="tonal" color="primary" @click.stop="clientDialog = true">
              + {{ $t('new-client') }}
            </v-btn>
            <!-- Dialog outside of v-select -->
            <v-dialog v-model="clientDialog" max-width="500">
              <SelectConsumer>
                <template v-slot:actions="{ v, form }">
                  <v-card-actions>
                    <v-spacer></v-spacer>
                    <v-btn @click="upsertOrganization(v, form)">{{ $t('confirm') }}</v-btn>
                  </v-card-actions>
                </template>
              </SelectConsumer>
            </v-dialog>
          </v-col>
        </v-row>
        <v-row class="my-8" align="end">
          <CreateOrderlines class="mt-5" />
        </v-row>
        <v-row>
          <v-col><ExtraInfo v-if="form.client_id" :consumer-type="consumerType" /></v-col>
        </v-row>
      </v-col>

      <!-- SUMMARY -->
      <v-col md="4">
        <v-card class="pa-6 rounded-xl" elevation="1">
          <div class="text-uppercase mb-1">{{ $t('total') }}</div>
          <div class="text-h3 font-weight-bold mb-6">{{ form.total_price }}</div>
          <v-divider />
          <v-text-field
            class="text-right-field"
            :prefix="$t('payment')"
            variant="underlined"
            hide-details
            v-model.number="paymentForm.amount"
          />

          <v-text-field
            class="text-right-field"
            :prefix="$t('reduction')"
            variant="underlined"
            hide-details
            v-model.number="form.reduction"
          />

          <v-divider />

          <div class="d-flex justify-space-between text-h6 mb-3 mt-3">
            <span class="text-grey">{{ $t('remaining') }}</span>
            <span class="text-success font-weight-bold">{{ toPay }} </span>
          </div>
          <v-divider />

          <div class="mt-6">
            <v-checkbox
              hide-details
              v-model="isPrint"
              :label="`${$t('print')} ${$t(getLabelNameByDocumentType(form.document_type) || '')}`"
            >
            </v-checkbox>
            <v-btn
              color="primary"
              rounded
              block
              class="mb-3"
              @click="submitSale"
              :loading="isLoading"
            >
              {{ $t('confirm') }}
            </v-btn>
            <v-btn variant="outlined" rounded block @click="handleReset">
              {{ $t('reset') }}
            </v-btn>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-row>
      <v-col>
        <!-- FOOTER ACTIONS -->
        <div class="d-flex justify-space-between">
          <div class="d-flex ga-2 flex-wrap">
            <v-chip
              v-for="(_, i) in savedSales"
              :key="i"
              @click="restoreSale(i)"
              size="small"
              color="secondary"
              variant="tonal"
            >
              {{ $t('sale') }} #{{ i }}
            </v-chip>
          </div>
          <v-btn
            variant="text"
            :prepend-icon="mdiClockOutline"
            color="info"
            @click="saveSale"
            rounded
            density="compact"
            size="small"
          >
            {{ $t('save-for-later') }}</v-btn
          >
        </div>
      </v-col>
    </v-row>
    <v-divider class="mt-8 mb-16" />
    <OrdersTable :orders="orders">
      <template #title>
        <div class="d-flex justify-space-between align-center">
          <div class="text-h5 pa-4">{{ $t('sales-list') }}</div>
        </div>
      </template>
      <template #top>
        <div class="d-flex align-center justify-space-between flex-wrap ga-4">
          <FilterBar class="flex-grow-1" v-model="filters" />

          <div class="d-flex align-center ga-2">
            <v-chip size="small" color="primary" variant="tonal">
              {{ ordersCount }}
            </v-chip>
            <v-chip size="small" color="secondary" variant="tonal">
              {{ $t('total') }}: {{ ordersTotal }} {{ $t('DA') }}
            </v-chip>
          </div>
        </div>
      </template>
    </OrdersTable>
  </v-container>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue'
import useVuelidate, { type Validation } from '@vuelidate/core'
import { cloneDeep, isString, sum } from 'lodash'
import { useLocalStorage } from '@vueuse/core'
import { useLiveQuery } from '@electric-sql/pglite-vue'
import { mdiAccountOutline, mdiClockOutline } from '@mdi/js'
import { useRouter } from 'vue-router'

import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'
import { useUpdateProductsQtyDb } from '@/composables/db/products/useUpdateProductsQtyDb'
import { useProductsQuery } from '@/composables/db/products/useGetProductsDb'
import { useOrdersQuery, type OrderData } from '@/composables/db/orders/useGetOrdersDb'

import { processStockMovementsForOrder } from '@/composables/useStockManage'
import { useOrdersFilters } from './OrdersView/composables/useOrdersFilters'

import self from '@/composables/localStore/useSelf'

import CreateOrderlines from './OrdersView/CreateOrderStepper/CreateOrderlines.vue'
import FilterBar from './OrdersView/FilterBar.vue'
import OrdersTable from './OrdersView/OrdersTable.vue'
import ExtraInfo from './OrdersView/CreateOrderStepper/ExtraInfo.vue'
import SelectConsumer from './OrdersView/CreateOrderStepper/SelectConsumer.vue'

import {
  clientForm,
  deliveryForm,
  form,
  orderlinesForm,
  paymentForm,
  resetOrderForm,
  type RequiredFields
} from './OrdersView/CreateOrderStepper/state'

import { ConsumerType, DocumentType, OrderStatus } from '@/models/models'
import type { Tables, TablesInsert } from '@/types/database.types'

const $v = useVuelidate()
const router = useRouter()

const savedSales = useLocalStorage('savedSales', [] as any[])

const upsertOrdersDb = useUpsertDataDb<Tables<'orders'>>('orders')
const upsertOrderlinesDb = useUpsertDataDb<Tables<'order_lines'>>('order_lines')
const upsertPaymentsDb = useUpsertDataDb<Tables<'payments'>>('payments')
const upsertOrganizationDb = useUpsertDataDb<Tables<'organizations'>>('organizations')
const upsertDeliveriesDb = useUpsertDataDb<Tables<'deliveries'>>('deliveries')
const upsertStockMovementsDb = useUpsertDataDb<Tables<'stock_movements'>>('stock_movements')
const updateProductsQtyDb = useUpdateProductsQtyDb()
const upsertNotificationsDb = useUpsertDataDb<Tables<'notifications'>>('notifications')

const { q: productsQuery } = useProductsQuery()
const { q: ordersQuery, isReady, params } = useOrdersQuery()
isReady.value = true
const { filters, startDate, endDate } = useOrdersFilters()

watchEffect(() => {
  params.date_gte = startDate.value
  params.date_lte = endDate.value
  params.doc_type = filters.docType
  params.status = filters.status
})

const lastBarcode = ref('')
const clientDialog = ref(false)
const buffer = ref('')
const isPrint = ref(false)

const organizationsQuery = useLiveQuery<Tables<'organizations'>>(
  'SELECT * FROM public.organizations WHERE _deleted = false AND org_id = $1;',
  [self.value.current_org?.id]
)

const clients = computed(() => organizationsQuery.rows.value || [])
const orders = computed(() => (ordersQuery.rows.value || []) as OrderData[])
const products = computed(() => productsQuery.rows.value || [])
const isLoading = computed(
  () =>
    upsertOrderlinesDb.isLoading.value ||
    upsertOrdersDb.isLoading.value ||
    upsertPaymentsDb.isLoading.value
)
const ordersCount = computed(() => orders.value?.length || 0)
const ordersTotal = computed(() =>
  (orders.value || []).reduce((sum, o) => sum + Number(o.total_price || 0), 0)
)
const toPay = computed(() => Math.max(0, form.total_price - Number(paymentForm.amount || 0)))

const client = computed(() => clients.value.find((c) => c.id === form.client_id))
const consumerType = computed<ConsumerType>(() =>
  client.value?.rc ? ConsumerType.Organization : ConsumerType.Individual
)

const itemProps = (item: Tables<'organizations'>) => {
  if (isString(item)) return item
  return {
    title: item.name,
    subtitle: item.phone
  }
}

function selectProduct(
  barcode: string,
  orderlines: RequiredFields<TablesInsert<'order_lines'>>[]
): RequiredFields<TablesInsert<'order_lines'>>[] {
  const orderlinesTmp = cloneDeep(orderlines)

  // Find the product using the barcode
  const product = products.value.find((p) => p.bar_code === barcode)
  if (!product) return orderlinesTmp

  // Check if an orderline already exists for this product
  const existingOrderline = orderlinesTmp.find((o) => o.product_id === product.id)

  if (existingOrderline) {
    // Increment quantity if the product already exists in the order
    existingOrderline.qte++
  } else {
    // Find an empty orderline or create a new one
    const emptyOrderline = orderlinesTmp.find((o) => !o.product_id)

    const baseOrderline = {
      product_id: product.id,
      qte: 1,
      unit_price: product.price,
      unit_cost_price: product.cost_price,
      total_price: product.price,
      order_id: '',
      org_id: self.value.current_org?.id || ''
    }

    if (emptyOrderline) {
      Object.assign(emptyOrderline, baseOrderline)
    } else {
      orderlinesTmp.push(baseOrderline)
    }
  }

  return orderlinesTmp
}

function saveSale() {
  const order = {
    ...form,
    client: clientForm.value,
    order_lines: orderlinesForm.value,
    _synced: false
  }
  savedSales.value.push(order)
  resetOrderForm()
}

function restoreSale(i: number) {
  const { client, order_lines, ...sale } = savedSales.value[i]
  if (sale) {
    if (client) {
      clientForm.value = { ...client }
    }
    if (order_lines) {
      orderlinesForm.value = cloneDeep(order_lines)
    }
    Object.assign(form, sale)

    savedSales.value.splice(i, 1)
  }
}

async function submitSale() {
  $v.value.$touch()
  if (!$v.value.$invalid) {
    if (form.type === 'sale') {
      form.status = OrderStatus.Confirmed
    } else if (form.type === 'order') {
      form.status = OrderStatus.Pending
    }
    if (form.document_type === DocumentType.DeliveryNote) {
      const state = await upsertDelivery(deliveryForm.value)
      const deliveryId = state?.data?.rows[0].id
      if (deliveryId) form.delivery_id = deliveryId
    }
    upsertOrdersDb.execute([{ ...form, _synced: false }])
  }
}

function goDocPage(order: OrderData) {
  const routeName = getRouteNameByDocumentType(order)
  if (routeName) {
    router.push({
      name: routeName,
      params: { order_id: order.id },
      query: { type: order.document_type }
    })
  }
}

function getRouteNameByDocumentType(order: Tables<'orders'>) {
  const client = clients.value.find((c) => c.id === order.client_id)
  switch (order.document_type) {
    case DocumentType.Proforma:
      return 'preforma'
    case DocumentType.Invoice:
      return 'invoice'
    case DocumentType.Voucher:
      return 'voucher'
    case DocumentType.DeliveryNote:
      return client?.rc ? 'invoice' : 'voucher'
    default:
      return null
  }
}

function getLabelNameByDocumentType(documentType: DocumentType) {
  switch (documentType) {
    case DocumentType.Proforma:
      return 'preforma'
    case DocumentType.Invoice:
      return 'invoice'
    case DocumentType.Voucher:
      return 'voucher'
    case DocumentType.DeliveryNote:
      return 'delivery-note'
    default:
      return null
  }
}

function handleReset() {
  resetOrderForm()
  $v.value.$reset()
}

function upsertDelivery(form?: TablesInsert<'deliveries'>) {
  if (form) return upsertDeliveriesDb.execute([form])
}

function insertPayment(payment: TablesInsert<'payments'>) {
  upsertPaymentsDb.execute([
    {
      ...payment,
      _synced: false
    }
  ])
}

function updateProductQuantities(ids: string[]) {
  updateProductsQtyDb.stockMovementsIds.value = ids
  updateProductsQtyDb.execute()
}

function insertNotification(title: string, body: string) {
  upsertNotificationsDb.execute([
    {
      title,
      body,
      org_id: '',
      url: `/order/${upsertOrdersDb.data.value?.[0].id}`,
      _synced: false
    }
  ])
}
function upsertOrganization(v: Validation, form?: TablesInsert<'organizations'>) {
  v.$touch()
  if (form && !v.$invalid) return upsertOrganizationDb.execute([form])
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    if (buffer.value) {
      lastBarcode.value = buffer.value
      orderlinesForm.value = selectProduct(lastBarcode.value, orderlinesForm.value)
      console.log('Scanned barcode:', buffer)
    }
    buffer.value = ''
    return
  }

  if (event.key.length === 1) {
    buffer.value += event.key
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown)
})

upsertOrganizationDb.onSuccess((data) => {
  form.client_id = data[0].id
  clientDialog.value = false
})

upsertOrdersDb.onSuccess((data) => {
  const order = data[0]
  const order_id = order?.id

  if (order_id) {
    upsertOrderlinesDb.execute(
      orderlinesForm.value?.map((o) => ({
        ...o,
        order_id,
        _synced: false
      }))
    )

    if (paymentForm.amount > 0) {
      insertPayment({ ...paymentForm, order_id })
    }

    resetOrderForm()
    $v.value.$reset()
  }
})

watch(
  [() => upsertOrderlinesDb.isSuccess.value, () => upsertOrdersDb.isSuccess.value],
  async ([isSuccess1, isSuccess2]) => {
    const order_lines = upsertOrderlinesDb.data.value
    const order = upsertOrdersDb.data.value?.[0]

    if (isSuccess1 && isSuccess2 && order_lines && order) {
      const data = {
        order_lines,
        id: order.id
      }
      const stockMovements = processStockMovementsForOrder(data, 'deduct')
      upsertStockMovementsDb.execute(
        stockMovements.map((s) => ({
          ...s,
          _synced: false // Add the synced property
        }))
      )
      const body =
        order_lines
          .map((line) => {
            const product = products.value.find((p) => p.id === line.product_id)
            return product ? `${line.qte} ${product.name}` : `${line.qte} Unknown Product`
          })
          .join(', ') + ` — ${order.total_price} DA`

      insertNotification('Vente réalisée', body)
    }
  }
)

upsertStockMovementsDb.onSuccess((data) => {
  const ids = data.map((s) => s.id)
  updateProductQuantities(ids)
})

upsertNotificationsDb.onSuccess(() => {
  if (isPrint.value) goDocPage(upsertOrdersDb.data.value[0])
})

watch(
  () => form.total_price,
  (total_price) => {
    paymentForm.amount = total_price
  }
)

watchEffect(() => {
  form.total_price = sum(orderlinesForm.value?.map((e) => e.total_price)) - (form.reduction || 0)

  if (paymentForm.amount && paymentForm.amount > 0) {
    form.paid_price = paymentForm.amount
  }
})
</script>
<style>
.text-right-field input {
  text-align: right;
}
</style>
