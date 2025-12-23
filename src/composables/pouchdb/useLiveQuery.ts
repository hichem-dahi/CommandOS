import { ref, watch, onUnmounted, type Ref } from 'vue'
import { localDB } from '@/pouchdb/pouchdb'
import { queryDocs, getDocsByOrgId } from '@/pouchdb/queries'

type TablesName =
  | 'deliveries'
  | 'individuals'
  | 'products_categories'
  | 'products'
  | 'orders'
  | 'order_lines'
  | 'payments'
  | 'stock_movements'
  | 'products_qty'
  | 'notifications'
  | 'users'
  | 'organizations'
  | 'warehouses'
  | 'stores'
  | 'user_warehouses'
  | 'user_stores'

export interface LiveQueryResult<T> {
  rows: Ref<T[]>
  isReady: Ref<boolean>
  error: Ref<Error | null>
}

/**
 * Reactive query for PouchDB that updates when data changes
 * Similar to useLiveQuery from PGlite but uses PouchDB's changes API
 */
export function useLiveQuery<T extends TablesName>(
  tableName: T,
  options?: {
    orgId?: string
    selector?: PouchDB.Find.Selector
    sort?: Array<string | { [key: string]: 'asc' | 'desc' }>
  }
): LiveQueryResult<Record<string, any>> {
  const rows: Ref<Record<string, any>[]> = ref<Record<string, any>[]>([])
  const isReady = ref(false)
  const error = ref<Error | null>(null)

  let changes: PouchDB.Core.Changes<Record<string, any>> | null = null

  const loadData = async () => {
    try {
      isReady.value = false
      error.value = null

      let data: Record<string, any>[]
      if (options?.orgId) {
        data = await getDocsByOrgId(tableName, options.orgId)
      } else if (options?.selector) {
        data = await queryDocs(tableName, {
          selector: options.selector,
          sort: options.sort
        })
      } else {
        data = await queryDocs(tableName, {
          sort: options?.sort
        })
      }

      rows.value = data
      isReady.value = true
    } catch (err) {
      error.value = err as Error
      isReady.value = true
      console.error(`Error loading ${tableName}:`, err)
    }
  }

  // Initial load
  loadData()

  // Set up live changes listener
  changes = localDB
    .changes<Record<string, any>>({
      since: 'now',
      live: true,
      include_docs: false
    })
    .on('change', (change) => {
      // Only reload if the change is for this table
      if (change.id.startsWith(`${tableName}:`)) {
        loadData()
      }
    })
    .on('error', (err) => {
      error.value = err
      console.error(`Error in changes feed for ${tableName}:`, err)
    })

  // Cleanup on unmount
  onUnmounted(() => {
    if (changes) {
      changes.cancel()
    }
  })

  return {
    rows,
    isReady,
    error
  }
}

/**
 * Reactive query with custom query function
 * For complex queries that need SQL-like joins
 */
export function useLiveQueryCustom<T>(
  queryFn: () => Promise<T[]>
): LiveQueryResult<T> {
  const rows = ref<T[]>([])
  const isReady = ref(false)
  const error = ref<Error | null>(null)

  const loadData = async () => {
    try {
      isReady.value = false
      error.value = null
      const data = await queryFn()
      rows.value = data
      isReady.value = true
    } catch (err) {
      error.value = err as Error
      isReady.value = true
      console.error('Error in custom query:', err)
    }
  }

  // Initial load
  loadData()

  // Set up a general changes listener to reload on any change
  const changes = localDB
    .changes({
      since: 'now',
      live: true,
      include_docs: false
    })
    .on('change', () => {
      loadData()
    })
    .on('error', (err) => {
      error.value = err
      console.error('Error in changes feed:', err)
    })

  // Cleanup on unmount
  onUnmounted(() => {
    if (changes) {
      changes.cancel()
    }
  })

  return {
    rows: rows as Ref<T[]>,
    isReady,
    error
  }
}

