import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { upsertProductQtyDB } from '@/pouchdb/queries/productsQty/upsertProductsQtyDB'

import type { TablesInsert } from '@/types/database.types'

export function useUpsertProductsQtyDb() {
  const form = ref<TablesInsert<'products_qty'>[]>()

  const q = useAsyncState(upsertProductQtyDB, undefined, { immediate: false })

  const execute = () => {
    return q.execute(0, form.value || [])
  }
  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, form, execute }
}
