/**
 * Permission composable
 * Provides permission checking utilities for components
 */

import { computed } from 'vue'
import type { Permission } from '@/types/permissions'
import { getPermissionsForRole, roleHasPermission } from './permissionConfig'
import self from '@/composables/localStore/useSelf'

/**
 * Main permission composable
 * Use this in components to check permissions
 * 
 * @example
 * ```vue
 * <script setup>
 * const { can, hasPermission, permissions } = usePermissions()
 * 
 * // Check single permission
 * if (can('edit_product')) {
 *   // Show edit button
 * }
 * 
 * // Check multiple permissions (all required)
 * if (hasPermission(['create_product', 'edit_product'])) {
 *   // Show product management UI
 * }
 * </script>
 * ```
 */
export function usePermissions() {
  /**
   * Get current user's role
   */
  const userRole = computed(() => {
    return self.value.current_user?.role || 'employee'
  })

  /**
   * Get all permissions for current user
   */
  const permissions = computed(() => {
    return getPermissionsForRole(userRole.value)
  })

  /**
   * Check if current user has a specific permission
   * 
   * @param permission - Permission to check
   * @returns true if user has permission, false otherwise
   */
  const can = (permission: Permission): boolean => {
    if (!self.value.current_user) return false
    return roleHasPermission(userRole.value, permission)
  }

  /**
   * Check if current user has all specified permissions
   * 
   * @param permissionList - Array of permissions to check
   * @returns true if user has ALL permissions, false otherwise
   */
  const hasPermission = (permissionList: Permission[]): boolean => {
    if (!self.value.current_user) return false
    return permissionList.every(permission => can(permission))
  }

  /**
   * Check if current user has any of the specified permissions
   * 
   * @param permissionList - Array of permissions to check
   * @returns true if user has ANY permission, false otherwise
   */
  const hasAnyPermission = (permissionList: Permission[]): boolean => {
    if (!self.value.current_user) return false
    return permissionList.some(permission => can(permission))
  }

  /**
   * Check if current user is admin
   * Convenience method (same as useIsAdmin but included here for consistency)
   */
  const isAdmin = computed(() => {
    return userRole.value === 'admin'
  })

  return {
    can,
    hasPermission,
    hasAnyPermission,
    permissions,
    userRole,
    isAdmin,
  }
}

/**
 * Check permission outside of component context
 * Useful for router guards and other non-component code
 * 
 * @param permission - Permission to check
 * @returns true if current user has permission, false otherwise
 */
export function checkPermission(permission: Permission): boolean {
  const user = self.value.current_user
  if (!user) return false
  return roleHasPermission(user.role, permission)
}

