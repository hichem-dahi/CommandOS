import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { deleteIndividualDB } from '@/pouchdb/queries/individuals/deleteIndividualsDB'

export function useDeleteIndividualDb() {
  const id = ref<string>()

  const q = useAsyncState(deleteIndividualDB, undefined, { immediate: false })

  const execute = () => {
    if (id.value) q.execute(0, id.value)
    else {
      throw new Error('Form is null or incomplete')
    }
  }
  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  return { ...q, data, error, isSuccess, id, execute }
}
