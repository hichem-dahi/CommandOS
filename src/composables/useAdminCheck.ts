import { computed } from 'vue'
import self from './localStore/useSelf'

/**
 * Check if current user is an admin
 */
export function useIsAdmin() {
  return computed(() => {
    return self.value.current_user?.role === 'admin'
  })
}

/**
 * Check if user can access warehouse
 */
export async function canUserAccessWarehouse(userId: string, warehouseId: string): Promise<boolean> {
  const { queryDocs } = await import('@/pouchdb/queries')
  const relationships = await queryDocs('user_warehouses', {
    selector: {
      user_id: userId,
      warehouse_id: warehouseId,
      _deleted: { $ne: true }
    }
  })
  return relationships.length > 0
}

/**
 * Check if user can access store
 * Users with warehouse access automatically have access to all stores in that warehouse
 * Stores are just location markers for sales tracking
 */
export async function canUserAccessStore(userId: string, storeId: string): Promise<boolean> {
  const { getDoc } = await import('@/pouchdb/queries')
  
  // Get the store to find its warehouse
  const store = await getDoc('stores', storeId)
  if (!store) return false
  
  // Check warehouse-level access (users with warehouse access can access all stores)
  return canUserAccessWarehouse(userId, store.warehouse_id)
}

