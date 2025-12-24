import { localDB, createRemoteDB, ensureRemoteDB } from './pouchdb'
import self from '@/composables/localStore/useSelf'
// SyncOptions type - PouchDB doesn't export this, so we define it ourselves
type SyncOptions = {
  live?: boolean
  retry?: boolean
  filter?: string | ((doc: any) => boolean)
  query_params?: Record<string, any>
  view?: string
  doc_ids?: string[]
  [key: string]: any
}

let currentSync: PouchDB.Replication.Sync<{}> | null = null

export interface SyncStatus {
  isSyncing: boolean
  lastSyncTime: Date | null
  error: Error | null
}

const syncStatus: SyncStatus = {
  isSyncing: false,
  lastSyncTime: null,
  error: null
}

export async function startSync(options?: SyncOptions) {
  // Use warehouse ID instead of user ID so all users in the same warehouse share one database
  const warehouseId = self.value.current_warehouse?.id
  
  if (!warehouseId) {
    console.warn('Cannot start sync: Warehouse must be selected. Please select a warehouse first.')
    return null
  }

  // Check if CouchDB is configured
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
  if (!couchdbUrl) {
    console.warn('CouchDB is not configured. Set VITE_COUCHDB_URL to enable sync.')
    return null
  }

  // Cancel existing sync if any
  if (currentSync) {
    currentSync.cancel()
    currentSync = null
  }

  try {
    // Ensure database exists (will be created automatically if it doesn't)
    // Uses warehouse ID so all users in the same warehouse sync to the same database
    const remoteDB = await ensureRemoteDB(warehouseId)
    
    if (!remoteDB) {
      console.warn('⚠️ Cannot start sync: CouchDB is not available. App will work in offline mode.')
      syncStatus.error = new Error('CouchDB is not available')
      syncStatus.isSyncing = false
      return null
    }
    
    syncStatus.isSyncing = true
    syncStatus.error = null

    // Start bidirectional sync
    // PouchDB will automatically create the remote database on first sync
    currentSync = localDB.sync(remoteDB, {
      live: true,
      retry: true,
      ...options
    })

    currentSync
      .on('change', (info) => {
        console.log('Sync change:', info)
        syncStatus.lastSyncTime = new Date()
      })
      .on('paused', () => {
        console.log('Sync paused')
        syncStatus.isSyncing = false
      })
      .on('active', () => {
        console.log('Sync active')
        syncStatus.isSyncing = true
      })
      .on('error', (err) => {
        console.error('Sync error:', err)
        syncStatus.error = err as Error
        syncStatus.isSyncing = false
        // Don't throw - allow app to continue working offline
      })
      .on('complete', () => {
        console.log('Sync complete')
        syncStatus.isSyncing = false
        syncStatus.lastSyncTime = new Date()
      })

    return currentSync
  } catch (error) {
    console.error('Failed to start sync:', error)
    syncStatus.error = error as Error
    syncStatus.isSyncing = false
    return null
  }
}

export function stopSync() {
  if (currentSync) {
    currentSync.cancel()
    currentSync = null
    syncStatus.isSyncing = false
  }
}

export async function syncOnce(options?: SyncOptions & { silent?: boolean }): Promise<PouchDB.Replication.SyncResult<{}>> {
  // Use warehouse ID instead of user ID so all users in the same warehouse share one database
  const warehouseId = self.value.current_warehouse?.id
  // Default to silent when warehouse is not selected (common case during app initialization)
  const silent = options?.silent ?? (!warehouseId)
  
  if (!warehouseId) {
    // Only warn if explicitly requested (manual sync) and not silent
    if (!silent) {
      console.warn('Cannot sync: Warehouse must be selected. Please select a warehouse first.')
    }
    return Promise.resolve({} as PouchDB.Replication.SyncResult<{}>)
  }

  // Check if CouchDB is configured
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
  if (!couchdbUrl) {
    if (!silent) {
      console.warn('CouchDB is not configured. Sync skipped.')
    }
    return Promise.resolve({} as PouchDB.Replication.SyncResult<{}>)
  }

  try {
    // Ensure database exists (will be created automatically if it doesn't)
    // Uses warehouse ID so all users in the same warehouse sync to the same database
    const remoteDB = await ensureRemoteDB(warehouseId, silent)
    
    if (!remoteDB) {
      if (!silent) {
        console.warn('⚠️ Cannot sync: CouchDB is not available. App will work in offline mode.')
      }
      syncStatus.error = new Error('CouchDB is not available')
      syncStatus.isSyncing = false
      return Promise.resolve({} as PouchDB.Replication.SyncResult<{}>)
    }
    
    syncStatus.isSyncing = true
    syncStatus.error = null

    // PouchDB will automatically create the remote database on first sync
    const sync = localDB.sync(remoteDB, {
      live: false,
      retry: false,
      ...options
    })

    return new Promise((resolve, reject) => {
      sync
        .on('change', (info) => {
          console.log('Sync change:', info)
          syncStatus.lastSyncTime = new Date()
        })
        .on('error', (err) => {
          console.error('Sync error:', err)
          syncStatus.error = err as Error
          syncStatus.isSyncing = false
          // Resolve instead of reject to allow app to continue
          resolve({} as PouchDB.Replication.SyncResult<{}>)
        })
        .on('complete', (result) => {
          console.log('Sync complete')
          syncStatus.isSyncing = false
          syncStatus.lastSyncTime = new Date()
          resolve(result as PouchDB.Replication.SyncResult<{}>)
        })
    })
  } catch (error) {
    console.error('Failed to sync:', error)
    syncStatus.error = error as Error
    syncStatus.isSyncing = false
    // Return resolved promise to allow app to continue
    return Promise.resolve({} as PouchDB.Replication.SyncResult<{}>)
  }
}

export function getSyncStatus(): SyncStatus {
  return { ...syncStatus }
}

export function isSynced(): Promise<boolean> {
  return localDB
    .allDocs({
      include_docs: false,
      limit: 1
    })
    .then((result) => {
      // Check if there are any unsynced documents
      // In PouchDB, documents are automatically synced, so we check replication status
      return syncStatus.lastSyncTime !== null && syncStatus.error === null
    })
    .catch(() => false)
}

