import { localDB, getDocId, parseDocId, rowToDoc, docToRow } from './pouchdb'
import PouchDB from 'pouchdb'
import { retry } from './utils/retry'

export type TablesName =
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
  | 'warehouses'
  | 'stores'
  | 'organizations'
  | 'user_warehouses'
  | 'user_stores'
  | 'allowed_phone_numbers'

// Helper to get all documents for a table
export async function getAllDocs<T extends TablesName>(
  tableName: T
): Promise<Record<string, any>[]> {
  return retry(async () => {
    const startKey = getDocId(tableName, '')
    const endKey = getDocId(tableName, '\uffff')

    const result = await localDB.allDocs<Record<string, any>>({
      startkey: startKey,
      endkey: endKey,
      include_docs: true
    })

    return result.rows
      .map((row) => row.doc)
      .filter((doc) => {
        if (!doc) return false
        const docData = doc as any
        // Filter out PouchDB's _deleted and our custom deleted flag
        return !docData._deleted && !docData.deleted
      })
      .map((doc) => docToRow<Record<string, any>>(doc as PouchDB.Core.Document<Record<string, any>>))
  })
}

// Helper to get a single document by ID
export async function getDoc<T extends TablesName>(
  tableName: T,
  id: string
): Promise<Record<string, any> | null> {
  return retry(async () => {
    try {
      const docId = getDocId(tableName, id)
      const doc = await localDB.get<Record<string, any>>(docId)
      const docData = doc as any
      // Filter out PouchDB's _deleted and our custom deleted flag
      if (docData._deleted || docData.deleted) {
        return null
      }
      return docToRow<Record<string, any>>(doc)
    } catch (error: any) {
      if (error.status === 404) {
        return null
      }
      throw error
    }
  })
}

// Helper to upsert documents (insert or update)
export async function upsertDocs<T extends TablesName>(
  tableName: T,
  rows: Record<string, any>[]
): Promise<Record<string, any>[]> {
  if (!rows.length) {
    return []
  }

  const now = new Date().toISOString()
  
  // Get existing documents to check for conflicts
  // Only check for existing docs if IDs are provided
  const rowsWithIds = rows.filter((row) => row.id)
  const docIds = rowsWithIds.map((row) => getDocId(tableName, row.id!))
  const existingDocs = docIds.length
    ? await retry(() => localDB.allDocs({
        keys: docIds,
        include_docs: true
      }))
    : { rows: [] as PouchDB.Core.AllDocsResponse<Record<string, any>>['rows'] }

  const docsToUpsert: PouchDB.Core.PutDocument<Record<string, any>>[] = rows.map((row) => {
    // Generate UUID if id is not provided
    const id = row.id || crypto.randomUUID()
    const docId = getDocId(tableName, id)
    const existingRow = existingDocs.rows.find((r: any) => 'id' in r && r.id === docId && 'doc' in r)
    const existing = existingRow && 'doc' in existingRow ? existingRow.doc : undefined

    // Remove _id, _rev, _deleted from row to avoid conflicts
    const { _id, _rev: _rowRev, _deleted: _rowDeleted, ...cleanRow } = row as any

    // Clean up the document - remove any undefined values and ensure proper structure
    // Note: PouchDB doesn't allow custom fields starting with _ (except _id, _rev, _deleted, _attachments, _local_seq)
    // So we use 'synced' instead of '_synced' and 'deleted' instead of '_deleted' for our custom flags
    const cleanedDoc: any = {
      _id: docId,
      _rev: existing?._rev,
      id: id,
      updated_at: cleanRow.updated_at || now,
      synced: cleanRow._synced ?? cleanRow.synced ?? false,
      deleted: cleanRow._deleted ?? cleanRow.deleted ?? false
    }

    // Copy all other fields, converting undefined to null for optional fields
    Object.keys(cleanRow).forEach((key) => {
      if (key !== 'id' && key !== 'updated_at' && key !== '_synced' && key !== '_deleted' && key !== 'synced' && key !== 'deleted' && key !== '_id' && key !== '_rev') {
        const value = cleanRow[key]
        // Convert undefined to null for optional fields (PouchDB doesn't like undefined)
        // Also handle functions, symbols, and other non-serializable values
        if (value === undefined) {
          cleanedDoc[key] = null
        } else if (typeof value === 'function' || typeof value === 'symbol') {
          // Skip functions and symbols
          console.warn(`Skipping non-serializable field ${key} of type ${typeof value}`)
        } else {
          cleanedDoc[key] = value
        }
      }
    })

    // Validate document structure before returning
    if (!cleanedDoc._id) {
      throw new Error(`Document missing _id for table ${tableName}`)
    }

    return cleanedDoc as PouchDB.Core.PutDocument<Record<string, any>>
  })

  // Log the documents being sent for debugging (safely)
  try {
    console.log('📤 PouchDB bulkDocs - documents to upsert:', JSON.stringify(docsToUpsert, null, 2))
  } catch (e) {
    console.log('📤 PouchDB bulkDocs - documents to upsert (could not stringify):', docsToUpsert)
  }
  
  let result
  try {
    result = await retry(() => localDB.bulkDocs(docsToUpsert))
    console.log('✅ PouchDB bulkDocs result:', result)
  } catch (bulkError: any) {
    console.error('❌ PouchDB bulkDocs threw an exception:', bulkError)
    console.error('❌ Exception details:', {
      name: bulkError?.name,
      message: bulkError?.message,
      error: bulkError?.error,
      reason: bulkError?.reason,
      status: bulkError?.status,
      stack: bulkError?.stack
    })
    throw bulkError
  }
  
  // Check for errors
  const errors = result.filter((r: any) => !r.ok)
  if (errors.length > 0) {
    console.error('PouchDB bulkDocs errors:', JSON.stringify(errors, null, 2))
    // Log each error with full details in a more visible way
    errors.forEach((err: any, index: number) => {
      console.error(`❌ Document Error #${index + 1}:`)
      console.error('  📋 Document ID:', err.id)
      console.error('  📋 Error Type:', err.error || 'Unknown')
      console.error('  📋 Error Reason:', err.reason || 'Unknown')
      console.error('  📋 Error Name:', err.name || 'Unknown')
      console.error('  📋 Error Status:', err.status || 'N/A')
      console.error('  📋 Error Message:', err.message || 'N/A')
      console.error('  📋 Full Error Object:', err)
      
      // Try to stringify
      try {
        console.error('  📋 Full Error JSON:', JSON.stringify(err, null, 2))
      } catch (e) {
        console.error('  📋 Full Error (could not stringify):', err)
      }
    })
  }
  
  // Filter out errors and get successful documents
  const successfulIds = result
    .filter((r: any) => r.ok)
    .map((r: any) => r.id)
    .filter((id: string | undefined): id is string => id !== undefined)

  if (successfulIds.length === 0) {
    // If all failed, throw the first error with full details
    if (errors.length > 0) {
      const firstError = errors[0] as any
      
      // Create a detailed error message that includes all error info
      const errorMsg = `PouchDB Error: ${firstError.error || 'unknown_error'} | Reason: ${firstError.reason || 'unknown'} | Status: ${firstError.status || 'N/A'} | Document ID: ${firstError.id || 'N/A'}`
      
      // Preserve the original PouchDB error structure
      const pouchError = new Error(errorMsg)
      ;(pouchError as any).name = firstError.name || 'CustomPouchError'
      ;(pouchError as any).status = firstError.status
      ;(pouchError as any).error = firstError.error
      ;(pouchError as any).reason = firstError.reason
      ;(pouchError as any).id = firstError.id
      
      // Log the full error details before throwing
      console.error('🚨 THROWING POUCHDB ERROR:', errorMsg)
      console.error('🚨 Full error object:', firstError)
      
      throw pouchError
    }
    return []
  }

  // Fetch the updated documents
  const updatedDocs = await retry(() => localDB.allDocs<Record<string, any>>({
    keys: successfulIds,
    include_docs: true
  }))

  return updatedDocs.rows
    .map((row: any) => 'doc' in row ? row.doc : null)
    .filter((doc): doc is PouchDB.Core.ExistingDocument<Record<string, any>> => doc !== null && doc !== undefined)
    .map((doc) => docToRow<Record<string, any>>(doc))
}

// Helper to delete documents (soft delete by default)
export async function deleteDocs<T extends TablesName>(
  tableName: T,
  ids: string[],
  hardDelete = false
): Promise<void> {
  if (!ids.length) {
    return
  }

  const docIds = ids.map((id) => getDocId(tableName, id))
  const existingDocs = await retry(() => localDB.allDocs({
    keys: docIds,
    include_docs: true
  }))

  if (hardDelete) {
    // Hard delete - remove documents completely
    const docsToDelete = existingDocs.rows
      .map((row: any) => 'doc' in row ? row.doc : null)
      .filter((doc): doc is PouchDB.Core.ExistingDocument<Record<string, any>> => doc !== null && doc !== undefined)
      .map((doc) => ({
        _id: doc._id,
        _rev: doc._rev,
        _deleted: true
      }))

    if (docsToDelete.length) {
      await localDB.bulkDocs(docsToDelete)
    }
  } else {
    // Soft delete - mark as deleted (use 'deleted' field, not '_deleted' which is for PouchDB hard delete)
    const docsToUpdate = existingDocs.rows
      .map((row: any) => 'doc' in row ? row.doc : null)
      .filter((doc): doc is PouchDB.Core.ExistingDocument<Record<string, any>> => doc !== null && doc !== undefined)
      .map((doc) => {
        const docData = doc as any
        // Remove _synced and _deleted if they exist, use synced and deleted instead
        const { _synced, _deleted, ...rest } = docData
        return {
          ...rest,
          deleted: true,
          synced: false
        } as PouchDB.Core.PutDocument<Record<string, any>>
      })

    if (docsToUpdate.length) {
      await retry(() => localDB.bulkDocs(docsToUpdate))
    }
  }
}

// Helper to query documents with filters
export async function queryDocs<T extends TablesName>(
  tableName: T,
  options: {
    selector?: PouchDB.Find.Selector
    sort?: Array<string | { [key: string]: 'asc' | 'desc' }>
    limit?: number
    skip?: number
  } = {}
): Promise<Record<string, any>[]> {
  const { selector = {}, sort, limit, skip } = options

  // Ensure indexes exist if sorting is used
  if (sort && sort.length > 0) {
    try {
      const { ensureIndexes } = await import('./indexes')
      // Extract sort field names from sort array
      const sortFields = sort.map((s) => {
        if (typeof s === 'string') {
          return s
        } else {
          // It's an object like { date: 'desc' }
          return Object.keys(s)[0]
        }
      })
      await ensureIndexes(tableName, sortFields)
      // Small delay to ensure index is ready
      await new Promise((resolve) => setTimeout(resolve, 50))
    } catch (error) {
      console.warn(`Could not ensure indexes for ${tableName}:`, error)
    }
  }

  // Add table name filter to selector
  const tableSelector: PouchDB.Find.Selector = {
    _id: {
      $gte: getDocId(tableName, ''),
      $lt: getDocId(tableName, '\uffff')
    },
    ...selector
  }

  try {
    const result = await retry(() => localDB.find({
      selector: tableSelector,
      sort: sort || [{ _id: 'asc' }],
      limit: limit || 1000,
      skip: skip || 0
    }))

    return result.docs
      .filter((doc) => {
        const docData = doc as any
        // Filter out PouchDB's _deleted and our custom deleted flag
        return !docData._deleted && !docData.deleted
      })
      .map((doc) => docToRow<Record<string, any>>(doc))
  } catch (error: any) {
    // If index error, try to create index and retry
    if (error.message?.includes('Cannot sort on field') || error.message?.includes('index')) {
      console.warn(`Index error for ${tableName}, attempting to create index...`)
      try {
        const { ensureIndexes } = await import('./indexes')
        // Extract sort field names
        const sortFields = sort && sort.length > 0
          ? sort.map((s) => {
              if (typeof s === 'string') {
                return s
              } else {
                return Object.keys(s)[0]
              }
            })
          : undefined
        await ensureIndexes(tableName, sortFields)
        // Wait a bit longer for index to be built
        await new Promise((resolve) => setTimeout(resolve, 200))
        
        // Retry the query
        const result = await retry(() => localDB.find({
          selector: tableSelector,
          sort: sort || [{ _id: 'asc' }],
          limit: limit || 1000,
          skip: skip || 0
        }))
        return result.docs
          .filter((doc) => {
            const docData = doc as any
            return !docData._deleted && !docData.deleted
          })
          .map((doc) => docToRow<Record<string, any>>(doc))
      } catch (retryError: any) {
        console.error(`Failed to create index and retry for ${tableName}:`, retryError)
        // If still failing, try without sort as fallback
        if (sort && sort.length > 0) {
          console.warn(`Falling back to query without sort for ${tableName}`)
          try {
            const result = await retry(() => localDB.find({
              selector: tableSelector,
              limit: limit || 1000,
              skip: skip || 0
            }))
            // Sort in memory as fallback
            const docs = result.docs
              .filter((doc) => {
                const docData = doc as any
                return !docData._deleted && !docData.deleted
              })
              .map((doc) => docToRow<Record<string, any>>(doc))
            
            // Sort in memory
            return docs.sort((a: any, b: any) => {
              for (const sortItem of sort) {
                let field: string
                let direction: 'asc' | 'desc' = 'asc'
                
                if (typeof sortItem === 'string') {
                  field = sortItem
                } else {
                  field = Object.keys(sortItem)[0]
                  direction = sortItem[field]
                }
                
                const aVal = a[field]
                const bVal = b[field]
                
                if (aVal < bVal) return direction === 'asc' ? -1 : 1
                if (aVal > bVal) return direction === 'asc' ? 1 : -1
              }
              return 0
            })
          } catch (fallbackError) {
            console.error(`Fallback query also failed for ${tableName}:`, fallbackError)
            throw error
          }
        }
        throw error
      }
    }
    throw error
  }
}

// Helper to get documents by organization ID
export async function getDocsByOrgId<T extends TablesName>(
  tableName: T,
  orgId: string
): Promise<Record<string, any>[]> {
  return queryDocs(tableName, {
    selector: {
      org_id: orgId
    } as any
  })
}

