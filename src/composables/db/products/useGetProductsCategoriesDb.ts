import { useLiveQuery } from '@/composables/pouchdb/useLiveQuery'

import self from '@/composables/localStore/useSelf'
import type { Tables } from '@/types/database.types'

export function useGetProductsCategoriesDb() {
  return {
    q: useLiveQuery<'products_categories'>('products_categories', {
      // No orgId filter since organizations are removed
    })
  }
}
