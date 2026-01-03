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
  <div class="invoice-wrapper">
    <div v-if="order" ref="invoice" class="invoice">
      <div class="row-1">
        <div v-for="(value, key) in selfInfo" :key="key">
          <div v-if="key == 'name'">
            <h3>{{ value }}</h3>
          </div>
          <div v-else-if="key == 'activity'">
            <div>{{ value }}</div>
          </div>
          <div v-else>{{ key }}: {{ value }}</div>
        </div>
        <h3 class="type pa-4">
          {{ title }}
          <span v-if="order.doc_index">
            N°: {{ padStart(order.doc_index.toString(), 4, '0') }}/2024
          </span>
        </h3>
        <div class="d-flex justify-space-between align-center ga-4">
          <div>
            <div v-for="(value, key) in consumer" :key="key">{{ key }}: {{ value }}</div>
          </div>
          <div class="mt-6 text-decoration-underline">
            SPA LE: {{ format(order.date, 'dd-MM-yyyy') }}
          </div>
        </div>
      </div>
      <div class="row-2">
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
        <div v-if="order?.payment_method" class="payment-method mt-5">
          Mode de payment: {{ order?.payment_method }}
        </div>
        <div v-if="totalWords" class="total-words">
          Arréter la préforma a la somme de: <b>{{ totalWords }}</b>
        </div>
      </div>
      <div
        class="delivery-info row-2"
        v-if="($route.query.type as any) == DocumentType.DeliveryNote"
      >
        <div class="d-flex align-center" v-for="(value, key) in deliveryInfo" :key="key">
          <span class="font-weight-bold">{{ key }}:</span>
          <span>&nbsp;{{ value }}</span>
        </div>
      </div>
    </div>
    <div class="actions no-print">
      <v-btn class="mr-5" @click="print()">print</v-btn>
      <v-btn @click="downloadInvoice()">download</v-btn>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { pick, round, padStart } from 'lodash'
import html2pdf from 'html2pdf.js'
import n2words from 'n2words'
import { format } from 'date-fns'
import { mdiChevronLeft } from '@mdi/js'

import self from '@/composables/localStore/useSelf'

import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'

import { ConsumerType, DocumentType } from '@/models/models'

const route = useRoute()

const { q, params, isReady } = useOrdersQuery()

params.order_id = route.params.order_id as string
isReady.value = true

const order = computed(() => q.rows.value?.[0])

const title = computed(() =>
  order.value?.document_type === DocumentType.DeliveryNote ? 'bon de livraison' : 'facture'
)

const consumerType = computed(() =>
  order.value?.client?.rc ? ConsumerType.Organization : ConsumerType.Individual
)

const totalWords = computed(() => {
  if (consumerType.value === ConsumerType.Individual) return undefined
  let number = totalItems.value['T.T.C'] || 0
  let integerPart = Math.floor(number)
  let decimalPart = number % 1

  let words = n2words(integerPart, { lang: 'fr' })
  if (decimalPart !== 0) {
    words += ' virgule ' + n2words(Math.floor(decimalPart * 10), { lang: 'fr' })
  }
  return `${words} dinars alg`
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

const selfInfo = computed(() => {
  let selfInfo = self.value.current_org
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

const consumer = computed(() => {
  let organization = { ...order.value?.client }

  organization = { ...organization, client: organization.name } as any
  const desiredOrder = ['client', 'rc', 'nif', 'nis', 'art', 'address', 'activity']
  return pick(organization, desiredOrder)
})

const items = computed(() =>
  order.value?.order_lines?.map((o, i) => {
    return {
      index: i,
      product_name: o.product?.name,
      qte: `${o.qte} ${o.product.unit || ''}`,
      unit_price: o.unit_price,
      total_price: o.total_price
    }
  })
)

const totalItems = computed(() => {
  const isOrganization = consumerType.value == ConsumerType.Organization
  if (isOrganization) {
    return {
      total: order.value?.total_price,
      'T.V.A 19%': round((order.value?.total_price! * 19) / 100, 0),
      'T.T.C': round((order.value?.total_price! * 119) / 100, 0)
    }
  } else
    return {
      total: order.value?.total_price
    }
})

function print() {
  window.print()
}

function downloadInvoice() {
  const invoiceElement = document.querySelector('.invoice') // Select the invoice element
  if (!invoiceElement) return // Ensure the element exists

  // Backup original styles
  const originalMaxWidth = (invoiceElement as any).maxWidth
  const originalTransform = (invoiceElement as any).transform

  // Remove max-width and scale
  ;(invoiceElement as any).style.maxWidth = 'none'
  ;(invoiceElement as any).transform = 'none'

  // Configuration for html2pdf
  const opt = {
    margin: [10, 10, 10, 10], // Margins in mm
    filename: 'invoice.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 }, // Scale for better resolution
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  }

  // Generate and save the PDF
  html2pdf()
    .from(invoiceElement)
    .set(opt)
    .save()
    .then(() => {
      ;(invoiceElement as any).maxWidth = originalMaxWidth
      ;(invoiceElement as any).transform = originalTransform
    })
}
</script>

<style>
.invoice {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-transform: capitalize;
  margin: 0 auto; /* Add 10mm margin on top and bottom, auto for centering */
  transform: scale(0.7); /* Scale down for screen display */
  transform-origin: top; /* Ensure scaling happens from the top */
  white-space: nowrap;
  border: 1px solid;
  padding: 1rem;
  aspect-ratio: 1 / 1.414;

  @media (min-width: 1024px) {
    max-width: 50%;
  }

  table {
    margin-top: 25px;
    width: 100%; /* Ensure table takes full width */
  }

  th,
  td {
    border: 1px solid black;
    border-collapse: collapse;
    padding: 4px 8px;
  }

  .no-border {
    border: none;
  }

  .type {
    margin-top: 5px;
    text-decoration: underline;
    text-align: center;
  }

  .payment-method {
    text-transform: none;
  }

  .total-words {
    text-transform: none;
  }

  .delivery-info {
    max-width: min-content;
    white-space: nowrap;
    padding: 1rem;
    border: 1px solid slategrey;
  }
}

@media print {
  .invoice {
    margin: auto; /* Keep margins on print */
    transform: none; /* Remove scaling for print */
    max-width: none;
    page-break-inside: avoid; /* Prevent breaking inside the invoice */
    border: none;
    padding: none;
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
