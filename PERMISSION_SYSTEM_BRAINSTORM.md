# Permission System - Brainstorming Session

## Current State Analysis

### What We Have
- **User Roles**: `admin` and `employee` (stored in `users` table)
- **Basic Admin Check**: `useIsAdmin()` composable exists
- **Router Guard**: Checks `requiresAdmin` meta field
- **Some UI Checks**: Sidebar shows/hides Settings based on admin role

### What We Need
- **Granular Permissions**: Control access to specific views/routes
- **Action Permissions**: Control edit/delete/create actions
- **Role-Based Access**: Different permissions for admin vs employee
- **Component-Level Control**: Show/hide buttons based on permissions

## Design Questions & Options

### 1. Permission Structure

#### Option A: Simple Role-Based (Current Approach)
```
Admin → All permissions
Employee → Limited permissions (view only, create sales/customers)
```
**Pros**: Simple, easy to understand
**Cons**: Not flexible, can't customize per user

#### Option B: Permission-Based System
```
Define specific permissions (e.g., "edit_product", "delete_sale")
Map permissions to roles
Check permissions in components/routes
```
**Pros**: Flexible, scalable, can add more roles later
**Cons**: More complex, requires more setup

#### Option C: Hybrid (Recommended)
```
Start with role-based mapping
Define permissions as constants
Map roles to permission sets
Easy to extend to user-level permissions later
```
**Pros**: Best of both worlds, future-proof
**Cons**: Slightly more initial setup

### 2. Permission Categories

#### View Permissions (Route Access)
- `view_dashboard` - Can access dashboard
- `view_products` - Can view products list
- `view_product_details` - Can view product details
- `view_sales` - Can view sales list
- `view_customers` - Can view customers
- `view_pos` - Can access POS
- `view_settings` - Can access admin settings

#### Action Permissions (What Users Can Do)
- `create_product` - Create new products
- `edit_product` - Edit existing products
- `delete_product` - Delete products
- `create_sale` - Create new sales
- `edit_sale` - Edit existing sales
- `delete_sale` - Delete sales
- `create_customer` - Create customers
- `edit_customer` - Edit customers
- `delete_customer` - Delete customers
- `manage_users` - Manage users
- `manage_warehouses` - Manage warehouses
- `manage_settings` - Manage system settings

### 3. Role-Permission Mapping

#### Admin Role
**Should have**: ALL permissions
- Full access to all views
- Can create, edit, delete everything
- Can manage users, warehouses, settings

#### Employee Role
**What should employees be able to do?**

**Option 1: Very Restricted**
- ✅ View products, sales, customers, dashboard, POS
- ✅ Create sales (they need to make sales!)
- ✅ Create customers (for new customers at POS)
- ❌ No product management
- ❌ No sales editing/deleting
- ❌ No customer editing/deleting

**Option 2: Moderate Access**
- Everything from Option 1, PLUS:
- ✅ Edit sales (their own sales?)
- ✅ Edit customers (basic info?)

**Option 3: Flexible by Feature**
- View everything
- Create sales and customers
- Edit/delete only their own records?
- No product management
- No admin functions

**Recommendation**: Start with Option 1 (very restricted), can expand later

### 4. Implementation Approach

#### Where to Check Permissions?

**A. Route Level (Router Guard)**
```typescript
// router/index.ts
{
  path: '/create-product',
  meta: { 
    requiresAuth: true,
    permission: 'create_product'  // New
  }
}
```
- ✅ Prevents unauthorized route access
- ✅ Redirects if no permission
- ❌ Doesn't hide UI elements

**B. Component Level**
```vue
<template>
  <v-btn v-if="can('create_product')">Create</v-btn>
  <v-btn v-if="can('edit_product')">Edit</v-btn>
  <v-btn v-if="can('delete_product')">Delete</v-btn>
</template>
```
- ✅ Hides buttons user can't use
- ✅ Better UX (no confusing disabled buttons)
- ❌ Need to check in every component

**C. Both (Recommended)**
- Route level: Prevent navigation
- Component level: Hide/show UI elements
- Best security + best UX

### 5. Permission Checking Methods

#### Option A: Composable Function
```typescript
const { can, hasPermission } = usePermissions()
if (can('edit_product')) { ... }
```
**Pros**: Reactive, easy to use in components
**Cons**: Only works in setup context

#### Option B: Utility Function
```typescript
import { checkPermission } from '@/composables/permissions'
if (checkPermission('edit_product')) { ... }
```
**Pros**: Works anywhere (router guards, utils)
**Cons**: Not reactive

#### Option C: Both (Recommended)
- Composable for components
- Utility for router guards and non-reactive code

### 6. UI/UX Considerations

#### Show vs Hide vs Disable

**Show/Hide (Recommended)**
```vue
<v-btn v-if="can('edit_product')">Edit</v-btn>
```
- ✅ Cleaner UI
- ✅ No confusion about why button is disabled
- ❌ User might not know feature exists

**Disable**
```vue
<v-btn :disabled="!can('edit_product')">Edit</v-btn>
```
- ✅ User knows feature exists
- ❌ Can be confusing why it's disabled
- ❌ Clutters UI

**Recommendation**: Hide for actions (edit/delete), show but disable for navigation items

#### Error Messages
- If user tries to access route without permission → Redirect to POS
- If user tries action without permission → Show toast/alert?
- Should we show "You don't have permission" message?

### 7. Storage & Configuration

#### Where to Store Permission Config?

**Option A: TypeScript Constants**
```typescript
// permissionConfig.ts
export const ROLE_PERMISSIONS = {
  admin: [...],
  employee: [...]
}
```
- ✅ Type-safe
- ✅ Easy to version control
- ✅ No database needed
- ❌ Requires code change to modify

**Option B: Database Table**
```sql
permissions (id, name, description)
role_permissions (role_id, permission_id)
```
- ✅ Can be modified without code change
- ✅ Can assign custom permissions per user
- ❌ More complex
- ❌ Requires migration

**Recommendation**: Start with Option A (constants), migrate to Option B later if needed

### 8. Specific Scenarios to Consider

#### Scenario 1: Employee at POS
- Can they create sales? ✅ (must have)
- Can they edit sales? ❓ (probably not, or only their own?)
- Can they delete sales? ❌ (definitely not)
- Can they view products? ✅ (must have)
- Can they edit products? ❌ (definitely not)

#### Scenario 2: Employee viewing Sales List
- Can they see all sales? ✅ (probably yes)
- Can they edit any sale? ❌ (probably not)
- Can they delete sales? ❌ (definitely not)
- Can they see sale details? ✅ (probably yes)

#### Scenario 3: Employee viewing Products
- Can they see all products? ✅ (yes)
- Can they see product details? ✅ (yes)
- Can they create products? ❌ (no)
- Can they edit products? ❌ (no)
- Can they delete products? ❌ (no)

#### Scenario 4: Navigation Menu
- Should menu items be hidden or shown but disabled?
- Recommendation: Hide items user can't access

### 9. Future Considerations

#### Potential Enhancements
1. **User-Level Permissions**: Override role permissions for specific users
2. **Permission Groups**: Create custom permission sets (e.g., "Sales Manager", "Cashier")
3. **Warehouse-Level Permissions**: Different permissions per warehouse
4. **Time-Based Permissions**: Permissions that expire
5. **Audit Log**: Track permission changes and usage

#### Migration Path
- Start simple (role-based)
- Add granular permissions
- Eventually move to database if needed
- Keep backward compatible

## Recommended Approach

### Phase 1: Basic Implementation
1. ✅ Define permission constants
2. ✅ Create role-permission mapping
3. ✅ Create `usePermissions` composable
4. ✅ Update router with permission meta
5. ✅ Update router guard to check permissions
6. ✅ Update key components (ProductsList, SalesList, etc.)

### Phase 2: UI Updates
1. Update all components to use permission checks
2. Hide/show buttons based on permissions
3. Update navigation menu
4. Add permission checks to forms

### Phase 3: Testing & Refinement
1. Test with admin user
2. Test with employee user
3. Verify all routes are protected
4. Verify UI elements are properly hidden/shown
5. Get user feedback

## Questions to Answer

1. **Should employees be able to edit their own sales?** (Recommendation: No, keep it simple)
2. **Should we show error messages when permission denied?** (Recommendation: Yes, but simple)
3. **Should permissions be stored in database eventually?** (Recommendation: Yes, but not now)
4. **Should we have warehouse-level permissions?** (Recommendation: Future enhancement)
5. **What happens if user loses permission while using app?** (Recommendation: Redirect on next route change)

## Next Steps

1. **Review this brainstorming document**
2. **Decide on permission structure** (recommend hybrid approach)
3. **Decide on employee permissions** (recommend very restricted)
4. **Decide on UI approach** (recommend hide for actions)
5. **Create implementation plan**
6. **Implement step by step**

