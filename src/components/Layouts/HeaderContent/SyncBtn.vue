<template>
  <button
    type="button"
    class="sync-btn header-action transition position-relative border-0 bg-transparent p-0"
    :class="{ syncing: isSyncLoading }"
    @click="callSyncTables"
    :disabled="isSyncLoading"
    :title="isSynced ? 'Synced' : 'Not synced - Click to sync'"
  >
    <i
      class="ri-refresh-line"
      :class="{
        'text-success': isSynced && !isSyncLoading,
        'text-warning': !isSynced && !isSyncLoading,
        spinning: isSyncLoading
      }"
    ></i>
  </button>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { injectPGlite } from '@electric-sql/pglite-vue'
import { useIsSynced } from '@/composables/sync/useIsSynced'
import { syncTables } from '@/sync/syncTables'

const db = injectPGlite()
const { isSynced } = useIsSynced()
const isSyncLoading = ref(false)

let syncInterval: ReturnType<typeof setInterval> | null = null

async function callSyncTables() {
  isSyncLoading.value = true
  try {
    if (db) await syncTables(db)
  } catch (error) {
    console.error('Sync error:', error)
  } finally {
    isSyncLoading.value = false
  }
}

onMounted(async () => {
  await db?.waitReady
  callSyncTables()
  // Sync every 5 minutes
  syncInterval = setInterval(callSyncTables, 300000)
})

onUnmounted(() => {
  if (syncInterval) {
    clearInterval(syncInterval)
  }
})
</script>

<style scoped>
.sync-btn {
  cursor: pointer;
}

.sync-btn:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

.sync-btn i {
  font-size: 24px;
  transition: all 0.3s ease;
}

.sync-btn i.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
