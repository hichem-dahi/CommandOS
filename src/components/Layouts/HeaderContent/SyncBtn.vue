<template>
  <button
    type="button"
    class="sync-btn header-action transition position-relative border-0 bg-transparent p-0"
    :class="{ syncing: isSyncLoading }"
    @click="() => callSyncTables(true)"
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
import { useIsSynced } from '@/composables/sync/useIsSynced'
import { syncOnce } from '@/pouchdb/sync'

const { isSynced } = useIsSynced()
const isSyncLoading = ref(false)

let syncInterval: ReturnType<typeof setInterval> | null = null

async function callSyncTables(manual = false) {
  // Check if warehouse is selected before syncing
  const { default: self } = await import('@/composables/localStore/useSelf')
  if (!self.value.current_warehouse) {
    // Don't try to sync if warehouse is not selected
    // This prevents errors during app initialization
    return
  }
  
  isSyncLoading.value = true
  try {
    // Silent mode for automatic syncs (every 5 minutes)
    // Verbose mode for manual clicks
    await syncOnce({ silent: !manual })
  } catch (error) {
    // Only log errors for manual syncs
    if (manual) {
      console.error('Sync error:', error)
    }
  } finally {
    isSyncLoading.value = false
  }
}

onMounted(() => {
  // Initial sync (silent)
  callSyncTables(false)
  // Sync every 5 minutes (silent)
  syncInterval = setInterval(() => callSyncTables(false), 300000)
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
