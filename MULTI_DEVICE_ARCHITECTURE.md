# Multi-Device Architecture Solution

## The Problem

When a user logs in from a **new device/browser**:
- Local PouchDB is **empty** (no data)
- Can't query `user_warehouses` from local PouchDB
- Don't know which warehouses user can access
- Can't sync to warehouse database (don't know which one)

## The Solution: Shared Metadata Database

### Architecture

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
│  Contains "map" of user-warehouse relationships         │
└─────────────────────────────────────────────────────────┘
                          ↓
                    Sync to Local PouchDB
                          ↓
┌─────────────────────────────────────────────────────────┐
│         LOCAL PouchDB (commandos-local)                 │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   users    │  │user_warehouses│  │  warehouses  │   │
│  │            │  │              │  │              │   │
│  │ (Synced from commandos-shared)                      │   │
│  └────────────┘  └──────────────┘  └──────────────┘   │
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
└─────────────────────────────────────────────────────────┘
```

## Login Flow (New Device)

```
1. User logs in
   ↓
2. Authenticate user (check users in LOCAL PouchDB or sync from commandos-shared)
   ↓
3. Sync commandos-shared database to LOCAL PouchDB
   - This syncs: users, user_warehouses, warehouses, stores
   - Small database, fast sync
   ↓
4. Query LOCAL PouchDB for user_warehouses where user_id = current_user.id
   ↓
5. Show warehouse selection screen
   ↓
6. User selects warehouse
   ↓
7. Sync commandos-{warehouseId} database
   ↓
8. User can now use the app
```

## Login Flow (Existing Device)

```
1. User logs in
   ↓
2. Authenticate user (check users in LOCAL PouchDB)
   ↓
3. Query LOCAL PouchDB for user_warehouses (already synced)
   ↓
4. Show warehouse selection screen
   ↓
5. User selects warehouse
   ↓
6. Sync commandos-{warehouseId} database
   ↓
7. User can now use the app
```

## Implementation Strategy

### Option A: Shared Metadata Database (Recommended)
- Create `commandos-shared` in CouchDB
- Store all metadata there: users, user_warehouses, warehouses, stores
- Sync this FIRST on login (before warehouse selection)
- Then sync warehouse-specific database after selection

**Pros:**
- ✅ Works on new devices
- ✅ Centralized metadata management
- ✅ Fast sync (small database)
- ✅ Multi-device support

**Cons:**
- ⚠️ One additional database to manage
- ⚠️ Need to ensure metadata stays in sync

### Option B: User-Based Metadata Database
- Each user has: `commandos-user-{userId}`
- Store user's accessible warehouses there
- Sync user database first, then warehouse database

**Pros:**
- ✅ Per-user isolation
- ✅ Works on new devices

**Cons:**
- ⚠️ More databases (one per user)
- ⚠️ Harder to manage cross-user relationships

### Option C: Hybrid - Shared + User Databases
- `commandos-shared` for global metadata (warehouses, stores)
- `commandos-user-{userId}` for user-specific relationships
- Sync both on login

**Pros:**
- ✅ Best of both worlds
- ✅ Flexible

**Cons:**
- ⚠️ More complex
- ⚠️ Two syncs on login

## Recommended: Option A (Shared Metadata Database)

This is the cleanest and most scalable approach.

