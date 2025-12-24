import PouchDB from 'pouchdb'
import PouchDBFind from 'pouchdb-find'

// Enable PouchDB find plugin
PouchDB.plugin(PouchDBFind)

// Create local PouchDB instance
export const localDB = new PouchDB('commandos-local', {
  auto_compaction: true
})

// Shared metadata database - contains users, user_warehouses, warehouses, stores
// This is synced FIRST on login to enable warehouse selection on new devices
export function createSharedMetadataDB() {
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL || 'http://localhost:5984'
  const dbName = 'commandos-shared'
  
  return new PouchDB(`${couchdbUrl}/${dbName}`, {
    auth: {
      username: import.meta.env.VITE_COUCHDB_USER || '',
      password: import.meta.env.VITE_COUCHDB_PASS || ''
    }
  })
}

// Remote CouchDB connection for warehouse-specific business data
// Use warehouse ID so all users in the same warehouse share one database
export function createRemoteDB(warehouseId?: string) {
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL || 'http://localhost:5984'
  
  // If no warehouse ID provided, use a default database name
  // This allows the system to work even if warehouse is not selected yet
  const dbName = warehouseId ? `commandos-${warehouseId}` : 'commandos-default'
  
  return new PouchDB(`${couchdbUrl}/${dbName}`, {
    auth: {
      username: import.meta.env.VITE_COUCHDB_USER || '',
      password: import.meta.env.VITE_COUCHDB_PASS || ''
    }
  })
}

// Track if we've already warned about CouchDB connection issues
let hasWarnedAboutConnection = false
let hasWarnedAboutAuth = false
let hasWarnedAboutConfig = false

// Ensure shared metadata database exists and is accessible
export async function ensureSharedMetadataDB(silent = false): Promise<PouchDB.Database | null> {
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
  if (!couchdbUrl) {
    if (!silent && !hasWarnedAboutConfig) {
      console.warn('CouchDB URL not configured. Metadata sync disabled. Set VITE_COUCHDB_URL in .env to enable sync.')
      hasWarnedAboutConfig = true
    }
    return null
  }

  const sharedDB = createSharedMetadataDB()
  
  try {
    await sharedDB.info()
    hasWarnedAboutConnection = false
    hasWarnedAboutAuth = false
    return sharedDB
  } catch (error: any) {
    if (error.status === 404 || error.name === 'not_found' || error.message?.includes('does not exist')) {
      if (!silent) {
        console.log(`Shared metadata database ${sharedDB.name} does not exist yet. It will be created automatically on first sync.`)
      }
      return sharedDB
    }
    
    if (error.name === 'TypeError' && error.message?.includes('Failed to fetch')) {
      if (!silent && !hasWarnedAboutConnection) {
        console.warn('⚠️ Cannot connect to CouchDB for metadata sync. App will work in offline mode.')
        hasWarnedAboutConnection = true
      }
      return null
    }
    
    if (error.status === 401 || error.status === 403) {
      if (!silent && !hasWarnedAboutAuth) {
        console.error('❌ CouchDB authentication failed for metadata sync. Check VITE_COUCHDB_USER and VITE_COUCHDB_PASS in .env')
        hasWarnedAboutAuth = true
      }
      return null
    }
    
    if (!silent) {
      console.warn('⚠️ Error connecting to shared metadata database:', error.message || error)
    }
    return null
  }
}

// Ensure remote database exists (create if it doesn't)
// PouchDB will automatically create the database on first write,
// but this function helps ensure it exists before syncing
// Uses warehouse ID instead of user ID so all users in the same warehouse share one database
export async function ensureRemoteDB(warehouseId?: string, silent = false): Promise<PouchDB.Database | null> {
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
  if (!couchdbUrl) {
    if (!silent && !hasWarnedAboutConfig) {
      console.warn('CouchDB URL not configured. Sync disabled. Set VITE_COUCHDB_URL in .env to enable sync.')
      hasWarnedAboutConfig = true
    }
    return null
  }

  const remoteDB = createRemoteDB(warehouseId)
  
  try {
    // Try to get database info - this will fail if database doesn't exist
    await remoteDB.info()
    // Reset warning flags on successful connection
    hasWarnedAboutConnection = false
    hasWarnedAboutAuth = false
    return remoteDB
  } catch (error: any) {
    // If database doesn't exist, PouchDB will create it automatically on first sync
    if (error.status === 404 || error.name === 'not_found' || error.message?.includes('does not exist')) {
      if (!silent) {
        console.log(`Database ${remoteDB.name} does not exist yet. It will be created automatically on first sync.`)
      }
      return remoteDB
    }
    
    // Network errors (CouchDB not running, CORS, etc.)
    if (error.name === 'TypeError' && error.message?.includes('Failed to fetch')) {
      if (!silent && !hasWarnedAboutConnection) {
        console.warn('⚠️ Cannot connect to CouchDB. App will continue in offline mode.')
        console.warn('   Possible reasons: CouchDB not running, wrong URL, CORS not enabled, or network issues.')
        console.warn('   URL:', couchdbUrl)
        console.warn('   To check connection: import { printConnectionStatus } from "@/pouchdb/checkConnection"; await printConnectionStatus()')
        hasWarnedAboutConnection = true
      }
      return null
    }
    
    // Authentication errors
    if (error.status === 401 || error.status === 403) {
      if (!silent && !hasWarnedAboutAuth) {
        console.error('❌ CouchDB authentication failed. Check VITE_COUCHDB_USER and VITE_COUCHDB_PASS in .env')
        hasWarnedAboutAuth = true
      }
      return null
    }
    
    // Other errors - log and return null to allow offline mode
    if (!silent) {
      console.warn('⚠️ Error connecting to CouchDB:', error.message || error)
    }
    return null
  }
}

// Helper to get document ID for a table
export function getDocId(tableName: string, id: string): string {
  return `${tableName}:${id}`
}

// Helper to parse document ID
export function parseDocId(docId: string): { tableName: string; id: string } {
  const [tableName, ...idParts] = docId.split(':')
  return {
    tableName,
    id: idParts.join(':')
  }
}

// Helper to convert table row to CouchDB document
export function rowToDoc<T extends { id: string }>(
  tableName: string,
  row: T,
  rev?: string
): PouchDB.Core.Document<T> {
  return {
    _id: getDocId(tableName, row.id),
    _rev: rev,
    ...row
  } as PouchDB.Core.Document<T>
}

// Helper to convert CouchDB document to table row
export function docToRow<T extends Record<string, any>>(doc: PouchDB.Core.Document<T>): T {
  const { _id, _rev, _deleted, synced, deleted, ...row } = doc as any
  const { id } = parseDocId(_id)
  return {
    ...row,
    id,
    // Map synced/deleted back to _synced/_deleted for compatibility with existing code
    _synced: synced ?? false,
    _deleted: deleted ?? false
  } as T
}

export default localDB

