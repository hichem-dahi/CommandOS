import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { softDeletePaymentsDB } from '@/pouchdb/queries/payments/softDeletePaymentsDB'

export function useSoftDeletePaymentsDB() {
  const ids = ref<string[]>()

  const q = useAsyncState(softDeletePaymentsDB, undefined, { immediate: false })

  const execute = () => {
    if (ids.value) return q.execute(0, ids.value)
    else {
      throw new Error('Form is null or incomplete')
    }
  }
  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, ids, execute }
}
