import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'
import { upsertOrdersDB } from '@/pouchdb/queries/orders/upsertOrdersDB'

export function useUpsertOrdersDb() {
  const form = ref<Record<string, any>[]>()

  const q = useAsyncState(upsertOrdersDB, undefined, { immediate: false })

  const execute = () => {
    return q.execute(0, form.value || [])
  }

  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, form, execute }
}
