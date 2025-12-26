# User-Warehouse Authentication Architecture Analysis

## Problem Statement

Admins are seeing users from different warehouses in their users list, when they should only see:
1. Themselves (as admin)
2. Employees from their own warehouse

## Architecture Overview

### Database Structure

The system uses a **two-tier database architecture**:

1. **Shared Metadata Database** (`commandos-shared` in CouchDB)
   - Contains: `users`, `user_warehouses`, `warehouses`, `stores`, `user_stores`
   - Synced bidirectionally with local PouchDB
   - Purpose: Enable warehouse selection on new devices before warehouse-specific data is available

2. **Warehouse-Specific Databases** (`commandos-{warehouseId}` in CouchDB)
   - Contains: `products`, `orders`, `order_lines`, `products_qty`, etc.
   - Synced per warehouse after warehouse selection

### Authentication Flow

#### Login Flow (New Device)
```
1. User logs in via AuthView
   ↓
2. authenticateUser() checks:
   - First: CouchDB (commandos-shared) for user
   - Fallback: Local PouchDB if CouchDB unavailable
   ↓
3. User authenticated → Set in self.value.current_user
   ↓
4. Redirect to WarehouseSelectionView
   ↓
5. syncMetadataOnce() called (line 202 in WarehouseSelectionView.vue)
   - Syncs ALL metadata from commandos-shared → local PouchDB
   - This includes ALL users from ALL warehouses
   ↓
6. Query user_warehouses to find user's accessible warehouses
   ↓
7. User selects warehouse
   ↓
8. Start warehouse-specific sync
```

#### Signup Flow
```
1. User signs up via AuthView
   ↓
2. createUser() creates user in local PouchDB
   - Role: 'admin' if admin code provided or first user
   - Role: 'employee' otherwise
   ↓
3. User created → Set in self.value.current_user
   ↓
4. Redirect to WarehouseSelectionView
   ↓
5. If admin with no warehouse, create default warehouse
   ↓
6. syncMetadataOnce() syncs to commandos-shared
```

## Root Cause Analysis

### Issue #1: Metadata Sync Brings ALL Users

**Location**: `src/pouchdb/syncMetadata.ts`

The `syncMetadataOnce()` function syncs ALL metadata from `commandos-shared` to local PouchDB:

```typescript
// Line 49-54: Filter only checks table name, not warehouse
const metadataFilter = (doc: any) => {
  const metadataTables = ['users', 'user_warehouses', 'warehouses', 'stores', 'user_stores']
  const { tableName } = doc._id?.includes(':') 
    ? { tableName: doc._id.split(':')[0] }
    : { tableName: null }
  return tableName && metadataTables.includes(tableName)
}
```

**Problem**: This filter allows ALL users from ALL warehouses to sync to local PouchDB. There's no warehouse-level filtering.

**Why This Happens**: 
- The shared metadata database (`commandos-shared`) contains users from ALL warehouses
- When metadata syncs, it brings ALL users to every device
- This is by design to enable multi-device support, but requires proper filtering in queries

### Issue #2: AdminSettingsView Queries ALL Users

**Location**: `src/views/AdminSettingsView.vue` line 581

```typescript
onMounted(async () => {
  const users = await queryDocs('users' as any, {
    selector: { deleted: { $ne: true } }
  })
  allUsers.value = users as any[]
  // ...
})
```

**Problem**: This query fetches ALL users from local PouchDB without filtering by warehouse. Since metadata sync brought all users from all warehouses, the admin sees everyone.

**Expected Behavior**: 
- Admin should only see users from their warehouse
- Filter users by checking `user_warehouses` table where:
  - `warehouse_id` matches admin's warehouse
  - `user_id` is the user to display

## Solution

### Fix #1: Filter Users by Warehouse in AdminSettingsView

**Location**: `src/views/AdminSettingsView.vue`

**Change**: Filter `allUsers` to only include users that belong to the admin's warehouse.

**Implementation**:
1. Get admin's warehouse from `user_warehouses` where `user_id = admin.id` and `role = 'admin'`
2. Get all `user_warehouses` where `warehouse_id = admin's warehouse_id`
3. Filter users to only include those in the `user_warehouses` list
4. Always include the admin themselves

### Fix #2: Create Computed Property for Filtered Users

Create a computed property that filters users based on warehouse membership:

```typescript
const filteredUsers = computed(() => {
  if (!self.value.current_user) return []
  
  // Get admin's warehouse
  const adminWarehouse = adminWarehouse.value
  if (!adminWarehouse) return []
  
  // Get all user-warehouse relationships for this warehouse
  const warehouseUserIds = userWarehouses.value
    .filter(uw => uw.warehouse_id === adminWarehouse.id && !uw._deleted)
    .map(uw => uw.user_id)
  
  // Filter users to only those in this warehouse
  return allUsers.value.filter(user => 
    warehouseUserIds.includes(user.id) || user.id === self.value.current_user?.id
  )
})
```

## Testing Scenarios

### Scenario 1: Admin from Warehouse A logs in
- **Expected**: Should only see users from Warehouse A
- **Current**: Sees users from all warehouses
- **After Fix**: Only sees Warehouse A users

### Scenario 2: Admin from Warehouse A creates employee
- **Expected**: Employee should be assigned to Warehouse A
- **Current**: Employee is created but may appear in other admins' lists
- **After Fix**: Employee only appears in Warehouse A admin's list

### Scenario 3: Admin from Warehouse A signs up on new device
- **Expected**: After metadata sync, should only see Warehouse A users
- **Current**: Sees all users after metadata sync
- **After Fix**: Only sees Warehouse A users

### Scenario 4: Two admins from different warehouses
- **Expected**: Each admin only sees their own warehouse users
- **Current**: Both see all users
- **After Fix**: Each sees only their warehouse users

## Additional Considerations

### Why Metadata Sync Includes All Users

This is **by design** for multi-device support:
- New devices need to sync metadata before knowing which warehouse to use
- Users need to be available for authentication
- `user_warehouses` table provides the filtering mechanism

**The fix is NOT to change metadata sync**, but to **filter queries properly** based on `user_warehouses`.

### Security Implications

- **Current**: Admins can see users from other warehouses (data leak)
- **After Fix**: Admins can only see their own warehouse users (proper isolation)
- **Note**: This is a UI-level filter. Database-level security should also be considered for production.

## Implementation Plan

1. ✅ Analyze architecture (this document)
2. ⏳ Fix `AdminSettingsView.vue` to filter users by warehouse
3. ⏳ Test with multiple warehouses and admins
4. ⏳ Verify metadata sync still works correctly
5. ⏳ Ensure employee creation assigns to correct warehouse

