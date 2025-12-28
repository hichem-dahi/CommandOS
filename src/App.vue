<template>
  <PreLoader />
  <SettingSidebar />
  <router-view />
</template>
<script setup lang="ts">
import { watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { providePouchDB } from './composables/pouchdb/usePouchDB'
import { startSync } from './pouchdb/sync'
import { startMetadataSync } from './pouchdb/syncMetadata'
import { initializeIndexes } from './pouchdb/indexes'
import { useSalesNotifications } from './composables/notifications/useSalesNotifications'

import self, { Subscription } from './composables/localStore/useSelf'
import { checkPermission } from './composables/permissions/usePermissions'
import type { Permission } from './types/permissions'

import SettingSidebar from './components/Layouts/SettingSidebar.vue'
import PreLoader from './components/Layouts/PreLoader.vue'

// Provide PouchDB to all child components
providePouchDB()

// Initialize sales notifications (will start when warehouse is selected)
useSalesNotifications({
  enabled: true,
  showNotifications: true
})

// Initialize PouchDB indexes on app startup
onMounted(async () => {
  try {
    await initializeIndexes()
  } catch (error) {
    console.warn('Failed to initialize indexes:', error)
  }
})

const router = useRouter()

// Watch for user authentication to start metadata sync
// Metadata sync should run continuously to keep user-warehouse relationships in sync
watch(
  () => self.value.current_user,
  async (user) => {
    if (user) {
      // Start metadata sync (users, user_warehouses, warehouses, stores)
      // This runs continuously to keep metadata in sync across devices
      try {
        await startMetadataSync()
      } catch (error) {
        console.warn('Metadata sync initialization failed:', error)
      }
    }
  },
  { immediate: true }
)

// Watch for warehouse selection to start warehouse data sync
// Sync only starts AFTER warehouse is selected (we need warehouse ID for database name)
watch(
  () => self.value.current_warehouse,
  async (warehouse) => {
    if (warehouse && self.value.current_user) {
      // Start warehouse-specific data sync when warehouse is selected
      // Sync will fail gracefully if CouchDB is not available
      try {
        await startSync()
      } catch (error) {
        // Sync errors are handled internally, app continues in offline mode
        console.warn('Warehouse sync initialization failed, continuing in offline mode:', error)
      }
    }
  },
  { immediate: true }
)

// Watch for user authentication
watch(
  () => self.value.current_user,
  async (user) => {
    if (!user) {
      // Redirect to auth if not authenticated
      if (router.currentRoute.value.name !== 'auth' && router.currentRoute.value.name !== 'auth-alt') {
        router.push({ name: 'auth' })
      }
    }
  },
  { immediate: true }
)

// Check authentication and warehouse selection on route changes
router.beforeEach((to, from, next) => {
  const isAuthenticated = !!self.value.current_user
  const hasWarehouse = !!self.value.current_warehouse
  const isAuthRoute = to.name === 'auth' || to.name === 'auth-alt'
  const isWarehouseSelectionRoute = to.name === 'WarehouseSelection'
  const requiresWarehouse = to.meta.requiresWarehouse !== false // Default to true unless explicitly false
  const requiresAdmin = to.meta.requiresAdmin === true
  const isAdmin = self.value.current_user?.role === 'admin'

  if (!isAuthenticated && !isAuthRoute) {
    // Redirect to auth if not authenticated
    next({ name: 'auth' })
  } else if (isAuthenticated && isAuthRoute) {
    // Redirect to warehouse selection if already authenticated
    next({ name: 'WarehouseSelection' })
  } else if (isAuthenticated && !hasWarehouse && !isWarehouseSelectionRoute && requiresWarehouse) {
    // Redirect to warehouse selection if authenticated but no warehouse selected
    next({ name: 'WarehouseSelection' })
  } else if (isAuthenticated && hasWarehouse && isWarehouseSelectionRoute) {
    // Redirect to POS if warehouse already selected
    next({ name: 'PosPage' })
  } else if (requiresAdmin && !isAdmin) {
    // Redirect if admin access required but user is not admin
    next({ name: 'PosPage' })
  } else if (to.meta.permission) {
    // Check route permission
    const hasPermission = checkPermission(to.meta.permission as Permission)
    if (!hasPermission) {
      // Redirect to POS if user doesn't have permission
      console.warn(`User does not have permission: ${to.meta.permission}`)
      next({ name: 'PosPage' })
      return
    }
  }
  
  next()
})
</script>
