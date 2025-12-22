<template>
  <v-btn
    class="mt-3 no-print"
    size="small"
    color="grey"
    variant="text"
    :prepend-icon="mdiChevronLeft"
    @click="$router.go(-1)"
    :text="$t('back')"
  />
  <div class="voucher-wrapper" v-if="order">
    <div class="voucher">
      <div class="d-flex justify-space-between align-center">
        <div class="col-1 w-25">
          <div v-for="(value, key) in selfInfo" :key="key">
            <div v-if="value">
              <div v-if="key == 'name'">
                <h3>{{ value }}</h3>
              </div>
              <div v-else-if="key == 'activity'">
                <div>{{ value }}</div>
              </div>
              <div v-else>{{ key }}: {{ value }}</div>
            </div>
          </div>
        </div>
        <h3 class="col-2 flex-grow-1 type">
          {{ title }} N°: {{ padStart(order.doc_index?.toString(), 4, '0') }}/2024
        </h3>
        <div
          class="col-3 w-25 d-flex flex-column justify-space-between align-end align-self-stretch"
        >
          <div class="delivery-info" v-if="($route.query.type as any) == DocumentType.DeliveryNote">
            <div v-for="(value, key) in deliveryInfo" :key="key">
              <span>
                <b>{{ key }}:</b> {{ value }}
              </span>
            </div>
          </div>
          <div></div>
          <div class="individual-info">
            <div v-for="(value, key) in individualInfo" :key="key">
              <span v-if="value">{{ key }}: {{ value }}</span>
            </div>
          </div>
        </div>
      </div>

      <table cellpadding="10" cellspacing="0" width="100%">
        <thead>
          <tr>
            <th align="left">N°</th>
            <th align="left">Designation</th>
            <th align="left">Quantity</th>
            <th align="left">Prix HT</th>
            <th align="left">Montant HT</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="line in items" :key="line.index">
            <td v-for="(value, i) in line" :key="i">
              {{ value }}
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr v-for="(value, key) in totalItems" :key="key">
            <td colspan="3" class="no-border"></td>
            <td>
              <strong>{{ key }}</strong>
            </td>
            <td>
              <strong>{{ value }}</strong>
            </td>
            <!-- Replace with actual total -->
          </tr>
        </tfoot>
      </table>
      <div class="total-words">{{ totalWords }}</div>
    </div>
    <div class="actions no-print">
      <v-btn class="mr-5" @click="print()">{{ $t('print') }}</v-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { pick, padStart } from 'lodash'
import n2words from 'n2words'
import { format } from 'date-fns'
import { useLiveQueryCustom } from '@/composables/pouchdb/useLiveQuery'
import { getDoc, queryDocs } from '@/pouchdb/queries'
import { mdiChevronLeft } from '@mdi/js'

import self from '@/composables/localStore/useSelf'

import { DocumentType } from '@/models/models'
import type { OrderData } from '@/composables/db/orders/useGetOrdersDb'
import type { Tables } from '@/types/database.types'

const route = useRoute()
const order = ref<OrderData | null>(null)

// Helper to load order data with all relations
async function loadOrderData(orderId: string): Promise<OrderData | null> {
  const orderDoc = await getDoc<'orders'>('orders', orderId)
  if (!orderDoc) return null

  // Load related data in parallel
  const [individual, client, payments, orderLines, delivery] = await Promise.all([
    orderDoc.individual_id ? getDoc<'individuals'>('individuals', orderDoc.individual_id) : null,
    orderDoc.client_id ? getDoc<'organizations'>('organizations', orderDoc.client_id) : null,
    queryDocs<'payments'>('payments', {
      selector: { order_id: orderId, _deleted: { $ne: true } } as any
    }),
    queryDocs<'order_lines'>('order_lines', {
      selector: { order_id: orderId, _deleted: { $ne: true } } as any
    }),
    orderDoc.delivery_id ? getDoc<'deliveries'>('deliveries', orderDoc.delivery_id) : null
  ])

  // Load products for order lines
  const productIds = [...new Set(orderLines.map((ol) => ol.product_id))]
  const products = await Promise.all(
    productIds.map((id) => getDoc<'products'>('products', id))
  ).then((results) => results.filter((r): r is Tables<'products'> => r !== null))

  const productsMap = new Map(products.map((p) => [p.id, p]))

  // Build order lines with products
  const orderLinesWithProducts = orderLines.map((ol) => ({
    ...ol,
    product: productsMap.get(ol.product_id)!
  }))

  return {
    ...orderDoc,
    individual: individual || undefined,
    client: client || undefined,
    payments: payments || [],
    order_lines: orderLinesWithProducts as any,
    delivery: delivery || undefined
  } as OrderData
}

const orderQuery = useLiveQueryCustom<OrderData>(async () => {
  const orderId = route.params.order_id as string
  if (!orderId) return []
  const orderData = await loadOrderData(orderId)
  if (orderData) {
    order.value = orderData
    return [orderData]
  }
  return []
})

const title = computed(() =>
  order.value?.document_type === DocumentType.DeliveryNote ? 'Bon de livraison' : 'Bon'
)

const totalWords = computed(() => {
  let number = totalItems.value.total || 0
  let integerPart = Math.floor(number)
  let decimalPart = number % 1
  let words = n2words(integerPart, { lang: 'fr' })

  if (decimalPart !== 0) {
    words += ' virgule ' + n2words(Math.floor(decimalPart * 10), { lang: 'fr' })
  }
  return `${words} dinars alg`
})

const selfInfo = computed(() => {
  let selfInfo = self.value.current_warehouse
  if (!selfInfo) return
  selfInfo = {
    ...selfInfo,
    name: selfInfo.name,
    'R.C': selfInfo.rc,
    'N°tel': selfInfo.phone
  } as any
  const desiredOrder = ['name', 'activity', 'address', 'R.C', 'nif', 'nis', 'art', 'N°tel']
  return pick(selfInfo, desiredOrder)
})

const individualInfo = computed(() => {
  const individualInfoKeys = ['date', 'name', 'N°tel']
  let individual = {
    date: format(order.value?.date || '', 'dd-MM-yyyy'),
    name: order.value?.individual?.name,
    'N°tel': order.value?.individual?.phone
  }
  return pick(individual, individualInfoKeys)
})

const deliveryInfo = computed(() => {
  const deliveryInfoKeys = ['chauffeur', 'N°tel', 'matricule', 'destination']
  let delivery = {
    ...order.value?.delivery,
    chauffeur: order.value?.delivery?.driver_name,
    'N°tel': order.value?.delivery?.phone
  }
  return pick(delivery, deliveryInfoKeys)
})

const items = computed(() =>
  order.value?.order_lines?.map((o, i) => {
    return {
      index: i,
      product_name: o.product?.name,
      qte: o.qte,
      unit_price: o.unit_price,
      total_price: o.total_price
    }
  })
)

const totalItems = computed(() => {
  return {
    total: order.value?.total_price
  }
})

function print() {
  window.print()
}
</script>

<style>
.voucher {
  text-transform: capitalize;
  white-space: nowrap;
  margin: auto;
  transform-origin: top; /* Ensure scaling happens from the top */
  max-height: calc(100% / 3);

  @media (min-width: 1024px) {
    /* Target screens larger than 1024px (typical desktop size) */
    max-width: 75%;
  }

  table {
    margin-top: 1.5rem;
  }

  th,
  td {
    border: 1px solid black;
    border-collapse: collapse; /* Ensures borders don't double up */
    padding: 2px 4px;
  }

  .no-border {
    border: none;
  }

  .type {
    text-decoration: underline;
    text-align: center;
  }

  .total-words {
    text-transform: none;
    padding: 1rem;
    text-align: end;
  }

  .delivery-info {
    max-width: min-content;
    font-size: 0.6rem;
    white-space: nowrap;
  }
}

@media print {
  .voucher-wrapper {
    max-height: 100vh; /* Ensure the vouchers fit on one page */
  }

  .voucher {
    font-size: x-small;
    max-width: none;
    margin: 0;
    page-break-inside: avoid; /* Prevent breaking inside voucher */
    max-height: calc(100vh / 3);
  }

  .no-print {
    display: none;
  }
}

.actions {
  position: fixed;
  bottom: 0;
  right: 0;
  padding: 2rem;
}
</style>
