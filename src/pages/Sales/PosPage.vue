<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition">
    <div class="pos-content p-4" style="overflow-y: auto">
      <SimplePosContent v-bind:order="order" v-bind:orderlines="orderlines">
        <template #action>
          <button
            class="btn style-one d-inline-block transition border-0 fw-medium text-white rounded-1 fs-lg-16"
            type="submit"
            @click="handleSubmit"
            :disabled="$v.$invalid || orderService.isCreatingSale.value"
          >
            Submit Sale
          </button>
        </template>
      </SimplePosContent>
    </div>
    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import useVuelidate from '@vuelidate/core'

import { useOrderService } from '@/composables/services/useOrderService'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import SimplePosContent from '../../components/Sales/Pos/SimplePosContent.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

import { defaultOrderForm } from '@/views/OrdersView/CreateOrderStepper/state'

import type { TablesInsert } from '@/types/database.types'

const $v = useVuelidate()

const orderService = useOrderService()

const orderlines = ref<TablesInsert<'order_lines'>[]>([])
const order = ref<TablesInsert<'orders'>>(defaultOrderForm())

const handleSubmit = () => {
  if (orderlines.value.length === 0) {
    alert('Please add products before completing the sale')
    return
  }

  if (orderService.isCreatingSale.value) return

  orderService.createSale({
    lines:
      orderlines.value.map((line) => ({
        product_id: line.product_id,
        qte: line.qte,
        unit_price: line.unit_price,
        total_price: line.total_price,
        unit_cost_price: line.unit_cost_price
      })) || [],
    total: order.value.total_price,
    paid: order.value.paid_price,
    reduction: order.value.reduction || 0,
    payment_method: 'cash'
  })
}

watch(
  () => orderService.upsertOrderlinesDb.isSuccess.value,
  (isSuccess: boolean) => {
    if (isSuccess) {
      // Clear cart and reset
      orderlines.value = []
      order.value = defaultOrderForm()
      alert('Sale completed successfully!')
    }
  }
)
</script>
