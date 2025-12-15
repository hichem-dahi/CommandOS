<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <StatusContent />
    <div class="chart-wrapper style-one d-flex">
      <div class="card border-0 rounded-1 mb-20">
        <div class="card-body p-xl-40">
          <h6 class="card-title fw-semiBold fs-18 mb-30">Top Selling Products (2023)</h6>
          <div class="chart-body">
            <TopSellingProductsChart />
          </div>
        </div>
      </div>
      <div class="card border-0 rounded-1 mb-20">
        <div class="card-body p-xl-40">
          <h6 class="card-title fw-semiBold fs-18 mb-30">This Weeks Sales & Purchases</h6>
          <ThisWeeksSalesPurchasesChart />
        </div>
      </div>
    </div>
    <div class="chart-wrapper style-two d-flex">
      <div class="card border-0 rounded-1 mb-20">
        <StockAlert />
      </div>
      <div class="card border-0 rounded-1 mb-20">
        <TopCustomerChart />
      </div>
    </div>
    <div class="chart-wrapper style-three d-flex flex-wrap">
      <div class="card border-0 rounded-1 mb-20">
        <SalesTargetChart />
      </div>
      <div class="card border-0 rounded-1 mb-20">
        <PaymentSentReceivedChart />
      </div>
      <div class="card border-0 shadow-none rounded-1 mb-20">
        <RecentInvoices />
      </div>
    </div>
    <div class="card border-0 shadow-none rounded-1 mb-40">
      <RecentSales />
    </div>

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
  <BannerBar />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { injectPGlite } from '@electric-sql/pglite-vue'
import { useTitle } from '@vueuse/core'

// Components
import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import StatusContent from '../../components/Dashboard/StatusContent.vue'
import TopSellingProductsChart from '../../components/Dashboard/TopSellingProductsChart.vue'
import ThisWeeksSalesPurchasesChart from '../../components/Dashboard/ThisWeeksSalesPurchasesChart.vue'
import StockAlert from '../../components/Dashboard/StockAlert.vue'
import TopCustomerChart from '../../components/Dashboard/TopCustomerChart.vue'
import SalesTargetChart from '../../components/Dashboard/SalesTargetChart.vue'
import PaymentSentReceivedChart from '../../components/Dashboard/PaymentSentReceivedChart.vue'
import RecentInvoices from '../../components/Dashboard/RecentInvoices.vue'
import RecentSales from '../../components/Dashboard/RecentSales.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'
import BannerBar from '@/views/HomeView/BannerBar.vue'

// Composables
import { useInsertPushSubscriptionsApi } from '@/composables/api/pushSubscriptions/useInsertPushSubscriptionsApi'
import { upsertOrganizationDB } from '@/pglite/queries/organizations/upsertOrganizationDB'
import self from '@/composables/localStore/useSelf'
import { fetchVapidPublicKey } from '@/supabase/api/fetchVapidPublicKey'
import { urlBase64ToUint8Array } from '@/helpers/helpers'

// -------------------
// Reactive & Computed
// -------------------
const drawer = ref(true)
const db = injectPGlite()
const insertPushSubscriptionsApi = useInsertPushSubscriptionsApi()
const title = computed(() => `CommandOS: ${self.value.current_org?.name}`)
useTitle(title)

// -------------------
// Lifecycle
// -------------------
onMounted(async () => {
  await db?.waitReady
  const org = self.value.current_org
  const user_id = self.value.user?.id

  if (org && db) {
    await upsertOrganizationDB(db, { ...org, user_id })
  }

  await registerPushSubscription()
})

// -------------------
// Functions
// -------------------
async function registerPushSubscription() {
  try {
    if (!('serviceWorker' in navigator && 'PushManager' in window)) {
      console.error('Push notifications are not supported in this browser.')
      return
    }

    const registration = await navigator.serviceWorker.ready
    const vapidKey = await fetchVapidPublicKey()
    if (!vapidKey) throw new Error('Failed to fetch VAPID public key.')

    const subscription = await registerPushManager(registration, vapidKey)
    const { endpoint, keys } = subscription.toJSON()
    const orgId = self.value.current_org?.id

    if (orgId && keys && endpoint) {
      saveSubscriptionToSupabase(orgId, endpoint, keys)
    } else {
      throw new Error('Invalid subscription data.')
    }
  } catch (error: unknown) {
    if (error instanceof Error) console.error('Push registration error:', error.message)
    else console.error('Unknown push registration error:', error)
  }
}

async function registerPushManager(
  registration: ServiceWorkerRegistration,
  vapidKey: string
): Promise<PushSubscription> {
  const applicationServerKey = urlBase64ToUint8Array(vapidKey)
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey
  })
}

function saveSubscriptionToSupabase(
  org_id: string,
  endpoint: string,
  keys: Record<string, string>
) {
  insertPushSubscriptionsApi.form.value = {
    org_id,
    endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth
  }
  insertPushSubscriptionsApi.execute()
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

<style lang="scss" scoped>
.chart-wrapper {
  margin: 0 -10px;
  .card {
    margin-left: 10px;
    margin-right: 10px;
  }
}
</style>
