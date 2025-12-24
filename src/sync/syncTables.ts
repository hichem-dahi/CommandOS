// This file is now replaced by PouchDB's built-in sync mechanism
// See src/pouchdb/sync.ts for the new sync implementation

// For backward compatibility, we export a function that uses PouchDB sync
import { syncOnce, getSyncStatus } from '@/pouchdb/sync'

const TABLES = [
  'deliveries',
  'individuals',
  'organizations',
  'products_categories',
  'products',
  'orders',
  'order_lines',
  'payments',
  'stock_movements',
  'products_qty',
  'notifications'
] as const

type TablesName = (typeof TABLES)[number]

interface QueryResponse<T> {
  data: T[] | null
  error: Error | null
}

// Legacy sync function - now uses PouchDB sync
export async function syncTables(
  _db?: any, // Keep for backward compatibility but not used
  selectedTables: TablesName[] = [...TABLES]
): Promise<Record<TablesName, QueryResponse<Record<string, any>>>> {
  const results: Partial<Record<TablesName, QueryResponse<Record<string, any>>>> = {}

  try {
    // Use PouchDB's built-in sync mechanism
    // Silent mode - this is a background sync, don't show warnings if warehouse not selected
    await syncOnce({ silent: true })

    // Mark all tables as synced (PouchDB handles this automatically)
    for (const tableName of selectedTables) {
      results[tableName] = {
        data: null,
        error: null
      }
    }

    return results as Record<TablesName, QueryResponse<Record<string, any>>>
  } catch (error) {
    console.error('Sync error:', error)
    // Mark all tables with error
    for (const tableName of selectedTables) {
      results[tableName] = {
        data: null,
        error: error as Error
      }
    }
    return results as Record<TablesName, QueryResponse<Record<string, any>>>
  }
}

// Helper function to check if data is synced
export async function upsertDataDB(
  _db: any,
  _data: Record<string, any>[],
  _tableName: TablesName
) {
  // This function is no longer needed with PouchDB
  // Data is automatically synced when written to localDB
  console.warn('upsertDataDB is deprecated. Use PouchDB queries directly.')
  return { data: null, error: null }
}

export async function deleteDataDB(_db: any, _ids: string[], _tableName: TablesName) {
  // This function is no longer needed with PouchDB
  // Data is automatically synced when deleted from localDB
  console.warn('deleteDataDB is deprecated. Use PouchDB queries directly.')
  return { data: null, error: null }
}

export { TABLES }
export type { TablesName, QueryResponse }
