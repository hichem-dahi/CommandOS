# User-Warehouse Filtering Fix Summary

## Problem Fixed

Admins were seeing users from all warehouses in their users list, when they should only see:
1. Themselves (as admin)
2. Employees from their own warehouse

## Root Cause

1. **Metadata Sync**: The `syncMetadataOnce()` function syncs ALL users from `commandos-shared` database to local PouchDB. This is by design for multi-device support, but requires proper filtering in queries.

2. **No Filtering in AdminSettingsView**: The component was querying ALL users without filtering by warehouse:
   ```typescript
   const users = await queryDocs('users' as any, {
     selector: { deleted: { $ne: true } }
   })
   ```

## Solution Implemented

### File: `src/views/AdminSettingsView.vue`

**Added**: A computed property `filteredUsers` that filters users based on warehouse membership:

```typescript
// Filter users to only show users from admin's warehouse
const filteredUsers = computed(() => {
  if (!self.value.current_user) return []
  
  // Get admin's warehouse
  const adminWh = adminWarehouse.value
  if (!adminWh) return []
  
  // Get all user-warehouse relationships for this warehouse
  const warehouseUserIds = userWarehouses.value
    .filter(uw => uw.warehouse_id === adminWh.id && !uw._deleted)
    .map(uw => uw.user_id)
  
  // Filter users to only those in this warehouse (always include admin)
  return allUsers.value.filter(user => 
    warehouseUserIds.includes(user.id) || user.id === self.value.current_user?.id
  )
})
```

**Changed**: The template now uses `filteredUsers` instead of `allUsers`:

```vue
<tr v-for="user in filteredUsers" :key="user.id">
  <!-- ... -->
</tr>
```

## How It Works

1. **Get Admin's Warehouse**: Uses the existing `adminWarehouse` computed property to find the warehouse where the current user is an admin.

2. **Get Warehouse Users**: Queries `user_warehouses` to find all users assigned to the admin's warehouse.

3. **Filter Users**: Filters `allUsers` to only include:
   - Users whose `user_id` appears in the warehouse's `user_warehouses` relationships
   - The admin themselves (always included)

## Testing Scenarios

### ✅ Scenario 1: Admin from Warehouse A
- **Before**: Sees users from all warehouses
- **After**: Only sees users from Warehouse A

### ✅ Scenario 2: Two Admins from Different Warehouses
- **Before**: Both see all users
- **After**: Each sees only their warehouse users

### ✅ Scenario 3: Admin Creates Employee
- **Before**: Employee appears in all admins' lists
- **After**: Employee only appears in their warehouse admin's list

### ✅ Scenario 4: New Device Login
- **Before**: After metadata sync, sees all users
- **After**: After metadata sync, only sees warehouse users

## Notes

- **Metadata Sync Unchanged**: The fix does NOT change how metadata syncs. All users still sync to local PouchDB (required for multi-device support). The filtering happens at the query/display level.

- **Security**: This is a UI-level filter. For production, consider adding database-level security to prevent unauthorized access.

- **Performance**: The filtering is done via a computed property, so it's reactive and efficient. It will automatically update when `allUsers`, `userWarehouses`, or `adminWarehouse` change.

## Files Modified

1. `src/views/AdminSettingsView.vue`
   - Added `filteredUsers` computed property
   - Changed template to use `filteredUsers` instead of `allUsers`

## Related Files (Not Modified)

- `src/pouchdb/syncMetadata.ts` - Metadata sync logic (unchanged, working as designed)
- `src/pouchdb/auth/users.ts` - User authentication (unchanged)
- `src/views/WarehouseSelectionView.vue` - Warehouse selection (unchanged)

