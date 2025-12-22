# How to Check Local PouchDB Manually

Your local PouchDB database is named `commandos-local` and is stored in the browser's IndexedDB.

## Method 1: Browser DevTools (Chrome/Edge)

### Step 1: Open DevTools
1. Press `F12` or `Ctrl+Shift+I` (Windows) / `Cmd+Option+I` (Mac)
2. Go to the **Application** tab (Chrome/Edge) or **Storage** tab (Firefox)

### Step 2: Navigate to IndexedDB
1. In the left sidebar, expand **IndexedDB**
2. Look for `_pouch_commandos-local` (PouchDB prefixes database names with `_pouch_`)
3. Expand it to see:
   - **by-sequence**: Document sequence numbers
   - **by-doc**: All documents stored in the database
   - **meta**: Database metadata

### Step 3: View Documents
1. Click on **by-doc**
2. You'll see all documents with their `_id` and `_rev`
3. Click on any document to see its full JSON content in the right panel

### Step 4: Search/Filter
- Use the search box to filter documents by `_id`
- Documents are stored with format: `{table_name}:{document_id}`
  - Example: `users:123e4567-e89b-12d3-a456-426614174000`
  - Example: `warehouses:abc-123-def-456`

## Method 2: Browser Console (Quick Inspection)

Open the browser console (`F12` → Console tab) and run:

```javascript
// Import the local database
const { localDB } = await import('/src/pouchdb/pouchdb.ts')

// Get database info
const info = await localDB.info()
console.log('Database Info:', info)
// Shows: db_name, doc_count, update_seq, etc.

// Get all documents (be careful with large databases!)
const allDocs = await localDB.allDocs({ include_docs: true })
console.log('All Documents:', allDocs.rows)

// Get documents by table prefix
const users = await localDB.allDocs({
  startkey: 'users:',
  endkey: 'users:\uffff',
  include_docs: true
})
console.log('Users:', users.rows)

// Get warehouses
const warehouses = await localDB.allDocs({
  startkey: 'warehouses:',
  endkey: 'warehouses:\uffff',
  include_docs: true
})
console.log('Warehouses:', warehouses.rows)

// Get stores
const stores = await localDB.allDocs({
  startkey: 'stores:',
  endkey: 'stores:\uffff',
  include_docs: true
})
console.log('Stores:', stores.rows)

// Get user_warehouses relationships
const userWarehouses = await localDB.allDocs({
  startkey: 'user_warehouses:',
  endkey: 'user_warehouses:\uffff',
  include_docs: true
})
console.log('User-Warehouse Relationships:', userWarehouses.rows)

// Get a specific document by ID
const doc = await localDB.get('users:some-user-id')
console.log('Document:', doc)

// Count documents by table
const count = await localDB.allDocs({
  startkey: 'users:',
  endkey: 'users:\uffff'
})
console.log('User count:', count.total_rows)
```

## Method 3: PouchDB Inspector Browser Extension

### Install Extension
1. **Chrome/Edge**: Install "PouchDB Inspector" from Chrome Web Store
2. **Firefox**: Install "PouchDB Inspector" from Firefox Add-ons

### Usage
1. Open DevTools (`F12`)
2. Look for **PouchDB** tab (added by extension)
3. Select `commandos-local` from the database dropdown
4. Browse documents, search, and edit directly

## Method 4: Programmatic Inspection (Add to Your App)

You can add a debug utility to your app. Create a file `src/utils/pouchdb-inspector.ts`:

```typescript
import { localDB } from '@/pouchdb/pouchdb'

export async function inspectPouchDB() {
  const info = await localDB.info()
  console.group('📦 PouchDB Database Info')
  console.log('Database:', info.db_name)
  console.log('Document Count:', info.doc_count)
  console.log('Update Sequence:', info.update_seq)
  console.groupEnd()

  // Get all tables
  const tables = [
    'users',
    'warehouses',
    'stores',
    'user_warehouses',
    'products',
    'orders',
    'order_lines',
    'deliveries',
    'individuals',
    'products_categories',
    'products_qty',
    'stock_movements',
    'notifications',
    'push_subscriptions',
    'payments'
  ]

  console.group('📊 Documents by Table')
  for (const table of tables) {
    const result = await localDB.allDocs({
      startkey: `${table}:`,
      endkey: `${table}:\uffff`,
      include_docs: false
    })
    console.log(`${table}:`, result.total_rows, 'documents')
  }
  console.groupEnd()

  // Show sample documents
  console.group('📄 Sample Documents')
  for (const table of ['users', 'warehouses', 'stores']) {
    const result = await localDB.allDocs({
      startkey: `${table}:`,
      endkey: `${table}:\uffff`,
      include_docs: true,
      limit: 3
    })
    if (result.rows.length > 0) {
      console.log(`\n${table}:`, result.rows.map(r => r.doc))
    }
  }
  console.groupEnd()
}

// Export to window for easy access
if (typeof window !== 'undefined') {
  (window as any).inspectPouchDB = inspectPouchDB
}
```

Then import it in `src/App.vue`:

```typescript
import '@/utils/pouchdb-inspector'
```

Now you can run `inspectPouchDB()` in the browser console anytime!

## Method 5: Using Fauxton (CouchDB Admin UI)

If you have CouchDB running and syncing:

1. Open Fauxton: http://localhost:5984/_utils
2. Login with your CouchDB credentials
3. Navigate to your database: `commandos-{userId}`
4. Browse documents, create indexes, run queries

**Note**: This shows the remote CouchDB, not local PouchDB. But if sync is working, they should match.

## Quick Reference: Document ID Format

Documents are stored with this ID format:
```
{table_name}:{document_id}
```

Examples:
- `users:550e8400-e29b-41d4-a716-446655440000`
- `warehouses:123e4567-e89b-12d3-a456-426614174000`
- `stores:abc-123-def-456`
- `user_warehouses:rel-001`
- `products:prod-123`
- `orders:order-456`

## Common Queries

### Find all users
```javascript
const users = await localDB.allDocs({
  startkey: 'users:',
  endkey: 'users:\uffff',
  include_docs: true
})
```

### Find all warehouses
```javascript
const warehouses = await localDB.allDocs({
  startkey: 'warehouses:',
  endkey: 'warehouses:\uffff',
  include_docs: true
})
```

### Find documents with specific field value
```javascript
// Note: This requires an index. Use queryDocs helper instead:
import { queryDocs } from '@/pouchdb/queries'
const activeUsers = await queryDocs('users', {
  selector: { deleted: { $ne: true } }
})
```

### Get document by ID
```javascript
const doc = await localDB.get('users:some-id-here')
```

### Count all documents
```javascript
const info = await localDB.info()
console.log('Total documents:', info.doc_count)
```

## Troubleshooting

### Can't find the database?
- Make sure the app has been loaded at least once
- Check if database name is correct: `commandos-local`
- In DevTools, look for `_pouch_commandos-local` (with `_pouch_` prefix)

### Database appears empty?
- Documents might not be created yet
- Check browser console for errors
- Try creating a warehouse or user first

### Want to clear the database?
```javascript
// ⚠️ WARNING: This deletes ALL local data!
const { localDB } = await import('/src/pouchdb/pouchdb.ts')
await localDB.destroy()
// Refresh the page - database will be recreated
```

### Want to export all data?
```javascript
const { localDB } = await import('/src/pouchdb/pouchdb.ts')
const allDocs = await localDB.allDocs({ include_docs: true })
const data = JSON.stringify(allDocs.rows.map(r => r.doc), null, 2)
console.log(data)
// Copy and save to file
```

## Best Practices

1. **Use Browser Console** for quick checks
2. **Use DevTools Application tab** for visual browsing
3. **Use PouchDB Inspector extension** for detailed inspection
4. **Add inspectPouchDB() utility** for programmatic access
5. **Never modify data directly** in IndexedDB - use the app's functions

## Security Note

⚠️ **Important**: The local PouchDB database is stored in the browser's IndexedDB, which means:
- Anyone with access to the browser can see the data
- Data is not encrypted by default
- For sensitive data, consider encryption before storing

