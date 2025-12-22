import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'
import { upsertStockMovementsDB } from '@/pouchdb/queries/stock_movements/upsertStockMovementsDB'

import type { Tables, TablesInsert } from '@/types/database.types'

export function useUpsertStockMovementsDb() {
  const form = ref<TablesInsert<'stock_movements'>[]>()

  const q = useAsyncState(upsertStockMovementsDB, undefined, { immediate: false })

  const execute = async () => {
    if (form.value) return q.execute(0, form.value)
  }

  const data = computed(() => q.state.value?.rows as Tables<'stock_movements'>[])
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, form, execute }
}
