/**
 * Sync shared metadata database
 * This syncs users, user_warehouses, warehouses, stores to local PouchDB
 * Must be synced FIRST on login (before warehouse selection) to work on new devices
 */

import { localDB, createSharedMetadataDB, ensureSharedMetadataDB } from './pouchdb'

let metadataSync: PouchDB.Replication.Sync<{}> | null = null

export interface MetadataSyncStatus {
  isSyncing: boolean
  lastSyncTime: Date | null
  error: Error | null
}

const metadataSyncStatus: MetadataSyncStatus = {
  isSyncing: false,
  lastSyncTime: null,
  error: null
}

/**
 * Sync shared metadata database to local PouchDB
 * This should be called on login, before warehouse selection
 * Filters to only sync metadata tables: users, user_warehouses, warehouses, stores, user_stores
 */
export async function syncMetadataOnce(): Promise<PouchDB.Replication.SyncResult<{}>> {
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
  if (!couchdbUrl) {
    console.warn('CouchDB is not configured. Metadata sync skipped.')
    return Promise.resolve({} as PouchDB.Replication.SyncResult<{}>)
  }

  try {
    const sharedDB = await ensureSharedMetadataDB(true) // Silent mode
    
    if (!sharedDB) {
      console.warn('⚠️ Cannot sync metadata: CouchDB is not available. App will work in offline mode.')
      metadataSyncStatus.error = new Error('CouchDB is not available')
      metadataSyncStatus.isSyncing = false
      return Promise.resolve({} as PouchDB.Replication.SyncResult<{}>)
    }
    
    metadataSyncStatus.isSyncing = true
    metadataSyncStatus.error = null

    // Filter to only sync metadata tables
    const metadataFilter = (doc: any) => {
      const metadataTables = ['users', 'user_warehouses', 'warehouses', 'stores', 'user_stores']
      const { tableName } = doc._id?.includes(':') 
        ? { tableName: doc._id.split(':')[0] }
        : { tableName: null }
      return tableName && metadataTables.includes(tableName)
    }

    // One-time bidirectional sync
    // This syncs metadata FROM shared TO local (for new devices)
    // AND FROM local TO shared (for new metadata created locally)
    const sync = localDB.sync(sharedDB, {
      live: false,
      retry: false,
      filter: metadataFilter
    })

    return new Promise((resolve, reject) => {
      sync
        .on('change', (info) => {
          console.log('Metadata sync change:', info)
          metadataSyncStatus.lastSyncTime = new Date()
        })
        .on('error', (err) => {
          console.error('Metadata sync error:', err)
          metadataSyncStatus.error = err as Error
          metadataSyncStatus.isSyncing = false
          // Resolve instead of reject to allow app to continue
          resolve({} as PouchDB.Replication.SyncResult<{}>)
        })
        .on('complete', (result) => {
          console.log('Metadata sync complete')
          metadataSyncStatus.isSyncing = false
          metadataSyncStatus.lastSyncTime = new Date()
          resolve(result as PouchDB.Replication.SyncResult<{}>)
        })
    })
  } catch (error) {
    console.error('Failed to sync metadata:', error)
    metadataSyncStatus.error = error as Error
    metadataSyncStatus.isSyncing = false
    return Promise.resolve({} as PouchDB.Replication.SyncResult<{}>)
  }
}

/**
 * Start live sync of metadata database
 * Useful for keeping metadata in sync across devices
 */
export async function startMetadataSync() {
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
  if (!couchdbUrl) {
    console.warn('CouchDB is not configured. Metadata sync disabled.')
    return null
  }

  // Cancel existing sync if any
  if (metadataSync) {
    metadataSync.cancel()
    metadataSync = null
  }

  try {
    const sharedDB = await ensureSharedMetadataDB(true)
    
    if (!sharedDB) {
      console.warn('⚠️ Cannot start metadata sync: CouchDB is not available.')
      metadataSyncStatus.error = new Error('CouchDB is not available')
      metadataSyncStatus.isSyncing = false
      return null
    }
    
    metadataSyncStatus.isSyncing = true
    metadataSyncStatus.error = null

    // Filter to only sync metadata tables
    const metadataFilter = (doc: any) => {
      const metadataTables = ['users', 'user_warehouses', 'warehouses', 'stores', 'user_stores']
      const { tableName } = doc._id?.includes(':') 
        ? { tableName: doc._id.split(':')[0] }
        : { tableName: null }
      return tableName && metadataTables.includes(tableName)
    }

    // Live bidirectional sync
    // Keeps metadata in sync across all devices
    metadataSync = localDB.sync(sharedDB, {
      live: true,
      retry: true,
      filter: metadataFilter
    })

    metadataSync
      .on('change', (info) => {
        console.log('Metadata sync change:', info)
        metadataSyncStatus.lastSyncTime = new Date()
      })
      .on('paused', () => {
        console.log('Metadata sync paused')
        metadataSyncStatus.isSyncing = false
      })
      .on('active', () => {
        console.log('Metadata sync active')
        metadataSyncStatus.isSyncing = true
      })
      .on('error', (err) => {
        console.error('Metadata sync error:', err)
        metadataSyncStatus.error = err as Error
        metadataSyncStatus.isSyncing = false
      })
      .on('complete', () => {
        console.log('Metadata sync complete')
        metadataSyncStatus.isSyncing = false
        metadataSyncStatus.lastSyncTime = new Date()
      })

    return metadataSync
  } catch (error) {
    console.error('Failed to start metadata sync:', error)
    metadataSyncStatus.error = error as Error
    metadataSyncStatus.isSyncing = false
    return null
  }
}

export function stopMetadataSync() {
  if (metadataSync) {
    metadataSync.cancel()
    metadataSync = null
    metadataSyncStatus.isSyncing = false
  }
}

export function getMetadataSyncStatus(): MetadataSyncStatus {
  return { ...metadataSyncStatus }
}

