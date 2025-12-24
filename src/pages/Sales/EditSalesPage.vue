<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <BreadcrumbMenu pageTitle="Edit Sales" />
    <div class="pos-content d-flex align-items-end gap-5 p-4" style="overflow-y: auto">
      <SimplePosContent
        class="flex-grow-1"
        v-if="formOrder"
        v-model:order="formOrder"
        v-model:orderlines="formOrderlines"
      >
        <template #action="{ v }">
          <button
            class="btn btn-primary"
            :disabled="!isModifiable || !isSaveble"
            @click="confirmEdit(v)"
          >
            Confirm Edit
          </button>
        </template>
      </SimplePosContent>
      <button class="btn style-one" type="button" :disabled="!isConfirmed" @click="printOrder">
        Print
        {{
          formOrder?.document_type === DocumentType.Invoice
            ? 'Invoice'
            : formOrder?.document_type === DocumentType.Voucher
              ? 'Voucher'
              : 'Delivery Note'
        }}
      </button>
    </div>
    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>

  <div class="delete-popup offcanvas offcanvas-end border-0" tabindex="-1" id="deletePopup">
    <div class="offcanvas-body p-0">
      <div class="delete-success">
        <img src="../../assets/img/icons/tick-circle.svg" alt="Image" />
        <span class="text-white fw-medium"> Your product is deleted from the list. </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { cloneDeep, isEqual, isString } from 'lodash'
import { type Validation } from '@vuelidate/core'

import {
  useOrdersQuery,
  type OrderData,
  type OrderlineData
} from '@/composables/db/orders/useGetOrdersDb'
import { useSoftDeleteOrderlinesDb } from '@/composables/db/orderlines/useSoftDeleteOrderlinesDb'
import { useUpsertOrderlinesDb } from '@/composables/db/orderlines/useUpsertOrderlinesDb'
import { useUpsertOrdersDb } from '@/composables/db/orders/useUpsertOrdersDb'
import { useUpdateProductsQtyDb } from '@/composables/db/products/useUpdateProductsQtyDb'
import { useUpsertStockMovementsDb } from '@/composables/db/stockMovements/useUpsertStockMovementsDb'
import { processStockMovementsForOrder } from '@/composables/useStockManage'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'
import SimplePosContent from '@/components/Sales/Pos/SimplePosContent.vue'

import type { Tables } from '@/types/database.types'
import { OrderStatus, DocumentType } from '@/models/models'

const route = useRoute()
const router = useRouter()

const softDeleteOrderlinesDb = useSoftDeleteOrderlinesDb()
const upsertOrderlinesDb = useUpsertOrderlinesDb()
const upsertOrderDb = useUpsertOrdersDb()
const upsertStockMovementsDb = useUpsertStockMovementsDb()
const updateProductsQtyDb = useUpdateProductsQtyDb()

const orderQuery = useOrdersQuery()

if (isString(route.params.id)) orderQuery.params.order_id = route.params.id
orderQuery.isReady.value = true

const formOrder = ref<OrderData | null>(null)
const formOrderlines = ref<OrderlineData[]>([])

const oldOrder = computed(() => orderQuery.q.rows.value?.[0] as OrderData)
const isConfirmed = computed(() => formOrder.value?.status === OrderStatus.Confirmed)
const isCancelled = computed(() => formOrder.value?.status === OrderStatus.Cancelled)
const isModifiable = computed(() => formOrder.value?.status !== OrderStatus.Cancelled)

const isModified = computed(() => {
  const filteredOrderlines = (orderlines: OrderlineData[]) =>
    orderlines.map(({ product_id, qte, unit_cost_price }) => ({
      product_id,
      qte,
      unit_cost_price
    }))

  const orderLinesChanged = !isEqual(
    filteredOrderlines(oldOrder.value?.order_lines ?? []),
    filteredOrderlines(formOrderlines.value ?? [])
  )

  const orderHeaderChanged = !isEqual(
    {
      paid_price: Number(oldOrder.value?.paid_price),
      reduction: Number(oldOrder.value?.reduction),
      client_id: oldOrder.value?.client_id
    },
    {
      paid_price: Number(formOrder.value?.paid_price),
      reduction: Number(formOrder.value?.reduction),
      client_id: formOrder.value?.client_id
    }
  )

  return orderLinesChanged || orderHeaderChanged
})

const isSaveble = computed(() => isModified.value && isValidOrderlines.value)

const isValidOrderlines = computed(() =>
  formOrderlines.value?.every((o) => o.product !== null && o.qte <= (o.product.qty || 0))
)

const stop = watch(
  oldOrder,
  (newVal) => {
    if (newVal) {
      formOrder.value = cloneDeep(newVal as OrderData)
      formOrderlines.value = cloneDeep((newVal as OrderData).order_lines as OrderlineData[])

      stop() // 👈 stop watcher here
    }
  },
  { immediate: true }
)

function confirmEdit(v: Validation) {
  v.order.$touch()
  if (v.order.$invalid) {
    alert('Please fill in all fields')
    return
  }
  if (isConfirmed.value) {
    const orderlines = diffOrderlines(
      (oldOrder.value.order_lines as unknown as OrderlineData[]) || [],
      formOrderlines.value || []
    )
    if (orderlines.length > 0) {
      upsertStockMovements(orderlines)
      softDeleteOrderlinesDb.ids.value = (oldOrder.value.order_lines || []).map((ol) => ol.id)
      softDeleteOrderlinesDb.execute()
    }

    if (formOrder.value)
      upsertOrderDb.form.value = [
        {
          ...formOrder.value,
          tva: formOrder.value.total_price * 0.19,
          ttc: formOrder.value.total_price * 1.19,
          _synced: false
        }
      ]

    upsertOrderDb.execute()
  }
}

function diffOrderlines(
  OldOrderlines: OrderlineData[] | Tables<'order_lines'>[],
  newOrderlines: OrderlineData[] | Tables<'order_lines'>[]
) {
  let diffOrderlines: Tables<'order_lines'>[] = []
  newOrderlines.forEach((o1) => {
    const existingProduct = OldOrderlines.find((o2) => o2.product_id === o1.product_id)
    if (existingProduct) {
      if (o1.qte != existingProduct.qte) {
        diffOrderlines.push({
          ...existingProduct,
          qte: o1.qte - existingProduct.qte
        })
      }
    } else {
      diffOrderlines.push({ ...o1 })
    }
  })

  return diffOrderlines
}

function upsertStockMovements(orderlines: Tables<'order_lines'>[]) {
  if (orderlines.length > 0 && isConfirmed.value) {
    const deductOrderlines = orderlines.filter((o) => o.qte > 0)
    const restoreOrderlines = orderlines.filter((o) => o.qte < 0)

    const deductStockMovements = processStockMovementsForOrder(
      { id: formOrder.value?.id || '', order_lines: deductOrderlines },
      'deduct'
    )
    const restoreStockMovements = processStockMovementsForOrder(
      {
        id: formOrder.value?.id || '',
        order_lines: restoreOrderlines.map((o) => ({ ...o, qte: Math.abs(o.qte) }))
      },
      'restore'
    )

    upsertStockMovementsDb.form.value = [...deductStockMovements, ...restoreStockMovements].map(
      (s) => ({
        ...s,
        _synced: false // Add the synced property
      })
    )
    upsertStockMovementsDb.execute()
  }
}

function printOrder() {
  if (!formOrder.value?.id) return

  const orderId = formOrder.value.id
  const type = formOrder.value.document_type

  if (type === DocumentType.Invoice) {
    router.push({ name: 'invoice', params: { order_id: orderId } })
  } else if (type === DocumentType.Voucher) {
    router.push({ name: 'voucher', params: { order_id: orderId } })
  } else if (type === DocumentType.DeliveryNote) {
    if (formOrder.value.client?.rc) {
      router.push({ name: 'invoice', params: { order_id: orderId } })
    } else router.push({ name: 'voucher', params: { order_id: orderId } })
  }
}

function updateProductQuantities(ids: string[]) {
  updateProductsQtyDb.stockMovementsIds.value = ids
  updateProductsQtyDb.execute()
}

softDeleteOrderlinesDb.onSuccess(() => {
  upsertOrderlinesDb.form.value = formOrderlines.value?.map(({ product, ...rest }) => {
    rest.order_id = formOrder.value?.id || ''
    return { ...rest, _synced: false, _deleted: false }
  })
  upsertOrderlinesDb.execute()
})

watch(
  () => upsertStockMovementsDb.isSuccess.value,
  (isSuccess) => {
    if (isSuccess) {
      const updates = upsertStockMovementsDb.data.value.map((s) => s.id)
      updateProductQuantities(updates)
    }
  }
)

watch(
  () => upsertOrderDb.isSuccess.value,
  (isSuccess) => {
    if (isSuccess) {
      alert('Order updated successfully!')
    }
  }
)
</script>
