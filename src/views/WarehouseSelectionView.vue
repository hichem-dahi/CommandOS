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
          <!-- Only show this message for non-admin users -->
          <template v-if="self.current_user?.role !== 'admin'">
            <v-icon size="64" color="warning" class="mb-4">mdi-alert-circle</v-icon>
            <h5 class="mb-2">No Warehouse Access</h5>
            <p class="text-muted mb-4">You don't have access to any warehouses yet.</p>
            <p class="text-muted small">Please contact an administrator to grant you access to a warehouse.</p>
            <v-btn color="primary" @click="logout" class="mt-4">
              Logout
            </v-btn>
          </template>
          <!-- For admins, show loading while warehouse is being created -->
          <template v-else>
            <v-progress-circular indeterminate color="primary"></v-progress-circular>
            <p class="mt-4">Setting up your warehouse...</p>
          </template>
        </div>

        <div v-else>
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
    // CRITICAL: Sync metadata database FIRST (works on new devices)
    // This syncs users, user_warehouses, warehouses, stores to local PouchDB
    console.log('Syncing metadata database...')
    await syncMetadataOnce()
    console.log('Metadata sync complete')

    // Now load user-warehouse relationships from LOCAL PouchDB
    const uwResults = await queryDocs('user_warehouses', {
      selector: {
        user_id: self.value.current_user.id,
        _deleted: { $ne: true }
      }
    })
    userWarehouses.value = uwResults

    // Load all warehouses from LOCAL PouchDB
    const wResults = await queryDocs('warehouses', {
      selector: {
        _deleted: { $ne: true }
      }
    })
    warehouses.value = wResults

    // If admin has no warehouse assignments, create default warehouse
    // Check directly on userWarehouses array, not computed property
    if (self.value.current_user.role === 'admin' && userWarehouses.value.length === 0) {
      console.log('Admin has no warehouse access, creating default warehouse...')
      try {
        const createdWarehouseId = await createDefaultWarehouseForAdmin()
        console.log('Default warehouse created with ID:', createdWarehouseId)
        
        // Reload warehouses after creation
        const uwResultsAfter = await queryDocs('user_warehouses', {
          selector: {
            user_id: self.value.current_user.id,
            _deleted: { $ne: true }
          }
        })
        userWarehouses.value = uwResultsAfter
        console.log('User warehouses after creation:', uwResultsAfter)
        
        const wResultsAfter = await queryDocs('warehouses', {
          selector: {
            _deleted: { $ne: true }
          }
        })
        warehouses.value = wResultsAfter
        console.log('Warehouses after creation:', wResultsAfter)
        
        // Auto-select the newly created warehouse
        const newWarehouse = warehouses.value.find(w => w.id === createdWarehouseId)
        if (newWarehouse) {
          selectedWarehouse.value = newWarehouse
          console.log('Auto-selected warehouse:', newWarehouse)
        } else {
          console.error('Created warehouse not found in list!', createdWarehouseId)
        }
      } catch (error) {
        console.error('Failed to create default warehouse:', error)
        // Don't throw - let the user see the error message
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

  try {
    const { upsertDocs } = await import('@/pouchdb/queries')
    
    // Create default warehouse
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

    console.log('Default warehouse and store created successfully')
    return warehouseId
  } catch (error) {
    console.error('Error creating default warehouse:', error)
    throw error
  }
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

    // Start sync to warehouse database
    try {
      await startSync()
    } catch (error) {
      console.warn('Sync failed, continuing in offline mode:', error)
    }

    // Redirect to main app
    router.push({ name: 'PosPage' })
  } catch (error) {
    console.error('Error selecting warehouse:', error)
    alert('Failed to select warehouse. Please try again.')
  }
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

