# User-Warehouse-Store Relationship Implementation

## Current State

**Problem**: Currently, there's no database-level relationship linking users to warehouses/stores. The system only stores `current_warehouse` and `current_store` in localStorage, which:
- Doesn't enforce access control
- Doesn't support multiple users accessing the same warehouse
- Doesn't persist user-warehouse-store relationships
- Doesn't allow role-based permissions

## Solution: Junction Tables

We need to create two junction tables to establish many-to-many relationships:

### 1. `user_warehouses` Table
Links users to warehouses they can access.

**Purpose**: 
- Define which users can access which warehouses
- Support multiple users accessing the same warehouse
- Enable role-based permissions at warehouse level

**Fields**:
- `id`: Primary key
- `user_id`: Foreign key to users table
- `warehouse_id`: Foreign key to warehouses table
- `role`: Optional role/permission level (e.g., "admin", "manager", "employee")
- `created_at`: When the relationship was created
- `updated_at`: Last update timestamp
- `_deleted`: Soft delete flag
- `_synced`: Sync status

### 2. `user_stores` Table
Links users to specific stores they can access.

**Purpose**:
- Define which users can access which stores
- Support multiple users working at the same store
- Enable store-level permissions
- Allow users to work at multiple stores

**Fields**:
- `id`: Primary key
- `user_id`: Foreign key to users table
- `store_id`: Foreign key to stores table
- `role`: Optional role/permission level
- `created_at`: When the relationship was created
- `updated_at`: Last update timestamp
- `_deleted`: Soft delete flag
- `_synced`: Sync status

## Relationship Logic

### Option 1: Store-Level Access (Recommended)
```
User → user_stores → Store → Warehouse
```
- Users are directly linked to stores
- Access to warehouse is implicit (via store's warehouse_id)
- More granular control
- Users can work at multiple stores

### Option 2: Warehouse-Level Access
```
User → user_warehouses → Warehouse → Stores
```
- Users are linked to warehouses
- Access to all stores in that warehouse
- Simpler but less granular
- Good for warehouse managers

### Option 3: Both (Hybrid)
```
User → user_warehouses (warehouse-level access)
User → user_stores (store-level access)
```
- Most flexible
- Can grant warehouse-wide access OR store-specific access
- More complex to manage

## Implementation Flow

### 1. When User Logs In
```typescript
// Query user_warehouses to get accessible warehouses
const userWarehouses = await queryDocs('user_warehouses', {
  selector: {
    user_id: currentUser.id,
    _deleted: { $ne: true }
  }
})

// Query user_stores to get accessible stores
const userStores = await queryDocs('user_stores', {
  selector: {
    user_id: currentUser.id,
    _deleted: { $ne: true }
  }
})

// Show selection UI for warehouses/stores
```

### 2. When User Selects Warehouse
```typescript
// Check if user has access
const hasAccess = userWarehouses.some(
  uw => uw.warehouse_id === selectedWarehouse.id
)

if (hasAccess) {
  self.value.current_warehouse = selectedWarehouse
  
  // Get stores for this warehouse that user can access
  const accessibleStores = userStores.filter(
    us => stores.find(s => s.id === us.store_id)?.warehouse_id === selectedWarehouse.id
  )
}
```

### 3. When User Selects Store
```typescript
// Check if user has access
const hasAccess = userStores.some(
  us => us.store_id === selectedStore.id
)

if (hasAccess) {
  self.value.current_store = selectedStore
}
```

## Access Control Logic

### Checking Warehouse Access
```typescript
async function canUserAccessWarehouse(userId: string, warehouseId: string): Promise<boolean> {
  const relationships = await queryDocs('user_warehouses', {
    selector: {
      user_id: userId,
      warehouse_id: warehouseId,
      _deleted: { $ne: true }
    }
  })
  return relationships.length > 0
}
```

### Checking Store Access
```typescript
async function canUserAccessStore(userId: string, storeId: string): Promise<boolean> {
  // Option 1: Direct store access
  const directAccess = await queryDocs('user_stores', {
    selector: {
      user_id: userId,
      store_id: storeId,
      _deleted: { $ne: true }
    }
  })
  
  if (directAccess.length > 0) return true
  
  // Option 2: Warehouse-level access (if store belongs to accessible warehouse)
  const store = await getDoc('stores', storeId)
  if (store) {
    return canUserAccessWarehouse(userId, store.warehouse_id)
  }
  
  return false
}
```

## Creating Relationships

### Add User to Warehouse
```typescript
async function addUserToWarehouse(userId: string, warehouseId: string, role?: string) {
  await upsertDocs('user_warehouses', [{
    user_id: userId,
    warehouse_id: warehouseId,
    role: role || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _synced: false,
    _deleted: false
  }])
}
```

### Add User to Store
```typescript
async function addUserToStore(userId: string, storeId: string, role?: string) {
  await upsertDocs('user_stores', [{
    user_id: userId,
    store_id: storeId,
    role: role || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _synced: false,
    _deleted: false
  }])
}
```

## UI Flow

### 1. Warehouse Selection Screen
```
After login → Show list of warehouses user can access
  → User selects warehouse
  → Show stores in that warehouse that user can access
  → User selects store
  → Set current_warehouse and current_store
  → Navigate to dashboard
```

### 2. Store Selection (if user has multiple stores)
```
Header dropdown → Show accessible stores
  → User switches store
  → Update current_store
  → Refresh data for new store
```

## Migration Path

### For Existing Users
1. If user has `current_warehouse` in localStorage:
   - Create `user_warehouses` entry
   - Create `user_stores` entry for `current_store`
2. If no warehouse selected:
   - Prompt user to create/select warehouse
   - Create relationships

### For New Users
1. User creates warehouse → Auto-create `user_warehouses` with "owner" role
2. User creates store → Auto-create `user_stores` with "manager" role
3. User can invite others → Create relationships for other users

## Benefits

1. **Multi-User Support**: Multiple users can access same warehouse/stores
2. **Access Control**: Enforce who can access what
3. **Role-Based Permissions**: Different roles for different access levels
4. **Audit Trail**: Track when users were added/removed
5. **Scalability**: Easy to add/remove users from warehouses/stores
6. **Data Isolation**: Users only see data they have access to

## Next Steps

1. ✅ Add `user_warehouses` and `user_stores` tables to database types
2. ⏳ Create query functions for managing relationships
3. ⏳ Create UI for warehouse/store selection
4. ⏳ Create UI for managing user access (admin panel)
5. ⏳ Update access control checks throughout the app
6. ⏳ Create migration script for existing users

