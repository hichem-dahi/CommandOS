# Permission System Design

## Overview
This document outlines a comprehensive role-based permission system that controls access to views/routes and edit/delete actions based on user roles (admin/employee).

## Architecture

### 1. Permission Types

#### Route-Level Permissions
Control which routes/pages users can access:
- `view_dashboard` - Access dashboard
- `view_products` - View products list
- `view_product_details` - View product details
- `view_sales` - View sales list
- `view_customers` - View customers
- `view_pos` - Access POS system
- `view_settings` - Access settings (admin only)

#### Action-Level Permissions
Control what actions users can perform:
- `create_product` - Create new products
- `edit_product` - Edit existing products
- `delete_product` - Delete products
- `create_sale` - Create new sales
- `edit_sale` - Edit existing sales
- `delete_sale` - Delete sales
- `create_customer` - Create customers
- `edit_customer` - Edit customers
- `delete_customer` - Delete customers
- `manage_users` - Manage users (admin only)
- `manage_warehouses` - Manage warehouses (admin only)
- `manage_settings` - Manage system settings (admin only)

### 2. Role-Permission Mapping

#### Admin Role
- **All permissions granted** (full access)
- Can access all routes
- Can perform all actions (create, edit, delete)
- Can manage users, warehouses, and settings

#### Employee Role
- **Default permissions** (restricted access):
  - ✅ `view_dashboard`
  - ✅ `view_products`
  - ✅ `view_product_details`
  - ✅ `view_sales`
  - ✅ `view_customers`
  - ✅ `view_pos`
  - ✅ `create_sale`
  - ✅ `create_customer`
  - ❌ `create_product` (admin only)
  - ❌ `edit_product` (admin only)
  - ❌ `delete_product` (admin only)
  - ❌ `edit_sale` (admin only)
  - ❌ `delete_sale` (admin only)
  - ❌ `edit_customer` (admin only)
  - ❌ `delete_customer` (admin only)
  - ❌ All management permissions

### 3. Implementation Structure

```
src/
  composables/
    permissions/
      usePermissions.ts          # Main permission composable
      permissionConfig.ts        # Permission definitions and role mappings
      routeGuards.ts            # Route-level permission checks
  types/
    permissions.ts               # Permission type definitions
```

### 4. Permission Checking Methods

#### In Components
```vue
<script setup>
import { usePermissions } from '@/composables/permissions/usePermissions'

const { can, hasPermission } = usePermissions()

// Check if user can edit products
const canEdit = can('edit_product')

// Check if user can delete
const canDelete = can('delete_product')

// Check multiple permissions
const canManage = hasPermission(['create_product', 'edit_product'])
</script>

<template>
  <v-btn v-if="canEdit" @click="edit">Edit</v-btn>
  <v-btn v-if="canDelete" @click="delete">Delete</v-btn>
</template>
```

#### In Router
```typescript
// router/index.ts
{
  path: '/create-product',
  name: 'CreateProductsPage',
  component: CreateProductsPage,
  meta: { 
    requiresAuth: true,
    permission: 'create_product'  // New: permission requirement
  }
}
```

### 5. Permission Configuration

```typescript
// permissionConfig.ts
export const PERMISSIONS = {
  // View permissions
  VIEW_DASHBOARD: 'view_dashboard',
  VIEW_PRODUCTS: 'view_products',
  VIEW_PRODUCT_DETAILS: 'view_product_details',
  VIEW_SALES: 'view_sales',
  VIEW_CUSTOMERS: 'view_customers',
  VIEW_POS: 'view_pos',
  VIEW_SETTINGS: 'view_settings',
  
  // Product permissions
  CREATE_PRODUCT: 'create_product',
  EDIT_PRODUCT: 'edit_product',
  DELETE_PRODUCT: 'delete_product',
  
  // Sales permissions
  CREATE_SALE: 'create_sale',
  EDIT_SALE: 'edit_sale',
  DELETE_SALE: 'delete_sale',
  
  // Customer permissions
  CREATE_CUSTOMER: 'create_customer',
  EDIT_CUSTOMER: 'edit_customer',
  DELETE_CUSTOMER: 'delete_customer',
  
  // Management permissions
  MANAGE_USERS: 'manage_users',
  MANAGE_WAREHOUSES: 'manage_warehouses',
  MANAGE_SETTINGS: 'manage_settings',
} as const

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  admin: [
    // Admins get all permissions
    ...Object.values(PERMISSIONS)
  ],
  employee: [
    // View permissions
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.VIEW_PRODUCT_DETAILS,
    PERMISSIONS.VIEW_SALES,
    PERMISSIONS.VIEW_CUSTOMERS,
    PERMISSIONS.VIEW_POS,
    
    // Action permissions (limited)
    PERMISSIONS.CREATE_SALE,
    PERMISSIONS.CREATE_CUSTOMER,
  ]
}
```

### 6. Route Protection

Update router guard in `App.vue`:
```typescript
router.beforeEach((to, from, next) => {
  // ... existing auth checks ...
  
  // Check route permission
  if (to.meta.permission) {
    const { hasPermission } = usePermissions()
    if (!hasPermission(to.meta.permission as string)) {
      // Redirect to unauthorized or POS page
      next({ name: 'PosPage' })
      return
    }
  }
  
  next()
})
```

### 7. Component-Level Protection

#### Hide/Show UI Elements
```vue
<template>
  <!-- Hide create button if no permission -->
  <v-btn 
    v-if="can('create_product')" 
    @click="createProduct"
  >
    Create Product
  </v-btn>
  
  <!-- Hide edit/delete actions -->
  <v-menu>
    <v-btn icon="mdi-dots-vertical"></v-btn>
    <v-menu-list>
      <v-list-item 
        v-if="can('edit_product')" 
        @click="edit"
      >
        Edit
      </v-list-item>
      <v-list-item 
        v-if="can('delete_product')" 
        @click="delete"
      >
        Delete
      </v-list-item>
    </v-menu-list>
  </v-menu>
</template>
```

#### Disable Actions
```vue
<template>
  <!-- Disable button instead of hiding -->
  <v-btn 
    :disabled="!can('edit_product')"
    @click="edit"
  >
    Edit
  </v-btn>
</template>
```

### 8. Future Enhancements

1. **Granular Permissions**: Allow admins to customize permissions per user
2. **Permission Groups**: Create permission groups (e.g., "Sales Manager", "Cashier")
3. **Warehouse-Level Permissions**: Different permissions per warehouse
4. **Time-Based Permissions**: Permissions that expire or are time-limited
5. **Permission Audit Log**: Track permission changes and usage

## Implementation Steps

1. ✅ Create permission types and constants
2. ✅ Create `usePermissions` composable
3. ✅ Update router with permission meta
4. ✅ Update router guard to check permissions
5. ✅ Update components to use permission checks
6. ✅ Test with admin and employee roles
7. ✅ Update sidebar to show/hide menu items based on permissions

