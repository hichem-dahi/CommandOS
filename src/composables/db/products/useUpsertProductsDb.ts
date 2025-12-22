import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { upsertProductsDB } from '@/pouchdb/queries/products/upsertProductsDB'

import type { TablesInsert } from '@/types/database.types'

export function useUpsertProductsDb() {
  const form = ref<TablesInsert<'products'>[]>()

  const q = useAsyncState(upsertProductsDB, undefined, { immediate: false })

  const execute = () => {
    return q.execute(0, form.value || [])
  }
  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, form, execute }
}
