# Warehouse Selection Architecture

## The Problem

With one database per warehouse, we need to know which warehouses a user can access **before** we can sync to any warehouse database. This creates a "chicken and egg" problem.

## The Solution: Two-Tier Database Architecture

### Tier 1: Local PouchDB (Shared Metadata)
**Database**: `commandos-local` (single database, all users)

**Stores**:
- `users` - User accounts
- `user_warehouses` - User-warehouse relationships (CRITICAL!)
- `warehouses` - Warehouse metadata (name, address, etc.)
- `stores` - Store metadata
- `user_stores` - User-store relationships

**Purpose**: 
- Accessible to ALL users before warehouse selection
- Contains the "map" of which users can access which warehouses
- Never synced to CouchDB (stays local only, or syncs to a special "shared" database)

### Tier 2: Warehouse Databases (Business Data)
**Database**: `commandos-{warehouseId}` (one per warehouse)

**Stores**:
- `products` - Products for this warehouse
- `orders` - Orders/sales
- `order_lines` - Order line items
- `products_qty` - Inventory quantities
- `stock_movements` - Stock changes
- `individuals` - Customers
- `organizations` - B2B clients
- etc.

**Purpose**:
- Contains actual business data
- Synced per warehouse
- Isolated per warehouse

## Login Flow

```
1. User logs in
   ↓
2. Authenticate user (check users table in LOCAL PouchDB)
   ↓
3. Query LOCAL PouchDB for user_warehouses where user_id = current_user.id
   ↓
4. If user has warehouses:
   → Show warehouse selection screen
   → User selects warehouse
   → Set current_warehouse
   → Query LOCAL PouchDB for stores in that warehouse
   → User selects store
   → Set current_store
   → Start sync to commandos-{warehouseId}
   ↓
5. If user has NO warehouses:
   → Show "No warehouse access" message
   → Prompt to contact admin
   OR
   → Allow user to create warehouse (if first user/admin)
```

## Implementation Steps

1. **Ensure user_warehouses and warehouses are in LOCAL PouchDB**
   - These should NOT sync to warehouse databases
   - They stay in local PouchDB only

2. **Create Warehouse Selection View**
   - Show after successful login
   - List warehouses user has access to
   - Allow warehouse selection

3. **Update Sync Logic**
   - Only start sync AFTER warehouse is selected
   - Sync to `commandos-{warehouseId}`

4. **Update Router Guards**
   - Check if warehouse is selected
   - Redirect to warehouse selection if not

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│              LOCAL PouchDB (commandos-local)            │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   users    │  │user_warehouses│  │  warehouses  │   │
│  │             │  │              │  │              │   │
│  │ - id        │  │ - user_id    │  │ - id         │   │
│  │ - name      │  │ - warehouse_ │  │ - name       │   │
│  │ - phone     │  │   id         │  │ - address    │   │
│  │ - password  │  │ - role       │  │ - phone      │   │
│  └─────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│  NEVER synced to CouchDB (or syncs to special "shared") │
└─────────────────────────────────────────────────────────┘
                          ↓
                    User selects warehouse
                          ↓
┌─────────────────────────────────────────────────────────┐
│        Warehouse Database (commandos-{warehouseId})      │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  products  │  │    orders    │  │products_qty  │   │
│  │            │  │              │  │              │   │
│  │ - id       │  │ - id         │  │ - product_id │   │
│  │ - name     │  │ - date       │  │ - qty        │   │
│  │ - price    │  │ - total      │  │ - store_id   │   │
│  │ - warehouse│  │ - store_id   │  │              │   │
│  │   _id      │  │              │  │              │   │
│  └────────────┘  └──────────────┘  └──────────────┘   │
│                                                          │
│  Synced bidirectionally with CouchDB                    │
└─────────────────────────────────────────────────────────┘
```

## Key Points

1. **user_warehouses MUST be in LOCAL PouchDB** - This is how we know which warehouses a user can access
2. **warehouses metadata MUST be in LOCAL PouchDB** - So we can show warehouse names in selection screen
3. **Sync only starts AFTER warehouse selection** - We need warehouse ID to know which database to sync to
4. **Local PouchDB can optionally sync to a "shared" CouchDB database** - For multi-device access to user-warehouse relationships

