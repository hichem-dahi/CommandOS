<template>
  <v-app-bar>
    <template v-slot:prepend>
      <v-app-bar-nav-icon variant="text" @click.stop="drawer = !drawer" />
      <img src="/logo-cropped.png" alt="logo" width="75" />
    </template>

    <template v-slot:append>
      <v-btn
        :prepend-icon="mdiSync"
        variant="text"
        size="small"
        :color="isSynced ? 'green' : 'orange'"
        @click="callSyncTables"
        :loading="isSyncing"
      >
        {{ $t('sync') }}
      </v-btn>
      <v-btn
        id="enable-notifications"
        variant="text"
        size="small"
        :icon="isPermissionGranted ? mdiBell : mdiBellOff"
        @click="requestNotificationPermission"
      />

      <v-menu :close-on-content-click="false">
        <template v-slot:activator="{ props }">
          <v-btn v-bind="props" variant="text" :icon="mdiDotsVertical" />
        </template>
        <v-card class="d-flex flex-column align-start pa-2">
          <v-btn variant="text" :to="{ name: 'self' }">
            {{ $t('profile') }}
          </v-btn>
          <v-btn variant="text" :to="{ name: 'organizations' }">
            {{ $t('organizations') }}
          </v-btn>
          <v-btn variant="text" @click="logout">
            {{ $t('logout') }}
          </v-btn>
          <v-select
            class="py-2 px-4"
            variant="underlined"
            density="compact"
            v-model="$i18n.locale"
            :items="$i18n.availableLocales"
            hide-details
          />
        </v-card>
      </v-menu>
    </template>
  </v-app-bar>
</template>
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/supabase/supabase'
import { injectPGlite } from '@electric-sql/pglite-vue'
import { mdiBell, mdiBellOff, mdiDotsVertical, mdiSync } from '@mdi/js'

import { resetLocalAuth } from '@/composables/localStore/useSelf'
import { useIsSynced } from '@/composables/sync/useIsSynced'

import { syncTables } from '@/sync/syncTables'

let syncInterval: ReturnType<typeof setInterval> | null = null

const drawer = defineModel<boolean>('drawer')

const db = injectPGlite()

const router = useRouter()

const { isSynced, unsyncedTables, OnUnsyncedTables } = useIsSynced()

const isPermissionGranted = ref(Notification.permission === 'granted')

const isSyncing = ref(false)

async function callSyncTables() {
  isSyncing.value = true
  if (db) await syncTables(db)
  isSyncing.value = false
}

async function logout() {
  await supabase.auth.signOut()
  resetLocalAuth()
  router.push('/auth')
}

onMounted(async () => {
  await db?.waitReady
  callSyncTables()
  syncInterval = setInterval(callSyncTables, 300000) // 300,000 ms = 5 min
})

onUnmounted(() => {
  // Clear the interval when the component is unmounted
  if (syncInterval) {
    clearInterval(syncInterval)
  }
})

OnUnsyncedTables((tables) => {
  if (db && !isSyncing.value) syncTables(db, tables, 'push')
})

async function requestNotificationPermission() {
  await Notification.requestPermission()

  if (Notification.permission === 'denied') {
    alert('You have denied notification permission. Please change it in your settings.')
  }
  isPermissionGranted.value = Notification.permission === 'granted'
}
</script>
