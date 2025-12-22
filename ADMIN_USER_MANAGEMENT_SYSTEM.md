# Admin User Management System

## Overview
This document explains how admin users can manage other users and link them to warehouses/stores.

## User Roles

### Role Types
1. **Admin** (`admin`):
   - Can access admin settings
   - Can add/remove users from warehouses/stores
   - Can create warehouses/stores
   - Can manage store operations
   - Full system access
   - All management capabilities

2. **Employee** (`employee`):
   - Basic user access
   - Can create sales, view products
   - Can work at assigned stores
   - No admin capabilities

## How Users Become Admin

### Method 1: First User (Automatic)
- The **first user** to sign up automatically becomes admin
- This ensures there's always at least one admin

### Method 2: Admin Code (During Signup)
- During signup, users can enter an admin code: `ADMIN2024`
- If the code is correct, they become admin
- **Note**: Change this code in production for security

### Method 3: Existing Admin Promotes User
- An existing admin can change a user's role (future enhancement)
- Or admin can add user to warehouse with "admin" role in relationship

## Admin Settings UI

### Location
- **Navbar**: Settings icon (gear) appears on the right side of header
- **Visibility**: Only visible to admin users
- **Route**: `/admin-settings`

### Features

#### 1. Warehouse Management
- View all warehouses
- For each warehouse, click "Manage Users"
- See list of users with access
- Add users by phone number
- Remove users
- Assign roles (admin or employee)

#### 2. Store Management
- View all stores
- For each store, click "Manage Users"
- See list of users with access
- Add users by phone number
- Remove users
- Assign roles

## Adding Users to Warehouses/Stores

### Process

1. **User Must Sign Up First**
   - Users need to create an account before they can be added
   - They sign up with name, phone, password
   - Default role: `employee`

2. **Admin Adds User**
   - Admin goes to Admin Settings
   - Selects warehouse or store
   - Clicks "Manage Users"
   - Enters user's phone number
   - Selects role (admin or employee)
   - Clicks "Add User"

3. **System Checks**
   - Verifies user exists (by phone number)
   - Checks if relationship already exists
   - Creates `user_warehouses` or `user_stores` entry

### Example Flow

```
Admin → Admin Settings → Warehouse "Main Warehouse" → Manage Users
  → Enter phone: "0123456789"
  → Select role: "admin" or "employee"
  → Add User
  → System finds user by phone
  → Creates user_warehouses relationship
  → User now has access to warehouse
```

## User Invitation Flow

### Current Implementation
**Manual Process**:
1. Admin tells user: "Sign up with your phone number"
2. User signs up
3. Admin adds user to warehouse/store via Admin Settings

### Future Enhancement (Invitation System)
Could add:
1. **Invitation Codes**:
   - Admin generates invitation code
   - Shares code with user
   - User enters code during signup
   - Automatically linked to warehouse/store

2. **Email/SMS Invitations**:
   - Admin enters user's email/phone
   - System sends invitation link
   - User clicks link, signs up
   - Automatically linked

## Access Control

### How It Works

1. **User Logs In**
   ```typescript
   // System checks user_warehouses and user_stores
   const warehouses = await queryDocs('user_warehouses', {
     selector: { user_id: userId, _deleted: { $ne: true } }
   })
   
   const stores = await queryDocs('user_stores', {
     selector: { user_id: userId, _deleted: { $ne: true } }
   })
   ```

2. **User Selects Warehouse/Store**
   - System shows only warehouses/stores user has access to
   - User selects one
   - Sets `current_warehouse` and `current_store`

3. **Access Validation**
   - Before accessing data, system checks relationships
   - Only shows data for accessible warehouses/stores

## Database Structure

### Tables

#### `user_warehouses`
```typescript
{
  id: string
  user_id: string        // Links to users table
  warehouse_id: string   // Links to warehouses table
  role: string | null    // 'admin' or 'employee'
  created_at: string
  updated_at: string
  _deleted: boolean
  _synced: boolean
}
```

#### `user_stores`
```typescript
{
  id: string
  user_id: string        // Links to users table
  store_id: string      // Links to stores table
  role: string | null    // 'admin' or 'employee'
  created_at: string
  updated_at: string
  _deleted: boolean
  _synced: boolean
}
```

#### `users` (updated)
```typescript
{
  id: string
  name: string
  phone: string
  password_hash: string
  role: UserRole         // 'admin' | 'employee'
  created_at: string
  updated_at: string
  synced: boolean
  deleted: boolean
}
```

## Security Considerations

### Admin Code
- Currently hardcoded: `ADMIN2024`
- **Change in production** to a secure code
- Or use environment variable
- Or implement proper invitation system

### Access Control
- Router guard checks `requiresAdmin` meta
- Admin settings only visible to admins
- API endpoints should validate admin role (future)

### User Roles
- User's global role (`admin` or `employee`) is in `users` table
- Relationship-specific roles are in `user_warehouses`/`user_stores`
- Global role takes precedence for system-wide permissions
- Relationship role applies to specific warehouse/store access

## UI Components

### 1. AdminSettingsBtn.vue
- Shows settings icon in navbar
- Only visible to admin users
- Links to `/admin-settings`

### 2. AdminSettingsView.vue
- Main admin panel
- Lists warehouses and stores
- Manages user relationships
- Add/remove users

### 3. ProfileDropdown.vue
- Shows current warehouse name
- User profile menu

## Future Enhancements

1. **User Role Management**
- Admin can change user's global role
- Admin can promote employees to admins

2. **Invitation System**
   - Generate invitation codes
   - Email/SMS invitations
   - Automatic linking on signup

3. **Bulk User Management**
   - Import users from CSV
   - Add multiple users at once

4. **Permission Granularity**
   - Fine-grained permissions per warehouse/store
   - Custom roles

5. **Audit Log**
   - Track who added/removed users
   - Track role changes

## Usage Examples

### Example 1: First User Setup
```
1. User signs up → Automatically becomes admin
2. User creates warehouse → Sets as current_warehouse
3. User creates store → Sets as current_store
4. User adds other users via Admin Settings
```

### Example 2: Adding Employee
```
1. Employee signs up (becomes 'employee' by default)
2. Admin goes to Admin Settings
3. Admin selects warehouse → Manage Users
4. Admin enters employee's phone number
5. Admin selects role: 'employee'
6. Employee now has access to warehouse
```

### Example 3: Multi-Store Scenario
```
Warehouse: "Main Warehouse"
  ├── Store A
  │   ├── User 1 (admin) - has access
  │   └── User 2 (employee) - has access
  └── Store B
      ├── User 2 (employee) - has access (same user, different store)
      └── User 3 (admin) - has access
```

## Code References

- **Admin Check**: `src/composables/useAdminCheck.ts`
- **User Auth**: `src/pouchdb/auth/users.ts`
- **Admin Settings**: `src/views/AdminSettingsView.vue`
- **Admin Button**: `src/components/Layouts/HeaderContent/AdminSettingsBtn.vue`
- **Router Guard**: `src/App.vue` (checks `requiresAdmin` meta)

