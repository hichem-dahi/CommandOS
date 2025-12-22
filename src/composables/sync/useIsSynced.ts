import { ref, onMounted, onUnmounted } from 'vue'
import { getSyncStatus, isSynced } from '@/pouchdb/sync'

export function useIsSynced() {
  const isSyncedValue = ref(false)
  let checkInterval: ReturnType<typeof setInterval> | null = null

  const checkSyncStatus = async () => {
    try {
      isSyncedValue.value = await isSynced()
    } catch (error) {
      console.error('Error checking sync status:', error)
      isSyncedValue.value = false
    }
  }

  onMounted(() => {
    checkSyncStatus()
    // Check sync status every 30 seconds
    checkInterval = setInterval(checkSyncStatus, 30000)
  })

  onUnmounted(() => {
    if (checkInterval) {
      clearInterval(checkInterval)
    }
  })

  return {
    isSynced: isSyncedValue,
    syncStatus: getSyncStatus
  }
}
