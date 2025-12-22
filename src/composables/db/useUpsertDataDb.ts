import { computed, watch } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { upsertDocs, type TablesName } from '@/pouchdb/queries'
import { syncOnce } from '@/pouchdb/sync'
import type { TablesInsert } from '@/types/database.types'

export function useUpsertDataDb<T>(tableName: TablesName) {
  const upsertFn = async (form: TablesInsert<TablesName>[]) => {
    // No org_id requirement since organizations are removed
    // Ensure synced and deleted fields are set correctly
    const formWithDefaults = form.map((entry: any) => ({
      ...entry,
      synced: entry.synced ?? entry._synced ?? false,
      deleted: entry.deleted ?? entry._deleted ?? false
    }))

    const result = await upsertDocs(tableName, formWithDefaults)
    
    // Trigger sync after successful upsert (silently, in background)
    syncOnce({}, true).catch(err => {
      // Sync errors are handled internally, just log for debugging
      console.debug('Background sync after upsert:', err)
    })
    
    return { rows: result }
  }

  const q = useAsyncState(upsertFn, undefined, { immediate: false })

  const execute = async (form?: TablesInsert<TablesName>[]) => {
    if (form && tableName) return q.execute(0, form)
  }

  const data = computed(() => q.state.value?.rows as T[])
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  function onSuccess(callback: (dataReturned: typeof data.value) => void) {
    watch(
      isSuccess,
      (val) => {
        if (val) callback(data.value)
      },
      { immediate: false }
    )
  }

  return { ...q, data, error, isSuccess, execute, onSuccess }
}
