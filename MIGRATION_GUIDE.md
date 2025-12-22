# Migration from PGlite/Supabase to PouchDB/CouchDB

This document outlines the migration from the custom PGlite/Supabase sync mechanism to PouchDB/CouchDB.

## Overview

The application has been migrated from:
- **Local DB**: PGlite (PostgreSQL in browser)
- **Remote DB**: Supabase (PostgreSQL)
- **Sync**: Custom sync mechanism

To:
- **Local DB**: PouchDB (CouchDB in browser)
- **Remote DB**: CouchDB
- **Sync**: Built-in PouchDB sync

## Key Changes

### 1. Dependencies

**Removed:**
- `@electric-sql/pglite`
- `@electric-sql/pglite-sync`
- `@electric-sql/pglite-vue`

**Added:**
- `pouchdb`
- `pouchdb-find`

### 2. Database Initialization

**Before (App.vue):**
```typescript
import { providePGlite } from '@electric-sql/pglite-vue'
import { PGliteWorker } from '@electric-sql/pglite/worker'

const db = new PGliteWorker(...)
providePGlite(db)
```

**After (App.vue):**
```typescript
import { providePouchDB } from './composables/pouchdb/usePouchDB'
import { startSync } from './pouchdb/sync'

providePouchDB()
// Sync starts automatically when org is available
```

### 3. Query Functions

**Before:**
```typescript
import { upsertProductsDB } from '@/pglite/queries/products/upsertProductsDB'
const result = await upsertProductsDB(db, products)
```

**After:**
```typescript
import { upsertProductsDB } from '@/pouchdb/queries/products/upsertProductsDB'
const result = await upsertProductsDB(products)
```

### 4. Composables

**Before:**
```typescript
import { injectPGlite } from '@electric-sql/pglite-vue'
const db = injectPGlite()
const q = useAsyncState(upsertProductsDB, undefined, { immediate: false })
const execute = () => {
  if (db) return q.execute(0, db, form.value || [])
}
```

**After:**
```typescript
const q = useAsyncState(upsertProductsDB, undefined, { immediate: false })
const execute = () => {
  return q.execute(0, form.value || [])
}
```

### 5. Sync Mechanism

**Before:**
- Manual sync via `syncTables()` function
- Checks `_synced` flag
- Pulls data based on `updated_at` timestamp
- Pushes unsynced data

**After:**
- Automatic sync via PouchDB's built-in sync
- Uses `db.sync()` for bidirectional sync
- No need for `_synced` flag (handled automatically)
- Real-time sync when online

### 6. Document Structure

**Before (SQL tables):**
- Tables with columns
- UUID primary keys
- `_synced` and `_deleted` flags

**After (CouchDB documents):**
- Documents with `_id` and `_rev`
- Document ID format: `{tableName}:{id}`
- `_deleted` flag for soft deletes
- `_synced` flag still used but managed by PouchDB

## Environment Variables

Add these to your `.env` file:

```env
VITE_COUCHDB_URL=http://localhost:5984
VITE_COUCHDB_USER=your_username
VITE_COUCHDB_PASS=your_password
```

## Remaining Migration Tasks

The following files still need to be updated to use PouchDB:

### Composables (src/composables/db/)
- [ ] All `useUpsert*Db.ts` files - Update imports and remove `injectPGlite`
- [ ] All `useDelete*Db.ts` files - Update to use PouchDB delete functions
- [ ] All `useSoftDelete*Db.ts` files - Update to use PouchDB soft delete
- [ ] All `useGet*Db.ts` files - Update to use PouchDB query functions

### Views
- [ ] `src/views/OrganizationsView.vue` - Update to use PouchDB

### Query Functions
All query functions in `src/pouchdb/queries/` have been created. The old `src/pglite/queries/` can be removed after migration is complete.

## Testing

1. Install dependencies: `npm install`
2. Set up CouchDB server
3. Configure environment variables
4. Test sync functionality
5. Verify data persistence

## Notes

- PouchDB automatically handles conflict resolution
- Sync is bidirectional by default
- Documents are stored locally in IndexedDB
- Offline support is built-in
- No need for manual sync triggers (though manual sync is still available)

