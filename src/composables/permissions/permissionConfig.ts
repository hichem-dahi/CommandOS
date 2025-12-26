/**
 * Permission configuration
 * Defines all permissions and their mapping to roles
 */

import type { Permission, RolePermissionMap, UserRole } from '@/types/permissions'

/**
 * All available permissions
 */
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

/**
 * Role-based permission mapping
 * Defines which permissions each role has
 */
export const ROLE_PERMISSIONS: RolePermissionMap = {
  admin: [
    // Admins get ALL permissions
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.VIEW_PRODUCT_DETAILS,
    PERMISSIONS.VIEW_SALES,
    PERMISSIONS.VIEW_CUSTOMERS,
    PERMISSIONS.VIEW_POS,
    PERMISSIONS.VIEW_SETTINGS,
    PERMISSIONS.CREATE_PRODUCT,
    PERMISSIONS.EDIT_PRODUCT,
    PERMISSIONS.DELETE_PRODUCT,
    PERMISSIONS.CREATE_SALE,
    PERMISSIONS.EDIT_SALE,
    PERMISSIONS.DELETE_SALE,
    PERMISSIONS.CREATE_CUSTOMER,
    PERMISSIONS.EDIT_CUSTOMER,
    PERMISSIONS.DELETE_CUSTOMER,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.MANAGE_WAREHOUSES,
    PERMISSIONS.MANAGE_SETTINGS,
  ],
  employee: [
    // Employees have limited permissions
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
    
    // No product management
    // No sales editing/deleting
    // No customer editing/deleting
    // No management permissions
  ],
}

/**
 * Get permissions for a role
 */
export function getPermissionsForRole(role: UserRole): Permission[] {
  return ROLE_PERMISSIONS[role] || []
}

/**
 * Check if a role has a specific permission
 */
export function roleHasPermission(role: UserRole, permission: Permission): boolean {
  const rolePermissions = getPermissionsForRole(role)
  return rolePermissions.includes(permission)
}

