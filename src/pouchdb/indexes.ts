/**
 * PouchDB Index Management
 * Creates indexes for fields used in sorting and querying
 */

import { localDB } from './pouchdb'

// Custom index definition type that includes name for tracking
type IndexDefinition = PouchDB.Find.CreateIndexOptions & {
  name: string
}

// Index definitions for each table
const indexDefinitions: Record<string, IndexDefinition[]> = {
  orders: [
    {
      index: { fields: ['date'] },
      name: 'orders-date-index'
    },
    {
      index: { fields: ['store_id', 'date'] },
      name: 'orders-store-date-index'
    },
    {
      index: { fields: ['user_id', 'date'] },
      name: 'orders-user-date-index'
    },
    {
      index: { fields: ['store_id', 'individual_id', 'date'] },
      name: 'orders-store-individual-date-index'
    }
  ],
  stock_movements: [
    {
      index: { fields: ['date'] },
      name: 'stock_movements-date-index'
    },
    {
      index: { fields: ['store_id', 'date'] },
      name: 'stock_movements-store-date-index'
    },
    {
      index: { fields: ['product_id', 'date'] },
      name: 'stock_movements-product-date-index'
    }
  ],
  products: [
    {
      index: { fields: ['warehouse_id', 'name'] },
      name: 'products-warehouse-name-index'
    }
  ],
  products_categories: [
    {
      index: { fields: ['warehouse_id', 'name'] },
      name: 'products_categories-warehouse-name-index'
    }
  ],
  products_qty: [
    {
      index: { fields: ['store_id', 'id'] },
      name: 'products_qty-store-product-index'
    }
  ]
}

// Cache to track which indexes have been created
const createdIndexes = new Set<string>()

/**
 * Ensure indexes exist for a table
 * @param tableName - The table name
 * @param sortFields - Optional: specific sort fields to ensure indexes for
 */
export async function ensureIndexes(
  tableName: string,
  sortFields?: string[]
): Promise<void> {
  const indexes = indexDefinitions[tableName]
  if (!indexes) {
    return
  }

  // Filter indexes if specific sort fields are requested
  let indexesToCreate = indexes
  if (sortFields && sortFields.length > 0) {
    // Find indexes that match the sort fields
    indexesToCreate = indexes.filter((indexDef) => {
      const indexFields = indexDef.index.fields as string[]
      // Check if the index starts with the sort fields
      return sortFields.every((field, i) => indexFields[i] === field)
    })
    
    // If no matching index found, create a simple one with just the sort fields
    if (indexesToCreate.length === 0) {
      indexesToCreate = [
        {
          index: { fields: sortFields },
          name: `${tableName}-${sortFields.join('-')}-index`
        } as IndexDefinition
      ]
    }
  }

  for (const indexDef of indexesToCreate) {
    const indexKey = `${tableName}-${indexDef.name}`
    
    // Skip if already created in this session
    if (createdIndexes.has(indexKey)) {
      continue
    }

    try {
      // Create index without the name property (PouchDB doesn't use it)
      const { name, ...indexOptions } = indexDef
      // ddoc is a valid PouchDB property but not in the type definition
      const result = await localDB.createIndex({
        ...indexOptions,
        ddoc: `${tableName}-indexes`
      } as PouchDB.Find.CreateIndexOptions & { ddoc?: string })
      
      // Wait a bit for the index to be built (PouchDB builds indexes asynchronously)
      // Check if index is ready by trying to get index info
      let retries = 0
      const maxRetries = 10
      while (retries < maxRetries) {
        try {
          const indexes = await localDB.getIndexes()
          const indexExists = indexes.indexes.some(
            (idx: any) => idx.ddoc === `${tableName}-indexes` && idx.name === indexDef.name
          )
          if (indexExists) {
            break
          }
        } catch (e) {
          // Index might not be ready yet
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
        retries++
      }
      
      createdIndexes.add(indexKey)
      console.log(`✅ Created index: ${indexDef.name}`, result)
    } catch (error: any) {
      // Index might already exist, check if it's actually there
      try {
        const indexes = await localDB.getIndexes()
        const indexExists = indexes.indexes.some(
          (idx: any) => idx.ddoc === `${tableName}-indexes` && idx.name === indexDef.name
        )
        if (indexExists) {
          createdIndexes.add(indexKey)
          console.log(`✅ Index already exists: ${indexDef.name}`)
        } else {
          console.error(`❌ Failed to create index ${indexDef.name}:`, error)
          throw error
        }
      } catch (checkError) {
        console.error(`❌ Failed to check/create index ${indexDef.name}:`, error)
        throw error
      }
    }
  }
}

/**
 * Initialize all indexes on app startup
 */
export async function initializeIndexes(): Promise<void> {
  console.log('📊 Initializing PouchDB indexes...')
  
  const tableNames = Object.keys(indexDefinitions)
  
  for (const tableName of tableNames) {
    await ensureIndexes(tableName)
  }
  
  console.log('✅ All indexes initialized')
}

