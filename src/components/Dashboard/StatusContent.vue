<template>
  <div class="row justify-content-center">
    <div class="col-xxl-3 col-xl-6 col-md-6 col-sm-6" v-for="state in status" :key="state.id">
      <div class="card border-0 rounded-1 mb-20">
        <div class="stat-card d-flex flex-wrap align-items-center justify-content-between">
          <div class="stat-icon d-flex flex-coulmn justify-content-center">
            <img :src="state.imgBlurIcon" alt="Image" class="blur-icon" />
            <img :src="state.imgIcon" alt="Image" />
          </div>
          <div class="stat-info text-end">
            <span class="d-block fs-14 fw-medium">
              {{ state.title }}
            </span>
            <h4 class="fw-black mb-0 lh-1">{{ formatCurrency(state.value) }} DA</h4>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useOrdersQuery } from '@/composables/db/orders/useGetOrdersDb'
import { OrderStatus } from '@/models/models'
import self from '@/composables/localStore/useSelf'

const { t } = useI18n()

// icons
import walletMoneyBlur from '@/assets/img/icons/wallet-money-2.svg'
import walletMoney from '@/assets/img/icons/wallet-money.svg'

import moneySendBlur from '@/assets/img/icons/money-send-2.svg'
import moneySend from '@/assets/img/icons/money-send.svg'

const { q: ordersQuery } = useOrdersQuery()

// Filter orders by store_id and type
const storeOrders = computed(() => {
  const store_id = self.value.current_store?.id
  if (!store_id) return []
  
  return (ordersQuery.rows.value || []).filter((order: any) => {
    return order.store_id === store_id && !order._deleted
  })
})

// Get sales (type === 'sale' and status === Confirmed)
const sales = computed(() => {
  return storeOrders.value.filter((order: any) => 
    order.type === 'sale' && order.status === OrderStatus.Confirmed
  )
})

// Calculate totals
const totalSales = computed(() => {
  return sales.value.reduce((sum: number, order: any) => sum + (order.total_price || 0), 0)
})

// Sales returns (cancelled sales) - calculate using product cost prices
const salesReturns = computed(() => {
  return storeOrders.value.filter((order: any) => 
    order.type === 'sale' && order.status === OrderStatus.Cancelled
  )
})

const totalSalesReturns = computed(() => {
  return salesReturns.value.reduce((sum: number, order: any) => {
    // For sales returns, calculate from order lines using cost prices
    if (order.order_lines && order.order_lines.length > 0) {
      const orderTotal = order.order_lines.reduce((lineSum: number, line: any) => {
        // Use unit_cost_price if available
        if (line.unit_cost_price != null && line.unit_cost_price !== undefined) {
          return lineSum + (Number(line.unit_cost_price) * (line.qte || 0))
        }
        // Fallback to product cost_price
        if (line.product?.cost_price != null && line.product.cost_price !== undefined) {
          return lineSum + (Number(line.product.cost_price) * (line.qte || 0))
        }
        // Last resort: use unit_price
        return lineSum + (Number(line.unit_price || 0) * (line.qte || 0))
      }, 0)
      return sum + orderTotal
    }
    // Fallback to total_price if no order lines
    return sum + (Number(order.total_price) || 0)
  }, 0)
})

const status = computed(() => [
  {
    id: 1,
    imgBlurIcon: walletMoneyBlur,
    imgIcon: walletMoney,
    title: t('sales-title'),
    value: totalSales.value
  },
  {
    id: 2,
    imgBlurIcon: moneySendBlur,
    imgIcon: moneySend,
    title: t('sales-return'),
    value: totalSalesReturns.value
  }
])

function formatCurrency(value: number): string {
  return value.toFixed(2)
}
</script>

<style lang="scss" scoped>
.stat-card {
  padding: 8px 20px;
  .stat-icon {
    position: relative;
    width: 105px;
    min-height: 104px;
    .blur-icon {
      position: absolute;
      top: 0;
      left: 0;
    }
    img {
      margin-right: auto;
    }
  }
  .stat-info {
    width: calc(100% - 110px);
    span {
      color: #a8acb2;
      letter-spacing: 0.7px;
      display: block;
      margin-bottom: 1px;
    }
    h4 {
      color: var(--titleColor);
      font-size: 22px;
      font-weight: 800;
    }
  }
}

@media only screen and (min-width: 1600px) {
  .stat-card {
    padding: 8px 30px;
    .stat-info {
      position: relative;
      top: -3px;
      h4 {
        font-size: 25px;
      }
    }
  }
}
</style>
