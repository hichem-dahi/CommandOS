# Permission System Usage Guide

## Overview
The permission system controls access to routes and actions based on user roles (admin/employee).

## Basic Usage

### In Components

```vue
<script setup lang="ts">
import { usePermissions } from '@/composables/permissions/usePermissions'
import { PERMISSIONS } from '@/composables/permissions/permissionConfig'

const { can, hasPermission, isAdmin } = usePermissions()

// Check single permission
const canEdit = can(PERMISSIONS.EDIT_PRODUCT)
const canDelete = can(PERMISSIONS.DELETE_PRODUCT)

// Check multiple permissions (all required)
const canManageProducts = hasPermission([
  PERMISSIONS.CREATE_PRODUCT,
  PERMISSIONS.EDIT_PRODUCT
])
</script>

<template>
  <!-- Hide/show buttons based on permissions -->
  <v-btn v-if="can(PERMISSIONS.CREATE_PRODUCT)" @click="create">
    Create Product
  </v-btn>
  
  <v-btn 
    v-if="canEdit" 
    @click="edit"
  >
    Edit
  </v-btn>
  
  <v-btn 
    v-if="canDelete" 
    @click="delete"
    color="error"
  >
    Delete
  </v-btn>
  
  <!-- Or disable instead of hiding -->
  <v-btn 
    :disabled="!can(PERMISSIONS.EDIT_PRODUCT)"
    @click="edit"
  >
    Edit
  </v-btn>
</template>
```

### In Router Guards

Permissions are automatically checked in the router guard (`App.vue`). Routes with `meta.permission` will be protected.

```typescript
// router/index.ts
{
  path: '/create-product',
  name: 'CreateProductsPage',
  component: CreateProductsPage,
  meta: { 
    requiresAuth: true,
    permission: PERMISSIONS.CREATE_PRODUCT 
  }
}
```

### Available Permissions

#### View Permissions
- `VIEW_DASHBOARD` - Access dashboard
- `VIEW_PRODUCTS` - View products list
- `VIEW_PRODUCT_DETAILS` - View product details
- `VIEW_SALES` - View sales list
- `VIEW_CUSTOMERS` - View customers
- `VIEW_POS` - Access POS system
- `VIEW_SETTINGS` - Access settings

#### Action Permissions
- `CREATE_PRODUCT` - Create new products
- `EDIT_PRODUCT` - Edit existing products
- `DELETE_PRODUCT` - Delete products
- `CREATE_SALE` - Create new sales
- `EDIT_SALE` - Edit existing sales
- `DELETE_SALE` - Delete sales
- `CREATE_CUSTOMER` - Create customers
- `EDIT_CUSTOMER` - Edit customers
- `DELETE_CUSTOMER` - Delete customers
- `MANAGE_USERS` - Manage users
- `MANAGE_WAREHOUSES` - Manage warehouses
- `MANAGE_SETTINGS` - Manage system settings

## Role Permissions

### Admin
- ✅ All permissions granted (full access)

### Employee
- ✅ View permissions (dashboard, products, sales, customers, POS)
- ✅ Create sales
- ✅ Create customers
- ❌ Product management (create/edit/delete)
- ❌ Sales editing/deleting
- ❌ Customer editing/deleting
- ❌ Management permissions

## Examples

### Example 1: Product List with Edit/Delete Actions

```vue
<template>
  <div>
    <v-btn 
      v-if="can(PERMISSIONS.CREATE_PRODUCT)"
      @click="createProduct"
    >
      Create Product
    </v-btn>
    
    <v-data-table :items="products">
      <template #item.actions="{ item }">
        <v-btn 
          v-if="can(PERMISSIONS.EDIT_PRODUCT)"
          icon="mdi-pencil"
          @click="editProduct(item)"
        />
        <v-btn 
          v-if="can(PERMISSIONS.DELETE_PRODUCT)"
          icon="mdi-delete"
          color="error"
          @click="deleteProduct(item)"
        />
      </template>
    </v-data-table>
  </div>
</template>

<script setup lang="ts">
import { usePermissions } from '@/composables/permissions/usePermissions'
import { PERMISSIONS } from '@/composables/permissions/permissionConfig'

const { can } = usePermissions()
</script>
```

### Example 2: Conditional Menu Items

```vue
<template>
  <v-list>
    <v-list-item 
      v-if="can(PERMISSIONS.VIEW_DASHBOARD)"
      to="/dashboard"
    >
      Dashboard
    </v-list-item>
    
    <v-list-item 
      v-if="can(PERMISSIONS.VIEW_PRODUCTS)"
      to="/product-list"
    >
      Products
    </v-list-item>
    
    <v-list-item 
      v-if="can(PERMISSIONS.VIEW_SETTINGS)"
      to="/admin-settings"
    >
      Settings
    </v-list-item>
  </v-list>
</template>
```

### Example 3: Check Multiple Permissions

```vue
<script setup lang="ts">
import { usePermissions } from '@/composables/permissions/usePermissions'
import { PERMISSIONS } from '@/composables/permissions/permissionConfig'

const { hasPermission } = usePermissions()

// Show product management section only if user can create AND edit
const showProductManagement = hasPermission([
  PERMISSIONS.CREATE_PRODUCT,
  PERMISSIONS.EDIT_PRODUCT
])
</script>

<template>
  <div v-if="showProductManagement">
    <h2>Product Management</h2>
    <!-- Product management UI -->
  </div>
</template>
```

## Customizing Permissions

To modify permissions for a role, edit `src/composables/permissions/permissionConfig.ts`:

```typescript
export const ROLE_PERMISSIONS: RolePermissionMap = {
  employee: [
    // Add or remove permissions here
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_PRODUCTS,
    // ... etc
  ],
}
```

## Best Practices

1. **Always check permissions before showing actions** - Don't rely on hiding routes alone
2. **Use permission constants** - Import from `PERMISSIONS` instead of hardcoding strings
3. **Check permissions in API calls too** - Don't just rely on UI checks
4. **Provide user feedback** - If a user tries to access something they can't, show a clear message
5. **Test with both roles** - Make sure admin and employee see appropriate UI

