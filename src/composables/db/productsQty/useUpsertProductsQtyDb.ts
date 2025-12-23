import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { upsertProductQtyDB } from '@/pouchdb/queries/productsQty/upsertProductsQtyDB'

export function useUpsertProductsQtyDb() {
  const form = ref<Record<string, any>[]>()

  const q = useAsyncState(upsertProductQtyDB, undefined, { immediate: false })

  const execute = () => {
    return q.execute(0, form.value || [])
  }
  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, form, execute }
}
