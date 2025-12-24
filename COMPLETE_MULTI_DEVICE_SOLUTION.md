# Complete Multi-Device Architecture Solution

## The Problem

When a user logs in from a **new device/browser**:
- Local PouchDB is **empty** (no data)
- Can't query `user_warehouses` from local PouchDB
- Don't know which warehouses user can access
- Can't sync to warehouse database (don't know which one)

## The Solution: Shared Metadata Database + Warehouse Databases

### Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│     SHARED METADATA DATABASE (commandos-shared)         │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   users    │  │user_warehouses│  │  warehouses  │   │
│  │            │  │              │  │              │   │
│  │ - id       │  │ - user_id    │  │ - id         │   │
│  │ - name     │  │ - warehouse_ │  │ - name       │   │
│  │ - phone    │  │   id         │  │ - address    │   │
│  │ - password │  │ - role       │  │ - phone      │   │
│  └────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│  Small database, synced FIRST on any device             │
│  Bidirectional sync with local PouchDB                 │
└─────────────────────────────────────────────────────────┘
                          ↓
                    Sync to Local PouchDB
                          ↓
┌─────────────────────────────────────────────────────────┐
│         LOCAL PouchDB (commandos-local)                 │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   users    │  │user_warehouses│  │  warehouses  │   │
│  │            │  │              │  │              │   │
│  │ (Synced from/to commandos-shared)                  │   │
│  └────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│  Also contains business data synced from warehouse DBs  │
└─────────────────────────────────────────────────────────┘
                          ↓
                    User selects warehouse
                          ↓
┌─────────────────────────────────────────────────────────┐
│     WAREHOUSE DATABASE (commandos-{warehouseId})        │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  products  │  │    orders    │  │products_qty  │   │
│  │            │  │              │  │              │   │
│  │ Business data for this warehouse                    │   │
│  └────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│  Synced bidirectionally with local PouchDB              │
└─────────────────────────────────────────────────────────┘
```

## Complete Login Flow (New Device)

```
1. User logs in
   ↓
2. Authenticate user
   - Check users in LOCAL PouchDB
   - If not found, will be synced from commandos-shared
   ↓
3. Start metadata sync (runs continuously)
   - Syncs commandos-shared ↔ local PouchDB
   - Only syncs: users, user_warehouses, warehouses, stores, user_stores
   - Small database, fast sync
   ↓
4. Query LOCAL PouchDB for user_warehouses
   - Now available because metadata was synced
   ↓
5. Show warehouse selection screen
   ↓
6. User selects warehouse
   ↓
7. Start warehouse data sync
   - Syncs commandos-{warehouseId} ↔ local PouchDB
   - Syncs business data: products, orders, inventory, etc.
   ↓
8. User can now use the app
```

## Complete Login Flow (Existing Device)

```
1. User logs in
   ↓
2. Authenticate user (check users in LOCAL PouchDB)
   ↓
3. Metadata sync continues running (already started)
   - Keeps metadata in sync
   ↓
4. Query LOCAL PouchDB for user_warehouses (already synced)
   ↓
5. Show warehouse selection screen
   ↓
6. User selects warehouse
   ↓
7. Start warehouse data sync
   ↓
8. User can now use the app
```

## Data Flow

### Metadata Tables (in commandos-shared)
- `users` - User accounts
- `user_warehouses` - User-warehouse relationships
- `warehouses` - Warehouse metadata
- `stores` - Store metadata
- `user_stores` - User-store relationships

**Sync Behavior:**
- Bidirectional sync between `commandos-shared` ↔ `local PouchDB`
- Runs continuously when user is logged in
- Filtered to only sync metadata tables

### Business Data Tables (in commandos-{warehouseId})
- `products` - Products
- `orders` - Orders/sales
- `order_lines` - Order line items
- `products_qty` - Inventory
- `stock_movements` - Stock changes
- `individuals` - Customers
- `organizations` - B2B clients
- etc.

**Sync Behavior:**
- Bidirectional sync between `commandos-{warehouseId}` ↔ `local PouchDB`
- Only syncs when warehouse is selected
- Contains all business data for that warehouse

## Implementation Details

### 1. Metadata Sync (`src/pouchdb/syncMetadata.ts`)
- Syncs `commandos-shared` database
- Filters to only sync metadata tables
- Bidirectional (local ↔ shared)
- Runs continuously when user is logged in
- Called on login in `App.vue`

### 2. Warehouse Data Sync (`src/pouchdb/sync.ts`)
- Syncs `commandos-{warehouseId}` database
- Only starts after warehouse selection
- Bidirectional (local ↔ warehouse)
- Contains business data

### 3. Warehouse Selection (`src/views/WarehouseSelectionView.vue`)
- Syncs metadata FIRST (one-time sync)
- Queries local PouchDB for user's warehouses
- Shows selection screen
- Starts warehouse sync after selection

## Key Benefits

✅ **Works on new devices** - Metadata syncs first, then warehouse selection works
✅ **Works on existing devices** - Metadata already in local PouchDB
✅ **Offline support** - Works even if CouchDB is unavailable (uses local data)
✅ **Multi-device sync** - Metadata changes sync across all devices
✅ **Data isolation** - Business data isolated per warehouse
✅ **Scalable** - One shared DB + one DB per warehouse

## Setup Required

1. **Create shared metadata database in CouchDB:**
   ```bash
   curl -X PUT http://admin:password@localhost:5984/commandos-shared
   ```

2. **Ensure metadata is written to shared database:**
   - When admin creates warehouse → writes to local PouchDB → syncs to commandos-shared
   - When admin assigns user → writes to local PouchDB → syncs to commandos-shared
   - Bidirectional sync handles this automatically

## Migration Notes

If you have existing data:
1. Export metadata (users, user_warehouses, warehouses, stores) from local PouchDB
2. Import into `commandos-shared` database in CouchDB
3. The sync will handle the rest

