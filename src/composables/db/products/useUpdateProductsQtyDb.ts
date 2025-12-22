import { computed, ref, watch } from 'vue'
import { useAsyncState } from '@vueuse/core'
import { updateProductsQtyDB } from '@/pouchdb/queries/productsQty/updateProductsQtyDB'

export function useUpdateProductsQtyDb() {
  const stockMovementsIds = ref<string[]>()

  const q = useAsyncState(updateProductsQtyDB, undefined, { immediate: false })

  const execute = () => {
    return q.execute(0, stockMovementsIds.value || [])
  }
  const data = computed(() => q.state.value?.rows)
  const error = computed(() => q.error.value)
  const isSuccess = computed(() => q.isReady.value && !error.value)

  function onSuccess(callback: (dataReturned: typeof data.value) => void) {
    watch(
      isSuccess,
      (val) => {
        if (val) callback(data.value)
      },
      { immediate: false }
    )
  }

  return { ...q, data, error, isSuccess, stockMovementsIds, execute, onSuccess }
}
