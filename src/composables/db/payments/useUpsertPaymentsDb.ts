import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { upsertPaymentsDB } from '@/pouchdb/queries/payments/upsertPaymentsDB'

export function useUpsertPaymentsDb() {
  const form = ref<Record<string, any>[]>()

  const q = useAsyncState(upsertPaymentsDB, undefined, { immediate: false })

  const execute = () => {
    if (form.value) return q.execute(0, form.value)
  }
  const data = computed(() => q.state.value?.rows as Record<string, any>[])
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, form, execute }
}
