<template>
  <div class="d-flex justify-center align-center" style="height: 100vh; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
    <div
      class="inner text-center pa-12"
      :class="{ 'w-50': $vuetify.display.lgAndUp, 'w-100': !$vuetify.display.lgAndUp }"
    >
      <div class="w-100 text-center py-12">
        <img class="mx-auto mb-4" src="/logo-aes-cropped.png" height="60" alt="logo" />
      </div>
      
      <v-card class="py-8 px-6 text-center mx-auto ma-4" elevation="8" max-width="600" width="100%">
        <h4 class="mb-4">Select Warehouse</h4>
        <p class="text-muted mb-6">Please select a warehouse to continue</p>

        <div v-if="isLoading" class="text-center py-8">
          <v-progress-circular indeterminate color="primary"></v-progress-circular>
          <p class="mt-4">Loading warehouses...</p>
        </div>

        <div v-else-if="accessibleWarehouses.length === 0 && !isLoading" class="text-center py-8">
<<<<<<< Updated upstream
          <v-icon size="64" color="warning" class="mb-4">mdi-alert-circle</v-icon>
          <h5 class="mb-2">No Warehouse Access</h5>
          <p class="text-muted mb-4">You don't have access to any warehouses yet.</p>
          <p class="text-muted small">Please contact an administrator to grant you access to a warehouse.</p>
          <v-btn color="primary" @click="logout" class="mt-4">
            Logout
          </v-btn>
=======
          <!-- Only show this message for non-admin users -->
          <template v-if="self.current_user?.role !== 'admin'">
            <v-icon size="64" color="warning" class="mb-4">mdi-alert-circle</v-icon>
            <h5 class="mb-2">No Warehouse Access</h5>
            <p class="text-muted mb-4">You don't have access to any warehouses yet.</p>
            <p class="text-muted small">Please contact an administrator to grant you access to a warehouse.</p>
            
            <!-- Debug Info (only in development) -->
            <v-expansion-panels v-if="showDebug" class="mt-4 mb-4" variant="accordion">
              <v-expansion-panel>
                <v-expansion-panel-title>Debug Information</v-expansion-panel-title>
                <v-expansion-panel-text>
                  <div class="text-left">
                    <p><strong>Current User ID:</strong> {{ self.current_user?.id }}</p>
                    <p><strong>User Warehouses Found:</strong> {{ userWarehouses.length }}</p>
                    <p><strong>All Warehouses:</strong> {{ warehouses.length }}</p>
                    <details class="mt-2">
                      <summary>User Warehouse Entries</summary>
                      <pre style="font-size: 10px; overflow: auto; max-height: 200px;">{{ JSON.stringify(userWarehouses, null, 2) }}</pre>
                    </details>
                    <details class="mt-2">
                      <summary>All Warehouses</summary>
                      <pre style="font-size: 10px; overflow: auto; max-height: 200px;">{{ JSON.stringify(warehouses, null, 2) }}</pre>
                    </details>
                  </div>
                </v-expansion-panel-text>
              </v-expansion-panel>
            </v-expansion-panels>
            
            <div class="d-flex gap-2 justify-center mt-4">
              <v-btn color="primary" @click="refreshWarehouses" class="mt-4">
                <v-icon start>mdi-refresh</v-icon>
                Refresh
              </v-btn>
              <v-btn color="info" @click="showDebug = !showDebug" class="mt-4" variant="outlined">
                <v-icon start>mdi-bug</v-icon>
                {{ showDebug ? 'Hide' : 'Show' }} Debug
              </v-btn>
              <v-btn color="secondary" @click="logout" class="mt-4">
                Logout
              </v-btn>
            </div>
            <p class="text-muted small mt-2">If you were just granted access, click Refresh to reload.</p>
          </template>
          <!-- For admins, show loading while warehouse is being created -->
          <template v-else>
            <v-progress-circular indeterminate color="primary"></v-progress-circular>
            <p class="mt-4">Setting up your warehouse...</p>
          </template>
>>>>>>> Stashed changes
        </div>

        <div v-else>
          <div class="d-flex justify-end mb-2">
            <v-btn
              size="small"
              variant="text"
              @click="refreshWarehouses"
              :loading="isLoading"
            >
              <v-icon start>mdi-refresh</v-icon>
              Refresh
            </v-btn>
          </div>
          <v-list class="mb-4">
            <v-list-item
              v-for="warehouse in accessibleWarehouses"
              :key="warehouse.id"
              @click="selectWarehouse(warehouse)"
              class="mb-2 warehouse-item"
              :class="{ 'selected': selectedWarehouse?.id === warehouse.id }"
            >
              <template v-slot:prepend>
                <v-icon color="primary">mdi-warehouse</v-icon>
              </template>
              <v-list-item-title class="text-h6">{{ warehouse.name }}</v-list-item-title>
              <v-list-item-subtitle v-if="warehouse.address">{{ warehouse.address }}</v-list-item-subtitle>
              <v-list-item-subtitle v-if="warehouse.phone">Tel: {{ warehouse.phone }}</v-list-item-subtitle>
              <template v-slot:append>
                <v-icon>mdi-chevron-right</v-icon>
              </template>
            </v-list-item>
          </v-list>

          <v-btn
            color="primary"
            size="large"
            block
            @click="continueToApp"
            :disabled="!selectedWarehouse"
            class="mt-4"
          >
            Continue
          </v-btn>
        </div>
      </v-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { queryDocs } from '@/pouchdb/queries'
import self, { resetLocalAuth } from '@/composables/localStore/useSelf'
import { startSync } from '@/pouchdb/sync'
import { syncMetadataOnce } from '@/pouchdb/syncMetadata'

const router = useRouter()

const isLoading = ref(true)
const userWarehouses = ref<Record<string, any>[]>([])
const warehouses = ref<Record<string, any>[]>([])
const selectedWarehouse = ref<Record<string, any> | null>(null)
const showDebug = ref(false)

// Get warehouses the user has access to
const accessibleWarehouses = computed(() => {
  if (!self.value.current_user) return []
  
  const userWarehouseIds = userWarehouses.value
    .filter(uw => uw.user_id === self.value.current_user?.id && !uw._deleted)
    .map(uw => uw.warehouse_id)
  
  return warehouses.value.filter(w => 
    userWarehouseIds.includes(w.id) && !w._deleted
  )
})

onMounted(async () => {
  await loadWarehouses()
})

async function loadWarehouses() {
  if (!self.value.current_user) {
    router.push({ name: 'auth' })
    return
  }

  isLoading.value = true

  try {
<<<<<<< Updated upstream
    // Load user-warehouse relationships from LOCAL PouchDB first (fast)
    const uwResults = await queryDocs('user_warehouses', {
      selector: {
        user_id: self.value.current_user.id,
        _deleted: { $ne: true }
=======
    // CRITICAL: Sync metadata database FIRST (works on new devices)
    // This syncs users, user_warehouses, warehouses, stores to local PouchDB
    console.log('Syncing metadata database...')
    await syncMetadataOnce()
    console.log('Metadata sync complete')

    // Now load user-warehouse relationships from LOCAL PouchDB
    // Note: queryDocs automatically filters out deleted documents, so we don't need _deleted in selector
    
    // First, get ALL user_warehouses to debug
    const allUserWarehouses = await queryDocs('user_warehouses', {})
    console.log('🔍 ALL user_warehouses in database:', allUserWarehouses)
    console.log('🔍 Current user ID:', self.value.current_user.id)
    console.log('🔍 Current user:', self.value.current_user)
    
    // Filter for current user
    const uwResults = allUserWarehouses.filter((uw: any) => {
      const matches = uw.user_id === self.value.current_user.id
      if (!matches) {
        console.log('❌ Mismatch - Entry user_id:', uw.user_id, 'vs Current user_id:', self.value.current_user.id)
>>>>>>> Stashed changes
      }
      return matches
    })
    
    console.log('✅ Filtered user_warehouses for current user:', uwResults)
    userWarehouses.value = uwResults

    // Load all warehouses from LOCAL PouchDB
    const wResults = await queryDocs('warehouses', {})
    warehouses.value = wResults
    console.log('Loaded warehouses:', wResults)
    console.log('Accessible warehouses computed:', accessibleWarehouses.value)
    console.log('User warehouse IDs:', userWarehouses.value.map(uw => uw.warehouse_id))
    console.log('Warehouse IDs in system:', warehouses.value.map(w => w.id))
    console.log('Match check:', userWarehouses.value.map(uw => ({
      userWarehouseId: uw.warehouse_id,
      exists: warehouses.value.some(w => w.id === uw.warehouse_id)
    })))

    // If admin has no warehouse assignments, create default warehouse immediately
    // Don't wait for sync - create it now and sync will happen later
    if (self.value.current_user.role === 'admin' && userWarehouses.value.length === 0) {
      // Create warehouse silently - no UI feedback, no console logs
      try {
        const createdWarehouseId = await createDefaultWarehouseForAdmin()
        
        // Reload warehouses after creation
        const uwResultsAfter = await queryDocs('user_warehouses', {
          selector: {
            user_id: self.value.current_user.id
          }
        })
        userWarehouses.value = uwResultsAfter
        
        const wResultsAfter = await queryDocs('warehouses', {
          selector: {
            _deleted: { $ne: true }
          }
        })
        warehouses.value = wResultsAfter
        
        // Auto-select the newly created warehouse
        const newWarehouse = warehouses.value.find(w => w.id === createdWarehouseId)
        if (newWarehouse) {
          selectedWarehouse.value = newWarehouse
          // Set warehouse in self before redirecting
          self.value.current_warehouse = newWarehouse
          
          // Load stores for this warehouse
          const stores = await queryDocs('stores', {
            selector: {
              warehouse_id: newWarehouse.id,
              _deleted: { $ne: true }
            }
          })
          
          // Auto-select first store if available
          if (stores.length > 0) {
            self.value.current_store = stores[0]
          }
          
          // Clear loading state before redirecting
          isLoading.value = false
          
          // Start sync in background (don't wait for it)
          startSync().catch(err => {
            console.warn('Sync failed, continuing in offline mode:', err)
          })
          
          // Redirect immediately without waiting for sync
          router.push({ name: 'PosPage' })
          return // Exit early, don't show warehouse selection screen
        }
      } catch (error) {
        // Silently handle error - don't show to user, just log
        console.error('Failed to create default warehouse:', error)
      }
    }

    // If user has only one warehouse, auto-select it
    if (accessibleWarehouses.value.length === 1) {
      selectedWarehouse.value = accessibleWarehouses.value[0]
    }

    // If user had a warehouse selected before, try to restore it
    if (self.value.current_warehouse) {
      const previousWarehouse = accessibleWarehouses.value.find(
        w => w.id === self.value.current_warehouse?.id
      )
      if (previousWarehouse) {
        selectedWarehouse.value = previousWarehouse
      }
    }
    
    // Start metadata sync in background (for future updates, not blocking)
    syncMetadataOnce().catch(err => {
      console.warn('Metadata sync failed:', err)
    })
  } catch (error) {
    console.error('Error loading warehouses:', error)
  } finally {
    isLoading.value = false
  }
}

async function createDefaultWarehouseForAdmin(): Promise<string> {
  if (!self.value.current_user || self.value.current_user.role !== 'admin') {
    throw new Error('Only admins can create default warehouses')
  }

  const { upsertDocs } = await import('@/pouchdb/queries')
  
  // Create default warehouse silently
  const newWarehouse = await upsertDocs('warehouses', [{
    name: 'Main Warehouse',
    address: null,
    phone: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    synced: false,
    deleted: false
  }])
  const warehouseId = newWarehouse[0].id

  // Assign admin to warehouse
  await upsertDocs('user_warehouses', [{
    user_id: self.value.current_user.id,
    warehouse_id: warehouseId,
    role: 'admin',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    synced: false,
    deleted: false
  }])

  // Create default store for the warehouse
  await upsertDocs('stores', [{
    warehouse_id: warehouseId,
    name: 'Main Store',
    address: null,
    phone: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    synced: false,
    deleted: false
  }])

  return warehouseId
}

function selectWarehouse(warehouse: Record<string, any>) {
  selectedWarehouse.value = warehouse
}

async function continueToApp() {
  if (!selectedWarehouse.value || !self.value.current_user) return

  try {
    // Set selected warehouse
    self.value.current_warehouse = selectedWarehouse.value

    // Load stores for this warehouse
    const stores = await queryDocs('stores', {
      selector: {
        warehouse_id: selectedWarehouse.value.id,
        _deleted: { $ne: true }
      }
    })

    // Auto-select first store if available
    if (stores.length > 0) {
      self.value.current_store = stores[0]
    }

    // Start sync to warehouse database in background (don't wait)
    // This prevents blocking the redirect
    startSync().catch(error => {
      console.warn('Sync failed, continuing in offline mode:', error)
    })

    // Redirect to main app immediately
    router.push({ name: 'PosPage' })
  } catch (error) {
    console.error('Error selecting warehouse:', error)
    alert('Failed to select warehouse. Please try again.')
  }
}

async function refreshWarehouses() {
  console.log('Refreshing warehouses...')
  console.log('Current user:', self.value.current_user)
  await loadWarehouses()
  console.log('User warehouses after refresh:', userWarehouses.value)
  console.log('Accessible warehouses after refresh:', accessibleWarehouses.value)
}

function logout() {
  resetLocalAuth()
  router.push({ name: 'auth' })
}
</script>

<style scoped>
.warehouse-item {
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.warehouse-item:hover {
  background-color: #f5f5f5;
  border-color: #667eea;
}

.warehouse-item.selected {
  background-color: #e3f2fd;
  border-color: #2196f3;
}
</style>

