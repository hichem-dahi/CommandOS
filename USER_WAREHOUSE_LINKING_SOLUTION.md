# User-Warehouse Linking Solution

## The Problem

With one database per warehouse, we need to know which warehouses a user can access **before** we can sync to any warehouse database. This creates a "chicken and egg" problem.

## The Solution: Two-Tier Database Architecture

### Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│         LOCAL PouchDB (commandos-local)                  │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   users    │  │user_warehouses│  │  warehouses  │   │
│  │             │  │              │  │              │   │
│  │ - id        │  │ - user_id    │  │ - id         │   │
│  │ - name      │  │ - warehouse_ │  │ - name       │   │
│  │ - phone     │  │   id         │  │ - address    │   │
│  │ - password  │  │ - role       │  │ - phone      │   │
│  └─────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│  Stored locally, accessible to ALL users                │
│  Optionally syncs to "commandos-shared" CouchDB         │
└─────────────────────────────────────────────────────────┘
                          ↓
                    User selects warehouse
                          ↓
┌─────────────────────────────────────────────────────────┐
│     Warehouse Database (commandos-{warehouseId})       │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  products  │  │    orders    │  │products_qty  │   │
│  │            │  │              │  │              │   │
│  │ Business data for this warehouse only              │   │
│  └────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│  Synced bidirectionally with CouchDB                    │
└─────────────────────────────────────────────────────────┘
```

## Login Flow

1. **User logs in** → Authenticated via `users` table in LOCAL PouchDB
2. **Query LOCAL PouchDB** for `user_warehouses` where `user_id = current_user.id`
3. **Show warehouse selection screen** with accessible warehouses
4. **User selects warehouse** → Set `current_warehouse`
5. **Start sync** to `commandos-{warehouseId}` database

## Key Implementation Details

### 1. Metadata in Local PouchDB

**Tables stored in LOCAL PouchDB (never in warehouse databases):**
- `users` - User accounts
- `user_warehouses` - User-warehouse relationships ⭐ CRITICAL
- `warehouses` - Warehouse metadata (name, address, etc.)
- `stores` - Store metadata
- `user_stores` - User-store relationships

**Why?** These need to be accessible BEFORE we know which warehouse to sync to.

### 2. Business Data in Warehouse Databases

**Tables stored in warehouse databases (`commandos-{warehouseId}`):**
- `products`
- `orders`
- `order_lines`
- `products_qty`
- `stock_movements`
- `individuals`
- `organizations`
- etc.

### 3. Multi-Device Support (Optional)

For multi-device access, you can optionally sync metadata to a shared CouchDB database:

```typescript
// Sync metadata to shared database
const sharedDB = new PouchDB('http://couchdb:5984/commandos-shared')
localDB.replicate.to(sharedDB, {
  filter: (doc) => {
    // Only sync metadata tables
    return doc._id.startsWith('users:') ||
           doc._id.startsWith('user_warehouses:') ||
           doc._id.startsWith('warehouses:') ||
           doc._id.startsWith('stores:') ||
           doc._id.startsWith('user_stores:')
  }
})
```

## Current Implementation

✅ **Warehouse Selection View** - Created `WarehouseSelectionView.vue`
✅ **Login Flow** - Redirects to warehouse selection after login
✅ **Router Guards** - Checks for warehouse selection before accessing app
✅ **Sync Logic** - Only starts sync after warehouse is selected

## How It Works Now

1. User logs in → `AuthView.vue`
2. After successful login → Redirects to `WarehouseSelectionView`
3. `WarehouseSelectionView` queries LOCAL PouchDB for:
   - `user_warehouses` where `user_id = current_user.id`
   - `warehouses` to get warehouse details
4. Shows list of accessible warehouses
5. User selects warehouse → Sets `current_warehouse`
6. Starts sync to `commandos-{warehouseId}`
7. Redirects to main app

## Important Notes

- **user_warehouses MUST be in LOCAL PouchDB** - This is the "map" that tells us which users can access which warehouses
- **Sync only starts AFTER warehouse selection** - We need warehouse ID to know which database to sync to
- **If user has no warehouses** - Shows message to contact admin
- **If user has one warehouse** - Auto-selects it

