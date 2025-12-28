/**
 * Permission system types
 */

/**
 * User role type - matches UserRole from users.ts
 * Defined here to avoid module resolution issues
 */
export type UserRole = 'admin' | 'employee'

/**
 * View permissions - control access to routes/pages
 */
export type ViewPermission =
  | 'view_dashboard'
  | 'view_products'
  | 'view_product_details'
  | 'view_sales'
  | 'view_customers'
  | 'view_pos'
  | 'view_settings'

/**
 * Action permissions - control what users can do
 */
export type ActionPermission =
  | 'create_product'
  | 'edit_product'
  | 'delete_product'
  | 'create_sale'
  | 'edit_sale'
  | 'delete_sale'
  | 'create_customer'
  | 'edit_customer'
  | 'delete_customer'
  | 'manage_users'
  | 'manage_warehouses'
  | 'manage_settings'

/**
 * All permissions combined
 */
export type Permission = ViewPermission | ActionPermission

/**
 * Permission configuration for roles
 */
export type RolePermissionMap = Record<UserRole, Permission[]>

