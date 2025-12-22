import { computed, ref } from 'vue'
import { useAsyncState } from '@vueuse/core'

import { deleteOrganizationDB } from '@/pouchdb/queries/organizations/deleteOrganizationsDB'

export function useDeleteOrganizationDb() {
  const id = ref<string>()

  const q = useAsyncState(deleteOrganizationDB, undefined, { immediate: false })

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
