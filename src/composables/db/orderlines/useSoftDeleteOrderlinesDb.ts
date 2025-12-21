import { computed, ref, watch } from 'vue'
import { useAsyncState } from '@vueuse/core'
import { injectPGlite } from '@electric-sql/pglite-vue'

import { softDeleteOrderlinesDB } from '@/pglite/queries/orderlines/softDeleteOrderlinesDB'

export function useSoftDeleteOrderlinesDb() {
  const db = injectPGlite()

  const ids = ref<string[]>()

  const q = useAsyncState(softDeleteOrderlinesDB, undefined, { immediate: false })

  const execute = () => {
    if (ids.value && db) return q.execute(0, db, ids.value)
    else {
      throw new Error('Form is null or incomplete')
    }
  }
  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  function onSuccess(callback: () => void) {
    watch(
      isSuccess,
      (val) => {
        if (val) callback()
      },
      { immediate: false }
    )
  }
  return { ...q, data, error, isSuccess, ids, execute, onSuccess }
}
